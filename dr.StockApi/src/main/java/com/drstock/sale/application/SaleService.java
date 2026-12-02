package com.drstock.sale.application;

import com.drstock.product.domain.Product;
import com.drstock.product.domain.ProductRepository;
import com.drstock.sale.domain.Customer;
import com.drstock.sale.domain.Sale;
import com.drstock.sale.domain.SaleLine;
import com.drstock.sale.domain.SaleRepository;
import com.drstock.shared.domain.NotFoundException;
import com.drstock.shared.domain.RuleViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Registro y consulta de ventas. */
public class SaleService {

    public static final int MAX_RECENT = 200;

    private final SaleRepository sales;
    private final ProductRepository products;
    private final Clock clock;

    public SaleService(SaleRepository sales, ProductRepository products, Clock clock) {
        this.sales = sales;
        this.products = products;
        this.clock = clock;
    }

    /**
     * Registra la venta y descuenta el stock en una sola transacción: o queda todo, o nada.
     *
     * <p>Los precios salen de la base, no de la petición. Si llega una clave de idempotencia ya
     * usada (el cliente reintentó tras un corte de red), devuelve la venta original en vez de
     * cobrar dos veces.
     */
    @Transactional
    public Registration register(RegisterSaleCommand command) {
        if (command.idempotencyKey() != null) {
            Optional<Sale> previous = sales.findByIdempotencyKey(command.idempotencyKey());
            if (previous.isPresent()) {
                return new Registration(previous.get(), false);
            }
        }

        Map<Integer, Integer> quantities = mergeQuantities(command.items());
        Map<Integer, Product> lockedProducts = products.findAllByIdForUpdate(quantities.keySet()).stream()
                .collect(Collectors.toMap(Product::id, Function.identity()));

        List<SaleLine> lines = quantities.entrySet().stream()
                .map(entry -> sellLine(lockedProducts, entry.getKey(), entry.getValue()))
                .toList();

        products.saveAll(lockedProducts.values());
        Sale sale = Sale.register(clock.instant(), command.sellerId(), command.sellerUsername(),
                command.customer(), lines, command.idempotencyKey());
        return new Registration(sales.save(sale), true);
    }

    @Transactional(readOnly = true)
    public Sale get(Long id) {
        return sales.findById(id).orElseThrow(() -> new NotFoundException("La venta " + id + " no existe"));
    }

    @Transactional(readOnly = true)
    public List<Sale> recent(int limit) {
        return sales.findRecent(Math.max(1, Math.min(limit, MAX_RECENT)));
    }

    private SaleLine sellLine(Map<Integer, Product> lockedProducts, Integer productId, int quantity) {
        Product product = lockedProducts.get(productId);
        if (product == null) {
            throw new NotFoundException("El producto " + productId + " ya no existe. Quítalo del carrito.");
        }
        product.removeStock(quantity);
        return new SaleLine(product.id(), product.name(), product.price(), quantity);
    }

    /** Si el mismo producto llega en dos líneas se vende como una sola, en el orden en que llegó. */
    private static Map<Integer, Integer> mergeQuantities(List<RegisterSaleCommand.Item> items) {
        if (items == null || items.isEmpty()) {
            throw new RuleViolationException("EMPTY_SALE", "La venta debe tener al menos un producto");
        }
        Map<Integer, Integer> quantities = new LinkedHashMap<>();
        for (RegisterSaleCommand.Item item : items) {
            if (item.quantity() <= 0) {
                throw new RuleViolationException("INVALID_QUANTITY", "La cantidad debe ser mayor que cero");
            }
            quantities.merge(item.productId(), item.quantity(), Integer::sum);
        }
        return quantities;
    }

    /** @param created {@code false} cuando la clave de idempotencia ya existía y se devolvió la venta original. */
    public record Registration(Sale sale, boolean created) {
    }

    public record RegisterSaleCommand(Integer sellerId, String sellerUsername, Customer customer, List<Item> items,
                                      String idempotencyKey) {

        public record Item(Integer productId, int quantity) {
        }
    }
}
