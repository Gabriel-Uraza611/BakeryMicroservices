package com.bakery.catalogservice.exception;

public class WorkdayStatusUnavailableException extends RuntimeException {

    public WorkdayStatusUnavailableException() {
        super("Could not verify the current workday status");
    }

    public WorkdayStatusUnavailableException(Throwable cause) {
        super("Could not verify the current workday status", cause);
    }
}
