package com.bakery.ordersservice.client;

public interface CatalogClient {

    CatalogProduct getProduct(Long productId, String authorizationHeader);
}
