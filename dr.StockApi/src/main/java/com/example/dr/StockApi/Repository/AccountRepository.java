package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Account;
import org.springframework.data.repository.CrudRepository;

import java.util.Optional;

public interface AccountRepository extends CrudRepository<Account, Integer> {

    Optional<Account> findByUserName(String UserName);
}
