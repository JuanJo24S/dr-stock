package com.drstock.account.application;

import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import com.drstock.shared.domain.ConflictException;
import com.drstock.shared.domain.NotFoundException;
import com.drstock.shared.domain.RuleViolationException;
import com.drstock.support.FakePasswordHasher;
import com.drstock.support.InMemoryAccountRepository;
import com.drstock.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AccountServiceTest {

    private final MutableClock clock = MutableClock.startingAt("2026-01-15T10:00:00Z");
    private final InMemoryAccountRepository accounts = new InMemoryAccountRepository();
    private final FakePasswordHasher hasher = new FakePasswordHasher();
    private final AccountService service = new AccountService(accounts, hasher, clock);

    private Account admin;

    @BeforeEach
    void setUp() {
        admin = accounts.save(Account.restore(null, "admin", Role.ADMIN, hasher.hash("admin-clave"),
                clock.instant(), 0, false));
    }

    @Test
    void createdAccountsStartWithATemporaryPassword() {
        Account created = service.create("pedro", Role.USER, "temporal123");

        assertThat(created.id()).isNotNull();
        assertThat(created.mustChangePassword()).isTrue();
        assertThat(hasher.matches("temporal123", created.passwordHash())).isTrue();
    }

    @Test
    void usernamesAreUniqueIgnoringCase() {
        service.create("pedro", Role.USER, "temporal123");

        assertThatThrownBy(() -> service.create("PEDRO", Role.USER, "temporal123"))
                .isInstanceOfSatisfying(ConflictException.class,
                        e -> assertThat(e.code()).isEqualTo("USERNAME_TAKEN"));
    }

    @Test
    void renamingToTheSameNameIsAllowed() {
        Account pedro = service.create("pedro", Role.USER, "temporal123");

        Account updated = service.update(pedro.id(), "pedro", Role.ADMIN);

        assertThat(updated.role()).isEqualTo(Role.ADMIN);
    }

    @Test
    void weakPasswordsAreRejectedOnCreate() {
        assertThatThrownBy(() -> service.create("pedro", Role.USER, "123"))
                .isInstanceOf(RuleViolationException.class);
    }

    @Test
    void theLastAdminCannotBeDemotedOrDeleted() {
        Account other = service.create("pedro", Role.USER, "temporal123");

        assertThatThrownBy(() -> service.update(admin.id(), "admin", Role.USER))
                .isInstanceOfSatisfying(ConflictException.class, e -> assertThat(e.code()).isEqualTo("LAST_ADMIN"));
        assertThatThrownBy(() -> service.delete(admin.id(), other.id()))
                .isInstanceOfSatisfying(ConflictException.class, e -> assertThat(e.code()).isEqualTo("LAST_ADMIN"));
    }

    @Test
    void anAdminCanBeDemotedWhenAnotherAdminExists() {
        service.create("segunda-admin", Role.ADMIN, "temporal123");

        Account demoted = service.update(admin.id(), "admin", Role.USER);

        assertThat(demoted.role()).isEqualTo(Role.USER);
    }

    @Test
    void nobodyCanDeleteTheirOwnAccount() {
        assertThatThrownBy(() -> service.delete(admin.id(), admin.id()))
                .isInstanceOfSatisfying(ConflictException.class, e -> assertThat(e.code()).isEqualTo("SELF_DELETE"));
    }

    @Test
    void resetPasswordRevokesSessionsAndForcesAChange() {
        Account pedro = service.create("pedro", Role.USER, "temporal123");

        service.resetPassword(pedro.id(), "otra-temporal");

        Account stored = accounts.findById(pedro.id()).orElseThrow();
        assertThat(stored.tokenVersion()).isEqualTo(pedro.tokenVersion() + 1);
        assertThat(stored.mustChangePassword()).isTrue();
        assertThat(hasher.matches("otra-temporal", stored.passwordHash())).isTrue();
    }

    @Test
    void missingAccountsAreReportedAsNotFound() {
        assertThatThrownBy(() -> service.resetPassword(999, "otra-temporal"))
                .isInstanceOf(NotFoundException.class);
    }
}
