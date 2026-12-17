package com.optimora;

import com.optimora.controller.ApiRouter;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.Executors;

public class OptimoraApplication {
    public static void main(String[] args) throws IOException {
        int port = 8080;
        String envPort = System.getenv("PORT");
        if (envPort != null && !envPort.isBlank()) {
            port = Integer.parseInt(envPort.trim());
        } else if (args.length > 0) {
            port = Integer.parseInt(args[0].trim());
        }

        String staticEnv = System.getenv("STATIC_DIR");
        Path staticDir = Paths.get(
            staticEnv != null && !staticEnv.isBlank() ? staticEnv.trim() : "../optimora-frontend/dist"
        ).toAbsolutePath().normalize();

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api", new ApiRouter());
        server.createContext("/", new StaticHandler(staticDir));
        server.setExecutor(Executors.newFixedThreadPool(4));
        server.start();
        System.out.println("OPTIMORA Java 17 Backend listening on http://localhost:" + port);
    }

    private static class StaticHandler implements HttpHandler {
        private final Path root;

        StaticHandler(Path root) {
            this.root = root;
        }

        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod()) && !"HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }
            String reqPath = exchange.getRequestURI().getPath();
            if (reqPath == null || "/".equals(reqPath)) {
                reqPath = "/index.html";
            }
            Path target = root.resolve(reqPath.substring(1)).normalize();
            if (!target.startsWith(root) || !Files.exists(target) || Files.isDirectory(target)) {
                target = root.resolve("index.html");
            }
            if (!Files.exists(target)) {
                byte[] msg = "OPTIMORA API running. Health: /api/health".getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "text/plain; charset=UTF-8");
                exchange.sendResponseHeaders(200, msg.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(msg);
                }
                return;
            }
            byte[] bytes = Files.readAllBytes(target);
            exchange.getResponseHeaders().add("Content-Type", contentType(target.getFileName().toString()));
            exchange.sendResponseHeaders(200, bytes.length);
            if (!"HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            }
        }

        private String contentType(String name) {
            if (name.endsWith(".html")) return "text/html; charset=UTF-8";
            if (name.endsWith(".js")) return "application/javascript; charset=UTF-8";
            if (name.endsWith(".css")) return "text/css; charset=UTF-8";
            if (name.endsWith(".svg")) return "image/svg+xml";
            if (name.endsWith(".png")) return "image/png";
            if (name.endsWith(".json")) return "application/json; charset=UTF-8";
            return "application/octet-stream";
        }
    }
}
