package com.bakery.userservice.client;

import com.bakery.userservice.exception.WorkdayAccessUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class RestWorkdayAccessClient implements WorkdayAccessClient {

    private final RestClient restClient;

    public RestWorkdayAccessClient(
            @Value("${app.orders-service.base-url:http://localhost:8083}") String baseUrl) {
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    }

    @Override
    public WorkdayLoginAccessResponse checkCashierAccess() {
        try {
            WorkdayLoginAccessResponse response = restClient.get()
                    .uri("/api/workdays/login-access")
                    .retrieve()
                    .body(WorkdayLoginAccessResponse.class);
            if (response == null) {
                throw new WorkdayAccessUnavailableException("Could not verify workday access");
            }
            return response;
        } catch (RestClientException ex) {
            throw new WorkdayAccessUnavailableException("Could not verify workday access");
        }
    }
}
