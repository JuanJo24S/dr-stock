package com.drstock.shared.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/** Construye los errores de la API, tanto desde los controladores como desde los filtros de seguridad. */
@Component
public class ErrorResponses {

    private final Clock clock;
    private final ObjectMapper objectMapper;

    public ErrorResponses(Clock clock, ObjectMapper objectMapper) {
        this.clock = clock;
        this.objectMapper = objectMapper;
    }

    public ErrorResponse build(HttpStatus status, String code, String message, String path) {
        return build(status, code, message, path, List.of(), Map.of());
    }

    public ErrorResponse build(HttpStatus status, String code, String message, String path,
                               List<ErrorResponse.FieldError> fieldErrors, Map<String, Object> details) {
        return new ErrorResponse(Instant.now(clock), status.value(), status.getReasonPhrase(),
                code, message, path, fieldErrors, details);
    }

    /** Escribe el error directamente en la respuesta: lo usan los filtros, que corren antes de los controladores. */
    public void write(HttpServletRequest request, HttpServletResponse response,
                      HttpStatus status, String code, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getOutputStream(), build(status, code, message, request.getRequestURI()));
    }
}
