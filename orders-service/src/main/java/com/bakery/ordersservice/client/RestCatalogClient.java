package com.bakery.ordersservice.client;

import com.bakery.ordersservice.exception.CatalogServiceUnavailableException;
import com.bakery.ordersservice.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Component
public class RestCatalogClient implements CatalogClient {

    private final RestClient restClient;

    public RestCatalogClient(@Value("${app.catalog.base-url:http://localhost:8082}") String baseUrl) {
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    }

    @Override
    public CatalogProduct getProduct(Long productId, String authorizationHeader) {
        try {
            CatalogProduct product = restClient.get()
                    .uri("/api/products/{id}", productId)
                    .header(HttpHeaders.AUTHORIZATION, authorizationHeader)
                    .retrieve()
                    .body(CatalogProduct.class);
            if (product == null) {
                throw new CatalogServiceUnavailableException("Catalog service returned an empty response");
            }
            return product;
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().value() == 404) {
                throw new ResourceNotFoundException("Product not found");
            }
            throw new CatalogServiceUnavailableException("Catalog service could not validate the product");
        } catch (RestClientException ex) {
            throw new CatalogServiceUnavailableException("Catalog service is unavailable");
        }
    }
}
