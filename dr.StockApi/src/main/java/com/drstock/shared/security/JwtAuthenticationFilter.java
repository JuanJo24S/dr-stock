package com.drstock.shared.security;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.AccountRepository;
import com.drstock.shared.web.ErrorResponses;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Autentica cada petición con el token Bearer.
 *
 * <p>Además de la firma, comprueba que la cuenta siga existiendo y que el token sea de la versión
 * vigente de sus credenciales. Si la cuenta debe cambiar su contraseña, solo la deja llegar a los
 * endpoints que necesita para hacerlo.
 */
class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    /** Lo único que puede hacer una cuenta con la contraseña pendiente de cambio. */
    private static final Set<String> ALLOWED_WHILE_PASSWORD_CHANGE_PENDING = Set.of(
            "/api/auth/password", "/api/auth/me", "/api/auth/login", "/api/health");

    private final JwtTokenProvider tokenProvider;
    private final AccountRepository accounts;
    private final ErrorResponses errors;

    JwtAuthenticationFilter(JwtTokenProvider tokenProvider, AccountRepository accounts, ErrorResponses errors) {
        this.tokenProvider = tokenProvider;
        this.accounts = accounts;
        this.errors = errors;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        Optional<Account> account = bearerToken(request).flatMap(this::activeAccount);

        if (account.isPresent()) {
            AuthenticatedUser user = AuthenticatedUser.from(account.get());
            authenticate(user, request);

            if (user.mustChangePassword() && isBlockedWhilePasswordChangePending(request)) {
                errors.write(request, response, HttpStatus.FORBIDDEN, "PASSWORD_CHANGE_REQUIRED",
                        "Debes cambiar tu contraseña antes de continuar");
                return;
            }
        }

        chain.doFilter(request, response);
    }

    private Optional<String> bearerToken(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith(BEARER_PREFIX)) {
            return Optional.empty();
        }
        return Optional.of(header.substring(BEARER_PREFIX.length()).trim()).filter(token -> !token.isEmpty());
    }

    /** Sin cuenta, o con un token de credenciales anteriores, la petición sigue como anónima (y recibe 401). */
    private Optional<Account> activeAccount(String token) {
        return tokenProvider.parse(token)
                .flatMap(claims -> accounts.findById(claims.accountId())
                        .filter(account -> account.tokenVersion() == claims.tokenVersion()));
    }

    private void authenticate(AuthenticatedUser user, HttpServletRequest request) {
        var authentication = new UsernamePasswordAuthenticationToken(
                user, null, List.of(new SimpleGrantedAuthority("ROLE_" + user.role().name())));
        authentication.setDetails(request.getRemoteAddr());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private boolean isBlockedWhilePasswordChangePending(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.startsWith("/api/") && !ALLOWED_WHILE_PASSWORD_CHANGE_PENDING.contains(path);
    }
}
