package com.bakery.ordersservice.exception;

public class CatalogServiceUnavailableException extends RuntimeException {

    public CatalogServiceUnavailableException(String message) {
        super(message);
    }
}
