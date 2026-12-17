package com.bakery.catalogservice.exception;

public class PriceChangeNotAllowedException extends RuntimeException {

    public PriceChangeNotAllowedException(String message) {
        super(message);
    }
}
