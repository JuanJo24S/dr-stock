package com.drstock.product.domain;

import com.drstock.shared.domain.RuleViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProductTest {

    private static ProductDetails details(int price, int stock, int minStock) {
        return new ProductDetails("  Teclado  ", "  ", price, stock, minStock, " Accesorios ", null);
    }

    @Test
    void createNormalizesText() {
        Product product = Product.create(details(1000, 5, 2));

        assertThat(product.name()).isEqualTo("Teclado");
        assertThat(product.description()).isNull();
        assertThat(product.category()).isEqualTo("Accesorios");
    }

    @Test
    void removingStockNeverGoesBelowZero() {
        Product product = Product.restore(4, "Teclado", null, 1000, 3, 1, null, null);

        product.removeStock(2);
        assertThat(product.stock()).isEqualTo(1);

        assertThatThrownBy(() -> product.removeStock(2))
                .isInstanceOfSatisfying(InsufficientStockException.class, e -> {
                    assertThat(e.code()).isEqualTo("INSUFFICIENT_STOCK");
                    assertThat(e.details()).containsEntry("productId", 4).containsEntry("available", 1)
                            .containsEntry("requested", 2);
                });
        assertThat(product.stock()).isEqualTo(1);
    }

    @Test
    void quantityToRemoveMustBePositive() {
        Product product = Product.restore(4, "Teclado", null, 1000, 3, 1, null, null);

        assertThatThrownBy(() -> product.removeStock(0)).isInstanceOf(RuleViolationException.class);
    }

    @Test
    void rejectsNegativeOrOversizedNumbers() {
        assertThatThrownBy(() -> Product.create(details(-1, 5, 2))).isInstanceOf(RuleViolationException.class);
        assertThatThrownBy(() -> Product.create(details(1000, -1, 2))).isInstanceOf(RuleViolationException.class);
        assertThatThrownBy(() -> Product.create(details(1000, Product.MAX_STOCK + 1, 2)))
                .isInstanceOf(RuleViolationException.class);
    }

    @ParameterizedTest
    @CsvSource({"0, 5, OUT", "3, 5, LOW", "5, 5, LOW", "6, 5, OK", "1, 0, OK"})
    void stockLevelFollowsTheMinimum(int stock, int minStock, StockLevel expected) {
        assertThat(StockLevel.of(stock, minStock)).isEqualTo(expected);
    }
}
