package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;

import java.time.LocalDateTime;


@AllArgsConstructor
@Service
public class AccountService {

    private AccountRepository accountRepository;

    @GetMapping
    public Iterable<Account> findAll(){
        return accountRepository.findAll();
    }

    public Account findById(@PathVariable Integer id){
        return accountRepository
                .findById(id)
                .orElse(null);
    }

    public Account create(@RequestBody Account account){
        account.setCreatedAt(LocalDateTime.now());
        return accountRepository.save(account);
    }

    public Account update(Integer id, Account form){

        Account accountFromDb = findById(id);
        accountFromDb.setUserName(form.getUserName());
        accountFromDb.setRoll(form.getRoll());

        return accountRepository.save(accountFromDb);
    }

    public void delete(Integer id){
        Account accountFromDb = findById(id);
        accountRepository.delete(accountFromDb);
    }


}
