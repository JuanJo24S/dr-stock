package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

@Service
@AllArgsConstructor
public class AccountAuthService {

    //Class instances
    public final PasswordEncoder passwordEncoder;
    public final AccountRepository accountRepository;

    // CheckPassword method, check whether the rawPassword and the hashed password match
    public boolean checkPassword(String rawPassword, String encodedPassword) {
        return passwordEncoder.matches(rawPassword, encodedPassword);
    }

    // CreateUser method
    public Account createUser(Account account) {
        account.setUserName(String.valueOf(account.getUserName()));
        account.setCreatedAt(LocalDateTime.now());
        account.setPassword(passwordEncoder.encode(account.getPassword())); // Codificar la contraseña antes de guardar
        return accountRepository.save(account);
    }

    public Account changePassword(Integer accountId, Account  form) {
        // Buscar la cuenta por ID
        Account accountFromDb = accountRepository.findById(accountId).orElse(null);
        if (accountFromDb == null) {
            return null; // Cuenta no encontrada
        }
        accountFromDb.setPassword(passwordEncoder.encode(form.getPassword()));
        return accountRepository.save(accountFromDb);
    }




}
