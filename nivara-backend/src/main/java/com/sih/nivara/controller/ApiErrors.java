package com.sih.nivara.controller;

import org.springframework.core.MethodParameter;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.RequestBodyAdviceAdapter;
import java.lang.reflect.Type;
import java.util.*;

@RestControllerAdvice
public class ApiErrors extends RequestBodyAdviceAdapter {
    public record Problem(int status, String message, Map<String,String> fields) {}

    @Override
    public boolean supports(MethodParameter parameter, Type type, Class<? extends HttpMessageConverter<?>> converter) {
        return true;
    }

    @Override
    public Object afterBodyRead(Object body, HttpInputMessage input, MethodParameter parameter,
                                Type type, Class<? extends HttpMessageConverter<?>> converter) {
        checkText(body);
        return body;
    }

    private static void checkText(Object value) {
        if (value instanceof String text && text.indexOf(0) >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (value instanceof Iterable<?> items) items.forEach(ApiErrors::checkText);
        if (value instanceof Record record) {
            try {
                for (var component : record.getClass().getRecordComponents())
                    checkText(component.getAccessor().invoke(record));
            } catch (ReflectiveOperationException e) {
                throw new IllegalStateException("Could not validate request", e);
            }
        }
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Problem validation(MethodArgumentNotValidException error) {
        Map<String,String> fields = new TreeMap<>();
        error.getFieldErrors().forEach(f -> fields.putIfAbsent(f.getField(),
                Objects.requireNonNullElse(f.getDefaultMessage(), "Invalid value")));
        return new Problem(400, "Check these fields: " + String.join(", ", fields.keySet()), fields);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Problem malformed() {
        return new Problem(400, "Check the format of your entries.", Map.of());
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    Problem conflict() {
        return new Problem(409, "This record changed. Refresh and try again.", Map.of());
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Problem> status(ResponseStatusException error) {
        int status = error.getStatusCode().value();
        String message = switch (status) {
            case 400 -> "Check your entries and remove invalid characters.";
            case 401 -> "Check your sign-in details.";
            case 403 -> "You do not have permission for this action.";
            case 404 -> "This item is unavailable.";
            case 409 -> "This change conflicts with an existing record. Refresh and try again.";
            default -> "Could not complete your request. Please try again.";
        };
        return ResponseEntity.status(status).body(new Problem(status, message, Map.of()));
    }
}
