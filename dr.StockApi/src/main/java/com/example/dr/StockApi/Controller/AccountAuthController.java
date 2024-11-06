package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountAuthService;
import com.example.dr.StockApi.Service.AccountService;
import jakarta.persistence.EntityNotFoundException;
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

    @PostMapping("/logIn")
    public ResponseEntity<Map<String, String>> login(@RequestBody Account form) {
        Map<String, String> response = new HashMap<>();

        try {
            // Buscar la cuenta por ID
            Account storedAccount = accountService.findById(form.getId());

            if (storedAccount == null) {
                response.put("message", "User not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            // Verificar la contraseña
            boolean passwordMatch = accountAuthService.checkPassword(form.getPassword(), storedAccount.getPassword());

            if (passwordMatch) {
                response.put("message", "Login successful");
                // Aquí puedes agregar un token o información adicional si es necesario
                return ResponseEntity.ok(response);
            } else {
                response.put("message", "Invalid credentials");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }
        } catch (EntityNotFoundException e) {
            response.put("message", "User not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (Exception e) {
            // Log del error para ayudar a la depuración
            System.err.println("Error during login: " + e.getMessage());
            response.put("message", "An error occurred during login");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }


    // Método de registro de usuario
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
            // Verifica si la cuenta existe antes de intentar cambiar la contraseña
            Account existingAccount = accountService.findById(id);
            if (existingAccount == null) {
                response.put("message", "User not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            // Llama al servicio para cambiar la contraseña
            Account savedPassword = accountAuthService.changePassword(id, newPassword);

            if (savedPassword != null) {
                response.put("message", "Password changed successfully");
                return ResponseEntity.ok(response);
            } else {
                response.put("message", "Password could not be changed");
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
            }
        } catch (Exception e) {
            // Log del error para ayudar a la depuración
            System.err.println("Error during password change: " + e.getMessage());
            response.put("message", "An error occurred while changing the password");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }


}