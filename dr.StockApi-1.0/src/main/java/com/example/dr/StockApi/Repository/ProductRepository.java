package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Product;
import org.springframework.data.repository.CrudRepository;

public interface ProductRepository extends CrudRepository<Product, Integer> {
}
