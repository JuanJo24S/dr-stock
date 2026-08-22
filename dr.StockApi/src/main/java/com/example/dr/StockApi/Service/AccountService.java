package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;


import java.util.Optional;

@AllArgsConstructor
@Service
public class AccountService implements UserDetailsService {


    // Class instances
    private final AccountRepository accountRepository;
    private final AccountAuthService accountAuthService;


    // Search user by Username
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Account account = accountRepository.findByUserName(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        return org.springframework.security.core.userdetails.User
                .withUsername(account.getUserName())
                .password(account.getPassword())
                .roles(account.getRole()) // Agrega los roles adecuados
                .build();
    }

    // Fiind all users method
    public Iterable<Account> findAll() {
        return accountRepository.findAll();
    }

    //Find user by id
    public Account findById(Integer id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Cuenta no encontrada: " + id));
    }

    //Find user by username
    public Optional<Account> findByUser(String userName) {
        return accountRepository.findByUserName(userName);
    }


    // Update user method
    public Account updateAccount(Integer id, Account form) {
        Account accountFromDb = findById(id);
        accountFromDb.setUserName(form.getUserName());
        accountFromDb.setRole(form.getRole());
        if (form.getPassword() != null && !form.getPassword().isEmpty()) {
            accountFromDb.setPassword(accountAuthService.passwordEncoder.encode(form.getPassword())); // Codificar la nueva contraseña
        }

        return accountRepository.save(accountFromDb);
    }


    //Delete user method
    public void deleteAccount(Integer id) {
        Account accountFromDb = findById(id);
        accountRepository.delete(accountFromDb);
    }

}
