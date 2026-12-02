package com.drstock.support;

import com.drstock.product.domain.Product;
import com.drstock.product.domain.ProductDetails;
import com.drstock.product.domain.ProductRepository;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public final class InMemoryProductRepository implements ProductRepository {

    private final Map<Integer, Product> rows = new LinkedHashMap<>();
    private int nextId = 1;

    public Product add(String name, int price, int stock) {
        return save(Product.create(new ProductDetails(name, null, price, stock, 2, null, null)));
    }

    @Override
    public List<Product> findAll() {
        return new ArrayList<>(rows.values().stream().map(InMemoryProductRepository::copy).toList());
    }

    @Override
    public Optional<Product> findById(Integer id) {
        return Optional.ofNullable(rows.get(id)).map(InMemoryProductRepository::copy);
    }

    @Override
    public List<Product> findAllByIdForUpdate(Collection<Integer> ids) {
        return ids.stream().sorted().map(rows::get).filter(java.util.Objects::nonNull)
                .map(InMemoryProductRepository::copy).toList();
    }

    @Override
    public Product save(Product product) {
        Integer id = product.id() != null ? product.id() : nextId++;
        Product stored = Product.restore(id, product.name(), product.description(), product.price(), product.stock(),
                product.minStock(), product.category(), product.provider());
        rows.put(id, stored);
        return copy(stored);
    }

    @Override
    public void saveAll(Collection<Product> products) {
        products.forEach(this::save);
    }

    @Override
    public void delete(Product product) {
        rows.remove(product.id());
    }

    private static Product copy(Product product) {
        return Product.restore(product.id(), product.name(), product.description(), product.price(), product.stock(),
                product.minStock(), product.category(), product.provider());
    }
}
