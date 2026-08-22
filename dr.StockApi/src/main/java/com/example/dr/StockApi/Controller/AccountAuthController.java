package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.LoginResponse;
import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Security.JwtService;
import com.example.dr.StockApi.Service.AccountAuthService;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/auth")
@RestController
public class AccountAuthController {

    private final AccountAuthService accountAuthService;
    private final AccountService accountService;
    private final JwtService jwtService;

    @PostMapping("/logIn")
    public ResponseEntity<?> login(@RequestBody Account form) {
        Account storedAccount = accountService.findByUser(form.getUserName()).orElse(null);

        if (storedAccount == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        boolean passwordMatch = accountAuthService.checkPassword(form.getPassword(), storedAccount.getPassword());

        if (!passwordMatch) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid credentials"));
        }

        String token = jwtService.generateToken(storedAccount.getId(), storedAccount.getUserName(), storedAccount.getRole());
        return ResponseEntity.ok(new LoginResponse(token, storedAccount.getId(), storedAccount.getUserName(), storedAccount.getRole()));
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> signUp(@RequestBody Account account) {
        Map<String, Object> response = new HashMap<>();

        try {
            Account savedAccount = accountAuthService.createUser(account);

            if (savedAccount != null && savedAccount.getId() != null) {
                response.put("message", "User registered successfully");
                response.put("id", savedAccount.getId());
                return new ResponseEntity<>(response, HttpStatus.CREATED);
            } else {
                response.put("message", "User could not be registered");
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
            }
        } catch (Exception e) {
            response.put("message", "An error occurred during registration");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PutMapping("/changePassword/{id}")
    public ResponseEntity<Map<String, String>> changePassword(@PathVariable Integer id, @RequestBody Account newPassword) {
        Map<String, String> response = new HashMap<>();

        try {
            Account existingAccount = accountService.findById(id);
            if (existingAccount == null) {
                response.put("message", "User not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            Account updatedAccount = accountAuthService.changePassword(id, newPassword);

            if (updatedAccount != null) {
                response.put("message", "Password changed successfully");
                return ResponseEntity.ok(response);
            } else {
                response.put("message", "Password could not be changed");
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
            }
        } catch (Exception e) {
            System.err.println("Error during password change: " + e.getMessage());
            response.put("message", "An error occurred while changing the password");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

}
