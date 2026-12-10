package com.optimora.controller;

import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.service.BenchmarkService;
import com.optimora.service.OptimizationService;
import com.optimora.service.ValidationService;
import com.optimora.util.JsonParser;
import com.optimora.util.JsonUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

public class ApiRouter implements HttpHandler {
    private static final int MAX_REQUEST_BODY_BYTES = 512_000; // 512 KB

    private final OptimizationService optimizationService = new OptimizationService();
    private final BenchmarkService benchmarkService = new BenchmarkService();
    private final ValidationService validationService = new ValidationService();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");
        exchange.getResponseHeaders().add("Content-Type", "application/json; charset=UTF-8");

        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("GET".equals(method) && "/api/health".equals(path)) {
                send(exchange, 200, "{\"status\":\"UP\",\"engine\":\"OPTIMORA Java 17\",\"caseStudy\":172}");
            } else if ("GET".equals(method) && "/api/algorithms".equals(path)) {
                send(exchange, 200, algorithmsInfoJson());
            } else if ("POST".equals(method) && "/api/optimize".equals(path)) {
                String body = readBodyBounded(exchange.getRequestBody());
                Map<String, Object> req = JsonParser.parseObject(body);
                int capacity = JsonUtil.requireInt(req, "capacity");
                String algorithm = JsonUtil.requireString(req, "algorithm");
                List<Item> items = JsonUtil.requireItems(req);
                OptimizationResult res = optimizationService.optimize(items, capacity, algorithm);
                send(exchange, 200, JsonUtil.toJson(res));
            } else if ("POST".equals(method) && "/api/compare".equals(path)) {
                String body = readBodyBounded(exchange.getRequestBody());
                Map<String, Object> req = JsonParser.parseObject(body);
                int capacity = JsonUtil.requireInt(req, "capacity");
                List<Item> items = JsonUtil.requireItems(req);
                Map<String, Object> cmp = optimizationService.compareAll(items, capacity);
                String json = "{"
                    + "\"dp2d\":" + JsonUtil.toJson((OptimizationResult) cmp.get("dp2d")) + ","
                    + "\"dp1d\":" + JsonUtil.toJson((OptimizationResult) cmp.get("dp1d")) + ","
                    + "\"bruteForce\":" + (cmp.get("bruteForce") != null ? JsonUtil.toJson((OptimizationResult) cmp.get("bruteForce")) : "null") + ","
                    + "\"bruteForceNote\":" + (cmp.get("bruteForceNote") != null ? "\"" + JsonUtil.escape((String) cmp.get("bruteForceNote")) + "\"" : "null") + ","
                    + "\"allAgree\":" + cmp.get("allAgree")
                    + "}";
                send(exchange, 200, json);
            } else if ("POST".equals(method) && "/api/benchmark".equals(path)) {
                send(exchange, 200, benchmarkService.runBenchmarksJson());
            } else if ("POST".equals(method) && "/api/tests/run".equals(path)) {
                send(exchange, 200, validationService.runAllTestsJson());
            } else {
                send(exchange, 404, "{\"error\":\"Endpoint not found: " + JsonUtil.escape(path) + "\"}");
            }
        } catch (PayloadTooLargeException ex) {
            send(exchange, 413, "{\"error\":\"" + JsonUtil.escape(ex.getMessage()) + "\"}");
        } catch (ValidationException ex) {
            send(exchange, 400, "{\"error\":\"" + JsonUtil.escape(ex.getMessage()) + "\"}");
        } catch (Exception ex) {
            // Never expose internal stack traces to the client
            send(exchange, 500, "{\"error\":\"Internal server error while processing request.\"}");
        }
    }

    private String algorithmsInfoJson() {
        return "["
            + "{\"id\":\"BRUTE_FORCE\",\"name\":\"Brute Force Enumeration\",\"time\":\"O(2^n)\",\"space\":\"O(n) stack\",\"reconstruction\":true,\"role\":\"Baseline & Independent Oracle\"},"
            + "{\"id\":\"DP_2D\",\"name\":\"2D Dynamic Programming\",\"time\":\"O(nW)\",\"space\":\"O(nW) table\",\"reconstruction\":true,\"role\":\"Primary Solution + Backtracking\"},"
            + "{\"id\":\"DP_1D\",\"name\":\"1D Space-Optimized DP\",\"time\":\"O(nW)\",\"space\":\"O(W) array\",\"reconstruction\":false,\"role\":\"Memory-Optimized Reverse Sweep\"}"
            + "]";
    }

    private String readBodyBounded(InputStream is) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int total = 0;
        int read;
        while ((read = is.read(buf)) != -1) {
            total += read;
            if (total > MAX_REQUEST_BODY_BYTES) {
                throw new PayloadTooLargeException("Request body exceeds maximum size (" + MAX_REQUEST_BODY_BYTES + " bytes).");
            }
            baos.write(buf, 0, read);
        }
        return baos.toString(StandardCharsets.UTF_8);
    }

    private void send(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static class PayloadTooLargeException extends RuntimeException {
        PayloadTooLargeException(String msg) { super(msg); }
    }
}
