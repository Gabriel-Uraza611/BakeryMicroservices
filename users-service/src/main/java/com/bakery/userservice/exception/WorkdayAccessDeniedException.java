package com.bakery.userservice.exception;

public class WorkdayAccessDeniedException extends RuntimeException {

    public WorkdayAccessDeniedException(String message) {
        super(message);
    }
}
