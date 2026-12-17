package com.bakery.gateway;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.EntityExchangeResult;
import org.springframework.test.web.reactive.server.WebTestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiGatewayRoutingTest {

    private static HttpServer usersServer;
    private static HttpServer catalogServer;
    private static HttpServer ordersServer;
    private static int usersPort;
    private static int catalogPort;
    private static int ordersPort;

    @LocalServerPort
    private int gatewayPort;

    @DynamicPropertySource
    static void gatewayProperties(DynamicPropertyRegistry registry) throws IOException {
        if (usersServer == null) {
            usersServer = startStub("users");
            catalogServer = startStub("catalog");
            ordersServer = startStub("orders");
            usersPort = usersServer.getAddress().getPort();
            catalogPort = catalogServer.getAddress().getPort();
            ordersPort = ordersServer.getAddress().getPort();
        }
        registry.add("app.services.users-url", () -> "http://localhost:" + usersPort);
        registry.add("app.services.catalog-url", () -> "http://localhost:" + catalogPort);
        registry.add("app.services.orders-url", () -> "http://localhost:" + ordersPort);
    }

    @AfterAll
    static void stopStubs() {
        if (usersServer != null) {
            usersServer.stop(0);
            catalogServer.stop(0);
            ordersServer.stop(0);
        }
    }

    private static HttpServer startStub(String service) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.createContext("/", exchange -> respond(exchange, service));
        server.start();
        return server;
    }

    private static void respond(HttpExchange exchange, String service) throws IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        String authorization = exchange.getRequestHeaders().getFirst("Authorization");
        String response = service
                + "|" + exchange.getRequestURI().getPath()
                + "|" + exchange.getRequestMethod()
                + "|" + (authorization == null ? "" : authorization)
                + "|" + body;
        byte[] bytes = response.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "text/plain");
        exchange.sendResponseHeaders(200, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    private WebTestClient client() {
        return WebTestClient.bindToServer()
                .baseUrl("http://localhost:" + gatewayPort)
                .build();
    }

    @Test
    void routesAuthToUsersService() {
        client().post()
                .uri("/api/auth/login")
                .header("Authorization", "Bearer test-token")
                .header("Content-Type", "application/json")
                .bodyValue("{\"username\":\"admin\"}")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("users|/api/auth/login|POST|Bearer test-token|{\"username\":\"admin\"}");
    }

    @Test
    void routesProductsToCatalogService() {
        client().get()
                .uri("/api/products/32")
                .header("Authorization", "Bearer test-token")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("catalog|/api/products/32|GET|Bearer test-token|");
    }

    @Test
    void routesProductTypesToCatalogService() {
        client().get()
                .uri("/api/product-types")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("catalog|/api/product-types|GET||");
    }

    @Test
    void routesOrdersToOrdersService() {
        client().patch()
                .uri("/api/orders/1/pay")
                .header("Authorization", "Bearer test-token")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("orders|/api/orders/1/pay|PATCH|Bearer test-token|");
    }

    @Test
    void routesWorkdaysLeftoversAndStatsToOrdersService() {
        client().get()
                .uri("/api/workdays/login-access")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("orders|/api/workdays/login-access|GET||");

        client().get()
                .uri("/api/leftovers")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("orders|/api/leftovers|GET||");

        client().get()
                .uri("/api/stats/summary")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .isEqualTo("orders|/api/stats/summary|GET||");
    }

    @Test
    void corsPreflightAllowsFrontendOrigin() {
        EntityExchangeResult<byte[]> result = client().options()
                .uri("/api/products")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("Access-Control-Allow-Origin", "http://localhost:5173")
                .expectBody().returnResult();
        String allowedMethods = result.getResponseHeaders().getFirst("Access-Control-Allow-Methods");
        String allowedHeaders = result.getResponseHeaders().getFirst("Access-Control-Allow-Headers");
        assertEquals(true, allowedMethods != null && allowedMethods.contains("GET"));
        assertEquals(true, allowedHeaders != null && allowedHeaders.toLowerCase().contains("authorization"));
    }

    @Test
    void corsPreflightRejectsDisallowedOrigin() {
        EntityExchangeResult<byte[]> result = client().options()
                .uri("/api/products")
                .header("Origin", "http://evil.example")
                .header("Access-Control-Request-Method", "GET")
                .exchange()
                .expectBody().returnResult();
        assertNull(result.getResponseHeaders().getFirst("Access-Control-Allow-Origin"));
    }

    @Test
    void unknownRouteReturnsNotFound() {
        client().get()
                .uri("/api/unknown")
                .exchange()
                .expectStatus().isNotFound();
    }
}
