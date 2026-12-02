package com.drstock.sale.interfaces;

import com.drstock.sale.application.SaleService;
import com.drstock.sale.application.SaleService.RegisterSaleCommand;
import com.drstock.sale.application.SaleService.Registration;
import com.drstock.sale.domain.Customer;
import com.drstock.sale.domain.Sale;
import com.drstock.sale.domain.SaleLine;
import com.drstock.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api/sales")
class SaleController {

    private static final int MAX_ITEMS = 100;
    private static final int MAX_QUANTITY = 10_000;

    private final SaleService saleService;

    SaleController(SaleService saleService) {
        this.saleService = saleService;
    }

    /**
     * Registra una venta. Con la cabecera {@code Idempotency-Key} un reintento devuelve la venta
     * original (200) en lugar de crear otra (201).
     */
    @PostMapping
    ResponseEntity<SaleResponse> register(
            @AuthenticationPrincipal AuthenticatedUser seller,
            @RequestHeader(name = "Idempotency-Key", required = false)
            @Size(max = 100, message = "La clave de idempotencia es demasiado larga") String idempotencyKey,
            @Valid @RequestBody RegisterSaleRequest request) {
        Registration registration = saleService.register(request.toCommand(seller, idempotencyKey));
        HttpStatus status = registration.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(SaleResponse.from(registration.sale()));
    }

    @GetMapping
    List<SaleResponse> recent(
            @RequestParam(defaultValue = "50") @Min(1) @Max(SaleService.MAX_RECENT) int limit) {
        return saleService.recent(limit).stream().map(SaleResponse::from).toList();
    }

    @GetMapping("/{id}")
    SaleResponse get(@PathVariable Long id) {
        return SaleResponse.from(saleService.get(id));
    }

    record RegisterSaleRequest(
            @Valid CustomerPayload customer,
            @NotEmpty(message = "Agrega al menos un producto")
            @Size(max = MAX_ITEMS, message = "Una venta admite hasta " + MAX_ITEMS + " líneas")
            List<@Valid @NotNull ItemPayload> items
    ) {
        RegisterSaleCommand toCommand(AuthenticatedUser seller, String idempotencyKey) {
            Customer buyer = customer == null ? null : customer.toDomain();
            List<RegisterSaleCommand.Item> lines = items.stream()
                    .map(item -> new RegisterSaleCommand.Item(item.productId(), item.quantity()))
                    .toList();
            String key = idempotencyKey == null || idempotencyKey.isBlank() ? null : idempotencyKey.trim();
            return new RegisterSaleCommand(seller.id(), seller.username(), buyer, lines, key);
        }
    }

    record ItemPayload(
            @NotNull(message = "Falta el producto") Integer productId,
            @NotNull(message = "Falta la cantidad") @Min(value = 1, message = "La cantidad debe ser mayor que cero")
            @Max(value = MAX_QUANTITY, message = "La cantidad es demasiado grande") Integer quantity
    ) {
    }

    record CustomerPayload(
            @Size(max = 120) String name,
            @Size(max = 30) @Pattern(regexp = "^[0-9+()\\-\\s]*$", message = "El teléfono solo admite números y + ( ) -")
            String phone,
            @Size(max = 254) @Email(message = "El correo no es válido") String email,
            @Size(max = 80) String city
    ) {
        Customer toDomain() {
            return new Customer(name, phone, email, city);
        }
    }

    record SaleResponse(Long id, Instant createdAt, String seller, CustomerPayload customer,
                        List<LineResponse> items, long total) {
        static SaleResponse from(Sale sale) {
            Customer customer = sale.customer();
            CustomerPayload buyer = customer == null ? null
                    : new CustomerPayload(customer.name(), customer.phone(), customer.email(), customer.city());
            return new SaleResponse(sale.id(), sale.createdAt(), sale.sellerUsername(), buyer,
                    sale.lines().stream().map(LineResponse::from).toList(), sale.total());
        }
    }

    record LineResponse(Integer productId, String productName, int unitPrice, int quantity, long subtotal) {
        static LineResponse from(SaleLine line) {
            return new LineResponse(line.productId(), line.productName(), line.unitPrice(), line.quantity(),
                    line.subtotal());
        }
    }
}
