package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;

import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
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
    public Account create(@RequestBody Account account) { return accountService.create(account);}

    @PutMapping({"id"})
    public Account update(@PathVariable Integer id,
                          @RequestBody Account form){
        return accountService.update(id, form);
    }

    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping({"id"})
    public void delete(@PathVariable Integer id) {accountService.delete(id);}

    /*
    @PostMapping("/login")
    public Account login(@RequestBody AccountLoginRequest loginRequest) {
        return accountService.login(loginRequest);
    }
    */

}
