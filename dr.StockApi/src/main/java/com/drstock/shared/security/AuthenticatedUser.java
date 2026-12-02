package com.drstock.shared.security;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;

/**
 * Usuario de la petición en curso. Se arma en cada petición con los datos vigentes de la base,
 * así un cambio de rol o una cuenta eliminada se notan de inmediato y no al vencer el token.
 */
public record AuthenticatedUser(Integer id, String username, Role role, boolean mustChangePassword) {

    static AuthenticatedUser from(Account account) {
        return new AuthenticatedUser(account.id(), account.username(), account.role(), account.mustChangePassword());
    }
}
