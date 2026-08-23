package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@AllArgsConstructor
public class AccountAuthService {

    /**
     * Largo mínimo de una contraseña. La cuenta inicial se siembra con una
     * conocida, así que lo primero que hace el dueño es cambiarla: conviene
     * que no pueda reemplazarla por algo trivial.
     */
    private static final int MIN_PASSWORD_LENGTH = 8;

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
    public Account changePassword(Integer accountId, String newPassword) {
        Account accountFromDb = accountRepository.findById(accountId)
                .orElseThrow(() -> new EntityNotFoundException("Cuenta no encontrada: " + accountId));
        validatePassword(newPassword);
        accountFromDb.setPassword(passwordEncoder.encode(newPassword));
        return accountRepository.save(accountFromDb);
    }

    /**
     * Cambio de la propia contraseña. La cuenta sale del token, no del cliente:
     * así nadie puede cambiar la de otro pasando un id distinto.
     */
    @Transactional
    public Account changeOwnPassword(String userName, String currentPassword, String newPassword) {
        Account accountFromDb = accountRepository.findByUserName(userName)
                .orElseThrow(() -> new EntityNotFoundException("Cuenta no encontrada: " + userName));

        // Un 401 haría que el interceptor del cliente cerrara la sesión: la
        // contraseña mal escrita es un error del formulario, no de la sesión.
        if (!checkPassword(currentPassword, accountFromDb.getPassword())) {
            throw new IllegalArgumentException("La contraseña actual no es correcta");
        }

        validatePassword(newPassword);

        if (checkPassword(newPassword, accountFromDb.getPassword())) {
            throw new IllegalArgumentException("La nueva contraseña debe ser distinta de la actual");
        }

        accountFromDb.setPassword(passwordEncoder.encode(newPassword));
        return accountRepository.save(accountFromDb);
    }

    private void validatePassword(String password) {
        if (password == null || password.trim().length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "La contraseña debe tener al menos " + MIN_PASSWORD_LENGTH + " caracteres");
        }
    }

}
