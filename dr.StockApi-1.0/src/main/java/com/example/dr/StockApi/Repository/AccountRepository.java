package com.example.dr.StockApi.Repository;

import com.example.dr.StockApi.Entity.Account;
import org.springframework.data.repository.CrudRepository;

public interface AccountRepository extends CrudRepository<Account, Integer> {
}
