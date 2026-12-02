package com.drstock.product.application;

import com.drstock.product.domain.Product;
import com.drstock.product.domain.ProductDetails;
import com.drstock.product.domain.ProductRepository;
import com.drstock.shared.domain.NotFoundException;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Casos de uso del catálogo. */
public class ProductService {

    private final ProductRepository products;

    public ProductService(ProductRepository products) {
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<Product> list() {
        return products.findAll();
    }

    @Transactional(readOnly = true)
    public Product get(Integer id) {
        return products.findById(id).orElseThrow(() -> notFound(id));
    }

    @Transactional
    public Product create(ProductDetails details) {
        return products.save(Product.create(details));
    }

    @Transactional
    public Product update(Integer id, ProductDetails details) {
        Product product = get(id);
        product.update(details);
        return products.save(product);
    }

    /** Las ventas conservan el nombre y el precio del producto, así que borrarlo no altera el historial. */
    @Transactional
    public void delete(Integer id) {
        products.delete(get(id));
    }

    private static NotFoundException notFound(Integer id) {
        return new NotFoundException("El producto " + id + " no existe");
    }
}
