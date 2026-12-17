package com.bakery.ordersservice.exception;

public class WorkdayAccessDeniedException extends RuntimeException {

    public WorkdayAccessDeniedException(String message) {
        super(message);
    }
}
