package com.drstock.account.domain;

import com.drstock.shared.domain.RuleViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PasswordPolicyTest {

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "corta", "  1234567  "})
    void rejectsShortPasswords(String password) {
        assertThatThrownBy(() -> PasswordPolicy.validate(password))
                .isInstanceOf(RuleViolationException.class)
                .hasMessageContaining("al menos 8");
    }

    @Test
    void rejectsPasswordsLongerThanBcryptCanHash() {
        assertThatThrownBy(() -> PasswordPolicy.validate("x".repeat(73)))
                .isInstanceOf(RuleViolationException.class);
    }

    @Test
    void acceptsPasswordsWithinLimits() {
        assertThatCode(() -> PasswordPolicy.validate("suficiente")).doesNotThrowAnyException();
        assertThatCode(() -> PasswordPolicy.validate("x".repeat(72))).doesNotThrowAnyException();
    }
}
