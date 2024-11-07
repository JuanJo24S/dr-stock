package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Business;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BusinessRepository extends JpaRepository<Business, Integer> {
}
