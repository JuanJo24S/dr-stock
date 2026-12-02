package com.drstock.sale.application;

import com.drstock.product.domain.InsufficientStockException;
import com.drstock.product.domain.Product;
import com.drstock.sale.application.SaleService.RegisterSaleCommand;
import com.drstock.sale.application.SaleService.RegisterSaleCommand.Item;
import com.drstock.sale.application.SaleService.Registration;
import com.drstock.sale.domain.Customer;
import com.drstock.shared.domain.NotFoundException;
import com.drstock.shared.domain.RuleViolationException;
import com.drstock.support.InMemoryProductRepository;
import com.drstock.support.InMemorySaleRepository;
import com.drstock.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SaleServiceTest {

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final InMemoryProductRepository products = new InMemoryProductRepository();
    private final InMemorySaleRepository sales = new InMemorySaleRepository();
    private final SaleService service = new SaleService(sales, products, clock);

    private Product keyboard;
    private Product mouse;

    @BeforeEach
    void setUp() {
        keyboard = products.add("Teclado", 180_000, 5);
        mouse = products.add("Mouse", 60_000, 1);
    }

    private static RegisterSaleCommand command(String key, Item... items) {
        return new RegisterSaleCommand(1, "maria", new Customer(" Ana ", null, null, null), List.of(items), key);
    }

    @Test
    void registersTheSaleWithServerPricesAndDecrementsStock() {
        Registration registration = service.register(command(null, new Item(keyboard.id(), 2), new Item(mouse.id(), 1)));

        assertThat(registration.created()).isTrue();
        assertThat(registration.sale().id()).isNotNull();
        assertThat(registration.sale().total()).isEqualTo(2 * 180_000L + 60_000L);
        assertThat(registration.sale().customer().name()).isEqualTo("Ana");
        assertThat(products.findById(keyboard.id()).orElseThrow().stock()).isEqualTo(3);
        assertThat(products.findById(mouse.id()).orElseThrow().stock()).isZero();
    }

    @Test
    void repeatedLinesOfTheSameProductAreMerged() {
        Registration registration = service.register(
                command(null, new Item(keyboard.id(), 1), new Item(keyboard.id(), 2)));

        assertThat(registration.sale().lines()).singleElement()
                .satisfies(line -> assertThat(line.quantity()).isEqualTo(3));
        assertThat(products.findById(keyboard.id()).orElseThrow().stock()).isEqualTo(2);
    }

    @Test
    void oversellingIsRejectedAndNothingIsSaved() {
        assertThatThrownBy(() -> service.register(command(null, new Item(keyboard.id(), 1), new Item(mouse.id(), 2))))
                .isInstanceOf(InsufficientStockException.class);

        assertThat(sales.count()).isZero();
    }

    @Test
    void theSameIdempotencyKeyReturnsTheFirstSale() {
        Registration first = service.register(command("venta-123", new Item(keyboard.id(), 1)));
        Registration retry = service.register(command("venta-123", new Item(keyboard.id(), 1)));

        assertThat(retry.created()).isFalse();
        assertThat(retry.sale().id()).isEqualTo(first.sale().id());
        assertThat(products.findById(keyboard.id()).orElseThrow().stock()).isEqualTo(4);
    }

    @Test
    void unknownProductsAndEmptySalesAreRejected() {
        assertThatThrownBy(() -> service.register(command(null, new Item(999, 1))))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.register(command(null)))
                .isInstanceOf(RuleViolationException.class);
        assertThatThrownBy(() -> service.register(command(null, new Item(keyboard.id(), 0))))
                .isInstanceOf(RuleViolationException.class);
    }

    @Test
    void recentClampsTheLimit() {
        service.register(command(null, new Item(keyboard.id(), 1)));

        assertThat(service.recent(0)).hasSize(1);
        assertThat(service.recent(10_000)).hasSize(1);
    }
}
