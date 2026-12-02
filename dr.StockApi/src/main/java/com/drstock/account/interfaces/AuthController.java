package com.drstock.account.interfaces;

import com.drstock.account.application.AuthService;
import com.drstock.account.interfaces.AuthDtos.ChangePasswordRequest;
import com.drstock.account.interfaces.AuthDtos.CurrentUserResponse;
import com.drstock.account.interfaces.AuthDtos.LoginRequest;
import com.drstock.account.interfaces.AuthDtos.SessionResponse;
import com.drstock.shared.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
class AuthController {

    private final AuthService authService;

    AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** La IP sale de la conexión o, detrás del proxy de la plataforma, de X-Forwarded-For. */
    @PostMapping("/login")
    SessionResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return SessionResponse.from(authService.login(request.username(), request.password(), http.getRemoteAddr()));
    }

    @GetMapping("/me")
    CurrentUserResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return CurrentUserResponse.from(authService.currentAccount(user.id()));
    }

    /** Cambia la contraseña propia. La cuenta sale del token: nadie puede cambiar la de otra persona por aquí. */
    @PutMapping("/password")
    SessionResponse changePassword(@AuthenticationPrincipal AuthenticatedUser user,
                                   @Valid @RequestBody ChangePasswordRequest request) {
        return SessionResponse.from(
                authService.changeOwnPassword(user.id(), request.currentPassword(), request.newPassword()));
    }
}
