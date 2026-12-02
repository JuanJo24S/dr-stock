package com.drstock.shared.domain;

import java.time.Duration;

public class RateLimitExceededException extends DomainException {

    private final Duration retryAfter;

    public RateLimitExceededException(String message, Duration retryAfter) {
        super("TOO_MANY_ATTEMPTS", message, null);
        this.retryAfter = retryAfter;
    }

    public Duration retryAfter() {
        return retryAfter;
    }
}
