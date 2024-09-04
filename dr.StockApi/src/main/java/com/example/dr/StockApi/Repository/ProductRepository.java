package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Product;
import org.springframework.data.repository.CrudRepository;

import java.util.Optional;

public interface ProductRepository extends CrudRepository<Product, Integer> {

    Optional<Product> findByName(String name);
}
