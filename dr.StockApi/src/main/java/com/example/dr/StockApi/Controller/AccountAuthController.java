package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountAuthService;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/auth")
@RestController
public class AccountAuthController {

    private AccountAuthService accountAuthService;
    private AccountService accountService;

    @PostMapping("/form")
    public ResponseEntity<String> login(@RequestBody Account form) {
        // Buscamos el usuario por ID
        Account storedAccount = accountService.findById(form.getId());

        // Si no se encuentra el usuario, retornamos una respuesta 404
        if (storedAccount == null) {
            System.out.println("User not found: ID " + form.getId());
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        } else {
            System.out.println("User find by id: " + form.getId() + " Name: " + storedAccount.getUserName());
        }

        // Verificamos la contraseña usando PasswordEncoder
        if (accountAuthService.checkPassword(form.getPassword(), storedAccount.getPassword())) {
            System.out.println("Login successful for user ID: " + form.getId());
            System.out.println("Provided password: " + form.getPassword());
            System.out.println("Stored password: " + storedAccount.getPassword());

            return ResponseEntity.ok("Login successful");
        } else {
            System.out.println("Invalid credentials for user ID: " + form.getId());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid credentials");

        }
    }
}
