package com.drstock.shared.web;

import com.drstock.shared.domain.AuthenticationFailedException;
import com.drstock.shared.domain.ConflictException;
import com.drstock.shared.domain.DomainException;
import com.drstock.shared.domain.NotFoundException;
import com.drstock.shared.domain.RateLimitExceededException;
import com.drstock.shared.domain.RuleViolationException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.List;
import java.util.Map;

/**
 * Traduce las excepciones a respuestas con el formato de {@link ErrorResponse}. Los errores
 * inesperados se registran completos en el log y al cliente solo le llega un mensaje genérico.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final ErrorResponses errors;

    public GlobalExceptionHandler(ErrorResponses errors) {
        this.errors = errors;
    }

    @ExceptionHandler(NotFoundException.class)
    ResponseEntity<ErrorResponse> notFound(NotFoundException ex, HttpServletRequest request) {
        return domain(HttpStatus.NOT_FOUND, ex, request);
    }

    @ExceptionHandler(ConflictException.class)
    ResponseEntity<ErrorResponse> conflict(ConflictException ex, HttpServletRequest request) {
        return domain(HttpStatus.CONFLICT, ex, request);
    }

    @ExceptionHandler(RuleViolationException.class)
    ResponseEntity<ErrorResponse> ruleViolation(RuleViolationException ex, HttpServletRequest request) {
        return domain(HttpStatus.BAD_REQUEST, ex, request);
    }

    @ExceptionHandler(AuthenticationFailedException.class)
    ResponseEntity<ErrorResponse> authenticationFailed(AuthenticationFailedException ex,
                                                       HttpServletRequest request) {
        return domain(HttpStatus.UNAUTHORIZED, ex, request);
    }

    @ExceptionHandler(RateLimitExceededException.class)
    ResponseEntity<ErrorResponse> rateLimited(RateLimitExceededException ex, HttpServletRequest request) {
        long seconds = Math.max(1, ex.retryAfter().toSeconds());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(seconds))
                .body(errors.build(HttpStatus.TOO_MANY_REQUESTS, ex.code(), ex.getMessage(),
                        request.getRequestURI()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErrorResponse> invalidBody(MethodArgumentNotValidException ex, HttpServletRequest request) {
        List<ErrorResponse.FieldError> fields = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> new ErrorResponse.FieldError(error.getField(), error.getDefaultMessage()))
                .toList();
        return validation(fields, request);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    ResponseEntity<ErrorResponse> invalidParameters(HandlerMethodValidationException ex,
                                                    HttpServletRequest request) {
        List<ErrorResponse.FieldError> fields = ex.getParameterValidationResults().stream()
                .flatMap(result -> result.getResolvableErrors().stream()
                        .map(error -> new ErrorResponse.FieldError(
                                result.getMethodParameter().getParameterName(), error.getDefaultMessage())))
                .toList();
        return validation(fields, request);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ErrorResponse> constraintViolation(ConstraintViolationException ex,
                                                      HttpServletRequest request) {
        List<ErrorResponse.FieldError> fields = ex.getConstraintViolations().stream()
                .map(violation -> new ErrorResponse.FieldError(
                        violation.getPropertyPath().toString(), violation.getMessage()))
                .toList();
        return validation(fields, request);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingRequestHeaderException.class})
    ResponseEntity<ErrorResponse> unreadable(Exception ex, HttpServletRequest request) {
        return simple(HttpStatus.BAD_REQUEST, "INVALID_REQUEST",
                "La solicitud no tiene el formato esperado", request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErrorResponse> integrity(DataIntegrityViolationException ex, HttpServletRequest request) {
        log.warn("Restricción de base de datos violada en {} {}: {}", request.getMethod(),
                request.getRequestURI(), ex.getMostSpecificCause().getMessage());
        return simple(HttpStatus.CONFLICT, "DATA_CONFLICT",
                "La operación choca con datos existentes. Recarga e inténtalo de nuevo.", request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ErrorResponse> forbidden(AccessDeniedException ex, HttpServletRequest request) {
        return simple(HttpStatus.FORBIDDEN, "FORBIDDEN", "No tienes permiso para esta acción", request);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<ErrorResponse> noResource(NoResourceFoundException ex, HttpServletRequest request) {
        return simple(HttpStatus.NOT_FOUND, "NOT_FOUND", "El recurso no existe", request);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<ErrorResponse> methodNotAllowed(HttpRequestMethodNotSupportedException ex,
                                                   HttpServletRequest request) {
        return simple(HttpStatus.METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED", "Método no permitido", request);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErrorResponse> unexpected(Exception ex, HttpServletRequest request) {
        log.error("Error inesperado en {} {}", request.getMethod(), request.getRequestURI(), ex);
        return simple(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "Ocurrió un error inesperado. Inténtalo de nuevo.", request);
    }

    private ResponseEntity<ErrorResponse> domain(HttpStatus status, DomainException ex,
                                                 HttpServletRequest request) {
        return ResponseEntity.status(status).body(errors.build(status, ex.code(), ex.getMessage(),
                request.getRequestURI(), List.of(), ex.details()));
    }

    private ResponseEntity<ErrorResponse> validation(List<ErrorResponse.FieldError> fields,
                                                     HttpServletRequest request) {
        HttpStatus status = HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(errors.build(status, "VALIDATION_ERROR",
                "Revisa los datos enviados", request.getRequestURI(), fields, Map.of()));
    }

    private ResponseEntity<ErrorResponse> simple(HttpStatus status, String code, String message,
                                                 HttpServletRequest request) {
        return ResponseEntity.status(status).body(errors.build(status, code, message, request.getRequestURI()));
    }
}
