package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import lombok.AllArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@AllArgsConstructor
@Service
public class AccountService implements UserDetailsService {

    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Account account = accountRepository.findByUserName(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        return org.springframework.security.core.userdetails.User
                .withUsername(account.getUserName())
                .password(account.getPassword())
                .roles(account.getRoll()) // Agrega los roles adecuados
                .build();
    }

    public Iterable<Account> findAll() {
        return accountRepository.findAll();
    }

    public Account findById(Integer id) {
        return accountRepository
                .findById(id)
                .orElse(null);
    }

    public Account findByUser(String user) {
        return accountRepository
                .findByUserName(user)
                .orElse(null);
    }

    public Account createUser(Account account) {
        account.setCreatedAt(LocalDateTime.now());
        account.setPassword(passwordEncoder.encode(account.getPassword())); // Codificar la contraseña antes de guardar
        return accountRepository.save(account);
    }

    public Account updateAccount(Integer id, Account form) {
        Account accountFromDb = findById(id);
        accountFromDb.setUserName(form.getUserName());
        accountFromDb.setRoll(form.getRoll());
        if (!form.getPassword().isEmpty()) {
            accountFromDb.setPassword(passwordEncoder.encode(form.getPassword())); // Codificar la nueva contraseña
        }

        return accountRepository.save(accountFromDb);
    }

    public void deleteAccount(Integer id) {
        Account accountFromDb = findById(id);
        accountRepository.delete(accountFromDb);
    }

    public boolean checkPassword(String rawPassword, String encodedPassword) {
        return passwordEncoder.matches(rawPassword, encodedPassword);
    }
}
