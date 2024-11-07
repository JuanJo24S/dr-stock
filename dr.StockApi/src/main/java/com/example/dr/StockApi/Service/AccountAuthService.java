package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@AllArgsConstructor
public class AccountAuthService {

    //Class instances
    public final PasswordEncoder passwordEncoder;
    public final AccountRepository accountRepository;

    // CheckPassword method
    public boolean checkPassword(String rawPassword, String encodedPassword) {
        return passwordEncoder.matches(rawPassword, encodedPassword);
    }

    // CreateUser method
    @Transactional
    public Account createUser(Account account) {
        account.setCreatedAt(LocalDateTime.now());
        account.setPassword(passwordEncoder.encode(account.getPassword())); // Codificar la contraseña antes de guardar
        return accountRepository.save(account);
    }

    // Change password method
    public Account changePassword(Integer accountId, Account form) {
        Account accountFromDb = accountRepository.findById(accountId).orElse(null);
        if (accountFromDb == null) {
            return null; // Cuenta no encontrada
        }
        accountFromDb.setPassword(passwordEncoder.encode(form.getPassword()));
        return accountRepository.save(accountFromDb);
    }



}
