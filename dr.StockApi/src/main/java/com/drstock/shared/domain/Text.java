package com.drstock.shared.domain;

/** Normalización de textos libres que llegan de formularios. */
public final class Text {

    private Text() {
    }

    /** Recorta espacios y convierte el texto vacío en {@code null}, para no guardar cadenas en blanco. */
    public static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public static String require(String value, String code, String message) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            throw new RuleViolationException(code, message);
        }
        return trimmed;
    }
}
