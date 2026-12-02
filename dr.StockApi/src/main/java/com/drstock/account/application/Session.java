package com.drstock.account.application;

import com.drstock.account.domain.Account;

/** Resultado de iniciar sesión o renovar credenciales: el token y la cuenta a la que pertenece. */
public record Session(TokenIssuer.AccessToken token, Account account) {
}
