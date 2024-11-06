package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountService;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/account")
@RestController
public class AccountController {

    private AccountService accountService;

    // List method, for list users
    @GetMapping
    public ResponseEntity<Iterable<Account>> list() {
        Iterable<Account> accounts = accountService.findAll();
        return ResponseEntity.ok(accounts);
    }

    // Get account by id
    @GetMapping("/getUser/{id}")
    public ResponseEntity<Account> get(@PathVariable Integer id) {
        try {
            Account account = accountService.findById(id);
            return ResponseEntity.ok(account);
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }
    }

    // Update an account method
    @PutMapping("/update/{id}")
    public ResponseEntity<Account> update(@PathVariable Integer id,
                                          @RequestBody Account form) {
        try {
            Account updatedAccount = accountService.updateAccount(id, form);
            return ResponseEntity.ok(updatedAccount);
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }
    }

    // Delete account method
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteAccount(@PathVariable Integer id) {
        try {
            accountService.deleteAccount(id);
            return ResponseEntity.noContent().build();  // HTTP 204 No Content
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();  // HTTP 404 Not Found
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();  // Other errors
        }
    }
}
