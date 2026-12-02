package com.drstock.shared.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.util.List;

/**
 * Configuración propia de la aplicación. Es el único punto que recibe las variables de
 * entorno (vía application.properties) y se valida al arrancar: si falta algo, la
 * aplicación no inicia y el error nombra la clave, nunca su valor.
 */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(@Valid @NotNull Security security) {

    public record Security(
            @Valid @NotNull Jwt jwt,
            @Valid @NotNull Cors cors,
            @Valid @NotNull LoginThrottle loginThrottle
    ) {
    }

    /**
     * @param secret     clave de firma; mínimo 32 caracteres para que no se pueda adivinar
     * @param expiration vigencia de cada token
     */
    public record Jwt(
            @NotBlank(message = "JWT_SECRET es obligatorio")
            @Size(min = 32, message = "JWT_SECRET debe tener al menos 32 caracteres")
            String secret,
            @NotNull Duration expiration
    ) {
        @Override
        public String toString() {
            return "Jwt[secret=****, expiration=" + expiration + "]";
        }
    }

    public record Cors(@NotEmpty List<String> allowedOrigins) {
    }

    /**
     * @param maxAttempts intentos fallidos permitidos por usuario e IP dentro de la ventana
     * @param window      ventana de tiempo en la que se cuentan los intentos
     */
    public record LoginThrottle(@Min(1) int maxAttempts, @NotNull Duration window) {
    }
}
