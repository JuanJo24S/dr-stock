package com.drstock.account.application;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.AccountRepository;
import com.drstock.account.domain.PasswordPolicy;
import com.drstock.shared.domain.AuthenticationFailedException;
import com.drstock.shared.domain.NotFoundException;
import com.drstock.shared.domain.RuleViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/** Casos de uso de la sesión: ingresar, consultar la cuenta propia y cambiar la propia contraseña. */
public class AuthService {

    static final String INVALID_CREDENTIALS = "Usuario o contraseña incorrectos";

    private final AccountRepository accounts;
    private final PasswordHasher passwordHasher;
    private final TokenIssuer tokenIssuer;
    private final LoginThrottle throttle;

    /**
     * Hash de una contraseña cualquiera. Cuando el usuario no existe se compara contra él igual,
     * para que la respuesta tarde lo mismo y el tiempo no delate qué usuarios existen.
     */
    private final String decoyHash;

    public AuthService(AccountRepository accounts, PasswordHasher passwordHasher, TokenIssuer tokenIssuer,
                       LoginThrottle throttle) {
        this.accounts = accounts;
        this.passwordHasher = passwordHasher;
        this.tokenIssuer = tokenIssuer;
        this.throttle = throttle;
        this.decoyHash = passwordHasher.hash("decoy-password-for-timing");
    }

    @Transactional(readOnly = true)
    public Session login(String username, String password, String clientIp) {
        throttle.checkAllowed(username, clientIp);

        Optional<Account> found = accounts.findByUsername(username);
        String hashToCheck = found.map(Account::passwordHash).orElse(decoyHash);
        boolean passwordMatches = passwordHasher.matches(password, hashToCheck);

        if (found.isEmpty() || !passwordMatches) {
            throttle.recordFailure(username, clientIp);
            throw new AuthenticationFailedException(INVALID_CREDENTIALS);
        }

        throttle.recordSuccess(username, clientIp);
        Account account = found.get();
        return new Session(tokenIssuer.issue(account), account);
    }

    @Transactional(readOnly = true)
    public Account currentAccount(Integer accountId) {
        return accounts.findById(accountId)
                .orElseThrow(() -> new NotFoundException("La cuenta ya no existe"));
    }

    /**
     * Exige la contraseña actual: sin eso, una sesión robada o una pantalla desatendida bastarían
     * para dejar al dueño fuera de su cuenta. Devuelve un token nuevo porque los anteriores se revocan.
     */
    @Transactional
    public Session changeOwnPassword(Integer accountId, String currentPassword, String newPassword) {
        Account account = currentAccount(accountId);

        // 400 y no 401: la contraseña mal escrita es un error del formulario, no de la sesión.
        if (!passwordHasher.matches(currentPassword, account.passwordHash())) {
            throw new RuleViolationException("WRONG_PASSWORD", "La contraseña actual no es correcta");
        }
        PasswordPolicy.validate(newPassword);
        if (passwordHasher.matches(newPassword, account.passwordHash())) {
            throw new RuleViolationException("SAME_PASSWORD", "La nueva contraseña debe ser distinta de la actual");
        }

        account.changeOwnPassword(passwordHasher.hash(newPassword));
        Account saved = accounts.save(account);
        return new Session(tokenIssuer.issue(saved), saved);
    }
}
