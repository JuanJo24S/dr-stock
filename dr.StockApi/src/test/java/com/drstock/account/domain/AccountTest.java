package com.drstock.account.domain;

import com.drstock.shared.domain.RuleViolationException;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AccountTest {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    @Test
    void newAccountMustChangeTheInitialPassword() {
        Account account = Account.create("  maria ", Role.USER, "hash", NOW);

        assertThat(account.username()).isEqualTo("maria");
        assertThat(account.mustChangePassword()).isTrue();
        assertThat(account.tokenVersion()).isZero();
    }

    @Test
    void changingOwnPasswordRevokesTokensAndClearsTheFlag() {
        Account account = Account.create("maria", Role.USER, "hash", NOW);

        account.changeOwnPassword("new-hash");

        assertThat(account.passwordHash()).isEqualTo("new-hash");
        assertThat(account.tokenVersion()).isEqualTo(1);
        assertThat(account.mustChangePassword()).isFalse();
    }

    @Test
    void adminResetRevokesTokensAndForcesAChange() {
        Account account = Account.restore(7, "maria", Role.USER, "hash", NOW, 3, false);

        account.resetPassword("temporary-hash");

        assertThat(account.tokenVersion()).isEqualTo(4);
        assertThat(account.mustChangePassword()).isTrue();
    }

    @Test
    void rejectsUsernamesWithSpacesOrOutOfRange() {
        assertThatThrownBy(() -> Account.create("ma ria", Role.USER, "hash", NOW))
                .isInstanceOf(RuleViolationException.class);
        assertThatThrownBy(() -> Account.create("ab", Role.USER, "hash", NOW))
                .isInstanceOf(RuleViolationException.class);
        assertThatThrownBy(() -> Account.create(" ", Role.USER, "hash", NOW))
                .isInstanceOf(RuleViolationException.class);
    }

    @Test
    void restoreKeepsStoredValuesEvenIfTheyPredateTheRules() {
        Account legacy = Account.restore(1, "usuario con espacio", Role.ADMIN, "hash", NOW, 0, false);

        assertThat(legacy.username()).isEqualTo("usuario con espacio");
        assertThat(legacy.isAdmin()).isTrue();
    }
}
