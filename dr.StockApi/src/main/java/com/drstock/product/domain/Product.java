package com.drstock.product.domain;

import com.drstock.shared.domain.RuleViolationException;
import com.drstock.shared.domain.Text;

import java.util.Objects;

/** Producto del inventario. El precio está en pesos colombianos, sin decimales. */
public class Product {

    public static final int MAX_NAME_LENGTH = 120;
    public static final int MAX_TEXT_LENGTH = 255;
    public static final int MAX_PRICE = 1_000_000_000;
    public static final int MAX_STOCK = 1_000_000;

    private final Integer id;
    private String name;
    private String description;
    private int price;
    private int stock;
    private int minStock;
    private String category;
    private String provider;

    private Product(Integer id, ProductDetails details) {
        this.id = id;
        apply(details);
    }

    public static Product create(ProductDetails details) {
        return new Product(null, details);
    }

    /** Reconstruye un producto guardado sin revalidarlo. */
    public static Product restore(Integer id, String name, String description, int price, int stock, int minStock,
                                  String category, String provider) {
        Product product = new Product(id, null);
        product.name = name;
        product.description = description;
        product.price = price;
        product.stock = stock;
        product.minStock = minStock;
        product.category = category;
        product.provider = provider;
        return product;
    }

    public void update(ProductDetails details) {
        apply(Objects.requireNonNull(details, "details"));
    }

    /**
     * Descuenta unidades vendidas. Falla si no alcanzan: el stock nunca queda negativo.
     */
    public void removeStock(int quantity) {
        if (quantity <= 0) {
            throw new RuleViolationException("INVALID_QUANTITY", "La cantidad debe ser mayor que cero");
        }
        if (quantity > stock) {
            throw new InsufficientStockException(id, name, stock, quantity);
        }
        stock -= quantity;
    }

    public StockLevel stockLevel() {
        return StockLevel.of(stock, minStock);
    }

    private void apply(ProductDetails details) {
        if (details == null) {
            return;
        }
        this.name = Text.require(details.name(), "INVALID_PRODUCT", "El nombre del producto es obligatorio");
        if (name.length() > MAX_NAME_LENGTH) {
            throw new RuleViolationException("INVALID_PRODUCT",
                    "El nombre no puede tener más de " + MAX_NAME_LENGTH + " caracteres");
        }
        this.description = Text.trimToNull(details.description());
        this.category = Text.trimToNull(details.category());
        this.provider = Text.trimToNull(details.provider());
        this.price = requireRange(details.price(), MAX_PRICE, "El precio debe estar entre 0 y " + MAX_PRICE);
        this.stock = requireRange(details.stock(), MAX_STOCK, "El stock debe estar entre 0 y " + MAX_STOCK);
        this.minStock = requireRange(details.minStock(), MAX_STOCK,
                "El stock mínimo debe estar entre 0 y " + MAX_STOCK);
    }

    private static int requireRange(int value, int max, String message) {
        if (value < 0 || value > max) {
            throw new RuleViolationException("INVALID_PRODUCT", message);
        }
        return value;
    }

    public Integer id() {
        return id;
    }

    public String name() {
        return name;
    }

    public String description() {
        return description;
    }

    public int price() {
        return price;
    }

    public int stock() {
        return stock;
    }

    public int minStock() {
        return minStock;
    }

    public String category() {
        return category;
    }

    public String provider() {
        return provider;
    }
}
