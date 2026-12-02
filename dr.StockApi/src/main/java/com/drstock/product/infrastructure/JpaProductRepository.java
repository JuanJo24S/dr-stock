package com.drstock.product.infrastructure;

import com.drstock.product.domain.Product;
import com.drstock.product.domain.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Adaptador JPA del puerto {@link ProductRepository}. */
@Repository
class JpaProductRepository implements ProductRepository {

    private final ProductJpaRepository jpa;

    JpaProductRepository(ProductJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public List<Product> findAll() {
        return jpa.findAll(Sort.by("name").and(Sort.by("id"))).stream().map(ProductJpaEntity::toDomain).toList();
    }

    @Override
    public Optional<Product> findById(Integer id) {
        return jpa.findById(id).map(ProductJpaEntity::toDomain);
    }

    @Override
    public List<Product> findAllByIdForUpdate(Collection<Integer> ids) {
        return jpa.findAllByIdForUpdate(ids).stream().map(ProductJpaEntity::toDomain).toList();
    }

    @Override
    public Product save(Product product) {
        return jpa.save(ProductJpaEntity.from(product)).toDomain();
    }

    @Override
    public void saveAll(Collection<Product> products) {
        jpa.saveAll(products.stream().map(ProductJpaEntity::from).toList());
    }

    @Override
    public void delete(Product product) {
        jpa.deleteById(product.id());
    }
}
