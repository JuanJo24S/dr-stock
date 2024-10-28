package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Business;
import org.springframework.data.repository.CrudRepository;

public interface BusinessRespository extends CrudRepository<Business, Integer> {
}
