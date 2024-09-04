package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@EnableWebSecurity
@AllArgsConstructor
@RequestMapping("/api/account")
@RestController
public class AccountController {


    private AccountService accountService;

    @GetMapping
    Iterable<Account> list(){
        return accountService.findAll();
    }

    @GetMapping({"id"})
    public Account get(@PathVariable Integer id){
        return accountService.findById(id);
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping
    public Account createUser(@RequestBody Account account) { return accountService.createUser(account);}

    @PutMapping({"id"})
    public Account update(@PathVariable Integer id,
                          @RequestBody Account form){
        return accountService.updateAccount(id, form);
    }

    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping({"id"})
    public void deleteAccount(@PathVariable Integer id) {accountService.deleteAccount(id);}






}
