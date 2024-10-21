package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/account") //Api route
@RestController
public class AccountController {

    // Class instance
    private AccountService accountService;

    // List method, for list users
    @GetMapping
    Iterable<Account> list(){
        return accountService.findAll();
    }

    //Get account by id
    @GetMapping("/getUser/{id}")
    public Account get(@PathVariable Integer id){
        return accountService.findById(id);
    }

    //Update an account method
    @PutMapping({"id"})
    public Account update(@PathVariable Integer id,
                          @RequestBody Account form){
        return accountService.updateAccount(id, form);
    }

    // Delete account method
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping({"id"})
    public void deleteAccount(@PathVariable Integer id) {accountService.deleteAccount(id);}






}
