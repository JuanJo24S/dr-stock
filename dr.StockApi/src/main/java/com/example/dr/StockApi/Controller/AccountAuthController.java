package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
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
@RequestMapping("/api/auth") // Route
@RestController
public class AccountAuthController {


    //Class instances
    private AccountAuthService accountAuthService;
    private AccountService accountService;
    private AccountRepository accountRepository;

    //Login method
    @PostMapping("/logIn") // Method route
    public ResponseEntity<Map<String, String>> login(@RequestBody Account form) {
        Map<String, String> response = new HashMap<>(); // Para devolver mensajes en formato JSON

        try {
            // Buscar la cuenta por ID
            Account storedAccount = accountService.findById(form.getId());

            // Si el usuario no se encuentra, retornar 404 con un mensaje claro
            if (storedAccount == null) {
                response.put("message", "User not found");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            // Verificar la contraseña utilizando PasswordEncoder o un servicio personalizado
            boolean passwordMatch = accountAuthService.checkPassword(form.getPassword(), storedAccount.getPassword());

            if (passwordMatch) {
                // Retornar una respuesta de éxito
                response.put("message", "Login successful");
                return ResponseEntity.ok(response);
            } else {
                // Credenciales inválidas, retornar un estado 401
                response.put("message", "Invalid credentials");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
            }

        } catch (Exception e) {
            // Manejo de cualquier otra excepción
            response.put("message", "An error occurred during login");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }



    //SingUp method
    @PostMapping("/signUp")
    public ResponseEntity<Map<String, Object>> signUp(@RequestBody Account account) {
        // Lógica de registro
        Account savedAccount = accountRepository.save(account); // Asegúrate de que el método `save` guarde la cuenta correctamente
        Map<String, Object> response = new HashMap<>();
        response.put("message", "User registered successfully");
        response.put("id", savedAccount.getId()); // Incluye el ID generado en la respuesta
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }




}
