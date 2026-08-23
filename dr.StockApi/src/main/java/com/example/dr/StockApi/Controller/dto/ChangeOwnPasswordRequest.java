package com.example.dr.StockApi.Controller.dto;

/**
 * Cambio de la propia contraseña. Exige la actual: sin eso, una sesión robada
 * o una pantalla desatendida bastarían para dejar al dueño fuera de su cuenta.
 */
public record ChangeOwnPasswordRequest(
        String currentPassword,
        String newPassword
) {
}
