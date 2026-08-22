package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AccountAuthServiceTest {

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AccountRepository accountRepository;

    private AccountAuthService accountAuthService;

    @BeforeEach
    void setUp() {
        accountAuthService = new AccountAuthService(passwordEncoder, accountRepository);
    }

    @Test
    void checkPasswordDelegatesToEncoder() {
        when(passwordEncoder.matches("raw", "encoded")).thenReturn(true);

        assertTrue(accountAuthService.checkPassword("raw", "encoded"));
    }

    @Test
    void createUserEncodesPasswordAndSetsCreatedAt() {
        Account account = new Account();
        account.setUserName("admin");
        account.setRole("Admin");
        account.setPassword("plain");

        when(passwordEncoder.encode("plain")).thenReturn("hashed");
        when(accountRepository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Account saved = accountAuthService.createUser(account);

        assertEquals("hashed", saved.getPassword());
        assertNotNull(saved.getCreatedAt());
    }

    @Test
    void changePasswordThrowsWhenAccountDoesNotExist() {
        when(accountRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class, () -> accountAuthService.changePassword(99, "newPass"));
    }

    @Test
    void changePasswordEncodesAndSaves() {
        Account existing = new Account();
        existing.setUserName("admin");
        existing.setRole("Admin");
        existing.setPassword("oldHash");

        when(accountRepository.findById(1)).thenReturn(Optional.of(existing));
        when(passwordEncoder.encode("newPass")).thenReturn("newHash");
        when(accountRepository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Account result = accountAuthService.changePassword(1, "newPass");

        assertEquals("newHash", result.getPassword());
    }
}
