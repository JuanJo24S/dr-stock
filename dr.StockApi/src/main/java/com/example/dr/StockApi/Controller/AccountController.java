package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.AccountResponse;
import com.example.dr.StockApi.Controller.dto.AccountUpdateRequest;
import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.StreamSupport;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/account")
@RestController
public class AccountController {

    private AccountService accountService;

    // List method, for list users
    @GetMapping
    public List<AccountResponse> list() {
        return StreamSupport.stream(accountService.findAll().spliterator(), false)
                .map(AccountResponse::from)
                .toList();
    }

    // Get account by id
    @GetMapping("/getUser/{id}")
    public AccountResponse get(@PathVariable Integer id) {
        return AccountResponse.from(accountService.findById(id));
    }

    // Update an account method
    @PutMapping("/update/{id}")
    public AccountResponse update(@PathVariable Integer id, @RequestBody AccountUpdateRequest form) {
        Account updateForm = new Account();
        updateForm.setUserName(form.userName());
        updateForm.setRole(form.role());
        updateForm.setPassword(form.password());

        Account updatedAccount = accountService.updateAccount(id, updateForm);
        return AccountResponse.from(updatedAccount);
    }

    // Delete account method
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteAccount(@PathVariable Integer id) {
        accountService.deleteAccount(id);
        return ResponseEntity.noContent().build();
    }
}
