package com.drstock.account.interfaces;

import com.drstock.account.application.AccountService;
import com.drstock.account.interfaces.UserDtos.CreateUserRequest;
import com.drstock.account.interfaces.UserDtos.ResetPasswordRequest;
import com.drstock.account.interfaces.UserDtos.UpdateUserRequest;
import com.drstock.account.interfaces.UserDtos.UserResponse;
import com.drstock.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Administración de usuarios. Todo el controlador está restringido a ADMIN en {@code SecurityConfig}. */
@RestController
@RequestMapping("/api/users")
class UserController {

    private final AccountService accountService;

    UserController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping
    List<UserResponse> list() {
        return accountService.list().stream().map(UserResponse::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    UserResponse create(@Valid @RequestBody CreateUserRequest request) {
        return UserResponse.from(accountService.create(request.username(), request.role(), request.password()));
    }

    @PutMapping("/{id}")
    UserResponse update(@PathVariable Integer id, @Valid @RequestBody UpdateUserRequest request) {
        return UserResponse.from(accountService.update(id, request.username(), request.role()));
    }

    @PutMapping("/{id}/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetPassword(@PathVariable Integer id, @Valid @RequestBody ResetPasswordRequest request) {
        accountService.resetPassword(id, request.password());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Integer id, @AuthenticationPrincipal AuthenticatedUser user) {
        accountService.delete(id, user.id());
    }
}
