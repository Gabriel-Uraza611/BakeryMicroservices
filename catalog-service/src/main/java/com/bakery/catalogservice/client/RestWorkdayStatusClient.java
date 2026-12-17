package com.bakery.catalogservice.client;

import com.bakery.catalogservice.exception.WorkdayStatusUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class RestWorkdayStatusClient implements WorkdayStatusClient {

    private final RestClient restClient;

    public RestWorkdayStatusClient(
            @Value("${app.orders.base-url:http://localhost:8083}") String baseUrl) {
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    }

    @Override
    public WorkdayStatus getCurrentStatus() {
        try {
            WorkdayStatus status = restClient.get()
                    .uri("/api/workdays/access")
                    .retrieve()
                    .body(WorkdayStatus.class);
            if (status == null) {
                throw new WorkdayStatusUnavailableException();
            }
            return status;
        } catch (RestClientException ex) {
            throw new WorkdayStatusUnavailableException(ex);
        }
    }
}
