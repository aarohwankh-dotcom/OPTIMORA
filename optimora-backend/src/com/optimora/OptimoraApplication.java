package com.optimora;

import com.optimora.controller.ApiRouter;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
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

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api", new ApiRouter());
        server.setExecutor(Executors.newFixedThreadPool(4));
        server.start();
        System.out.println("OPTIMORA Java 17 Backend listening on http://localhost:" + port);
    }
}
