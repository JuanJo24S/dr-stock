package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Integer> {

    Optional<Account> findByUserName(String UserName);
}
