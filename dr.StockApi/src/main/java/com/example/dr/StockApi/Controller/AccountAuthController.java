package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Service.AccountAuthService;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;


@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/auth") // Route
@RestController
public class AccountAuthController {


    //Class instances
    private AccountAuthService accountAuthService;
    private AccountService accountService;

    //Login method
    @PostMapping("/logIn") // Method route
    public ResponseEntity<String> login(@RequestBody Account form) {
        // Searching by id
        Account storedAccount = accountService.findById(form.getId());

        // If the user is not found, it will return 404 response
        if (storedAccount == null) {
            System.out.println("User not found: ID " + form.getId());
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        } else {
            System.out.println("User find by id: " + form.getId() + " Name: " + storedAccount.getUserName()); // Debug message
        }

        // Verify password using PasswordEncoder
        if (accountAuthService.checkPassword(form.getPassword(), storedAccount.getPassword())) {

            //
            // Debug messages
            System.out.println("Login successful for user ID: " + form.getId());
            System.out.println("Provided password: " + form.getPassword());
            System.out.println("Stored password: " + storedAccount.getPassword());
            return ResponseEntity.ok("Login successful");

        } else {
            //Debug message

            System.out.println("Invalid credentials for user ID: " + form.getId());

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid credentials"); // Response

        }
    }


    //SingUp method
    @PostMapping("/signUp") // Method route
    public ResponseEntity<String> signUp(@RequestBody Account form) {

        Account createdAccount = accountAuthService.createUser(form); //Create new objet
        return ResponseEntity.status(HttpStatus.CREATED) //Response
                .body("User registered successfully with ID: " + createdAccount.getId()); // + Debug message
    }


}
