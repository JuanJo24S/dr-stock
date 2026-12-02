package com.drstock.product.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Puerto de persistencia de productos. */
public interface ProductRepository {

    List<Product> findAll();

    Optional<Product> findById(Integer id);

    /**
     * Carga los productos bloqueándolos hasta que termine la transacción, para que dos ventas
     * simultáneas no descuenten el mismo stock.
     */
    List<Product> findAllByIdForUpdate(Collection<Integer> ids);

    Product save(Product product);

    void saveAll(Collection<Product> products);

    void delete(Product product);
}
