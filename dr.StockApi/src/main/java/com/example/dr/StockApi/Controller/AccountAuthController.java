package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountAuthService;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@EnableWebSecurity
@AllArgsConstructor
@RequestMapping("/api/auth")
@RestController
public class AccountAuthController {

    private AccountAuthService accountAuthService;
    private AccountService accountService;

    @PostMapping("/auth")
    public ResponseEntity<String> login(@RequestBody Account form) {
        // Buscamos el usuario por nombre de usuario
        Account storedAccount = accountService.findByUser(form.getUserName());

        // Si no se encuentra el usuario, retornamos una respuesta 404
        if (storedAccount == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        // Verificamos la contraseña usando PasswordEncoder
        if (accountAuthService.checkPassword(form.getPassword(), storedAccount.getPassword())) {
            return ResponseEntity.ok("Login successful");
        } else {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid credentials");
        }
    }

    public boolean checkPassword(String rawPassword, String encodedPassword) {
        return accountAuthService.passwordEncoder.matches(rawPassword, encodedPassword);
    }
}
