package com.example.dr.StockApi.Controller;

import com.example.dr.StockApi.Controller.dto.*;
import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Security.JwtService;
import com.example.dr.StockApi.Service.AccountAuthService;
import com.example.dr.StockApi.Service.AccountService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@CrossOrigin
@AllArgsConstructor
@RequestMapping("/api/auth")
@RestController
public class AccountAuthController {

    private final AccountAuthService accountAuthService;
    private final AccountService accountService;
    private final JwtService jwtService;

    @PostMapping("/logIn")
    public ResponseEntity<?> login(@RequestBody LoginRequest form) {
        Account storedAccount = accountService.findByUser(form.userName()).orElse(null);

        if (storedAccount == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("User not found"));
        }

        boolean passwordMatch = accountAuthService.checkPassword(form.password(), storedAccount.getPassword());

        if (!passwordMatch) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new MessageResponse("Invalid credentials"));
        }

        String token = jwtService.generateToken(storedAccount.getId(), storedAccount.getUserName(), storedAccount.getRole());
        return ResponseEntity.ok(new LoginResponse(token, storedAccount.getId(), storedAccount.getUserName(), storedAccount.getRole()));
    }

    @PostMapping("/create")
    public ResponseEntity<SignUpResponse> signUp(@RequestBody SignUpRequest form) {
        Account savedAccount = accountAuthService.createUser(form.toEntity());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new SignUpResponse(savedAccount.getId(), "User registered successfully"));
    }

    @PutMapping("/changePassword/{id}")
    public MessageResponse changePassword(@PathVariable Integer id, @RequestBody ChangePasswordRequest form) {
        accountAuthService.changePassword(id, form.password());
        return new MessageResponse("Password changed successfully");
    }

    /**
     * Cambio de la propia contraseña, disponible para cualquier rol. No recibe
     * id: la cuenta se toma del token, de modo que nadie pueda cambiar la de
     * otra persona.
     */
    @PutMapping("/changeMyPassword")
    public MessageResponse changeMyPassword(Authentication authentication,
                                            @RequestBody ChangeOwnPasswordRequest form) {
        accountAuthService.changeOwnPassword(
                authentication.getName(), form.currentPassword(), form.newPassword());
        return new MessageResponse("Password changed successfully");
    }

}
