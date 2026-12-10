package com.optimora.service;

import com.optimora.algorithms.Knapsack1D;
import com.optimora.algorithms.Knapsack2D;
import com.optimora.algorithms.KnapsackBruteForce;
import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.util.JsonUtil;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public class ValidationService {
    private final KnapsackBruteForce bruteForce = new KnapsackBruteForce();
    private final Knapsack2D dp2d = new Knapsack2D();
    private final Knapsack1D dp1d = new Knapsack1D();

    public String runAllTestsJson() {
        long t0 = System.nanoTime();
        List<String> results = new ArrayList<>();

        results.add(checkCase("Normal Equipment Kit", Arrays.asList(
            new Item(1, "A", 2, 20),
            new Item(2, "B", 3, 30),
            new Item(3, "C", 4, 50)
        ), 7, 80, "Baseline 3-item kit with exact capacity match."));

        results.add(checkCase("Empty Input (n=0)", Collections.emptyList(), 10, 0,
            "No items available; all algorithms must return 0."));

        results.add(checkCase("Zero Capacity (W=0)", Arrays.asList(
            new Item(1, "Microscope", 4, 50),
            new Item(2, "Sensor", 2, 20)
        ), 0, 0, "Zero capacity with positive-weight items must return 0."));

        results.add(checkCase("All Items Exceed Capacity", Arrays.asList(
            new Item(1, "Centrifuge", 12, 80),
            new Item(2, "Spectrometer", 15, 100)
        ), 10, 0, "Every item exceeds W=10; optimal utility is 0."));

        results.add(checkCase("Capacity Exact Equal to Item Weight", Collections.singletonList(
            new Item(1, "Lidar", 6, 42)
        ), 6, 42, "Boundary check where w_i == W."));

        results.add(checkCase("Duplicate Weights (Different Utilities)", Arrays.asList(
            new Item(1, "Probe A", 4, 20),
            new Item(2, "Probe B", 4, 35),
            new Item(3, "Probe C", 4, 15)
        ), 8, 55, "Duplicate weights w=4 are valid; selects highest-utility pair (35+20)."));

        results.add(checkCase("Multiple Optimal Solutions (Ties)", Arrays.asList(
            new Item(1, "Unit X", 3, 25),
            new Item(2, "Unit Y", 2, 25),
            new Item(3, "Unit Z", 5, 50)
        ), 5, 50, "Both {X, Y} and {Z} yield 50; all solvers must agree on 50."));

        results.add(checkCase("Zero-Value Items", Arrays.asList(
            new Item(1, "Dummy Weight", 3, 0),
            new Item(2, "Core Sensor", 4, 45)
        ), 5, 45, "Item with u=0 adds no utility; selects Core Sensor."));

        results.add(checkCase("1D Anti-Reuse Invariant", Collections.singletonList(
            new Item(1, "Seismic Sensor", 3, 10)
        ), 9, 10, "Reverse loop in 1D DP prevents reusing single w=3 item 3 times."));

        results.add(checkCase("Large Valid Capacity (W=50,000)", Arrays.asList(
            new Item(1, "Cryo Rig", 12000, 140),
            new Item(2, "Spectrometer", 25000, 310),
            new Item(3, "Telemetry", 18000, 220),
            new Item(4, "Power Array", 15000, 190)
        ), 50000, 550, "Tests high-capacity integer indexing within 500k safeguard."));

        results.add(checkCase("Large Utility (32-bit Overflow Guard)", Arrays.asList(
            new Item(1, "Satellite Core", 3, 1_500_000_000L),
            new Item(2, "Cryo Array", 4, 1_500_000_000L)
        ), 7, 3_000_000_000L, "Verifies 64-bit long arithmetic avoids 32-bit int overflow (> 2.14B)."));

        results.add(checkSeededRandomOracle(25, 42L));

        results.add(checkInvalidCase("Invalid Negative Capacity",
            Collections.singletonList(new Item(1, "X", 2, 10)), -5,
            "Negative capacity violates domain constraint W >= 0."));
        results.add(checkInvalidCase("Invalid Non-Positive Weight",
            Collections.singletonList(new Item(1, "X", 0, 10)), 5,
            "InputValidator enforces positive integer item weights (w_i > 0)."));
        results.add(checkInvalidCase("Invalid Duplicate Item ID",
            Arrays.asList(new Item(1, "A", 2, 10), new Item(1, "B", 3, 20)), 5,
            "Unique item ID constraint rejects duplicate ID=1."));

        long passed = results.stream().filter(s -> s.contains("\"passed\":true")).count();
        double durationMs = (System.nanoTime() - t0) / 1_000_000.0;
        return "{"
            + "\"timestamp\":\"" + Instant.now().toString() + "\","
            + "\"executionTimeMs\":" + String.format(java.util.Locale.US, "%.4f", durationMs) + ","
            + "\"total\":" + results.size() + ","
            + "\"passed\":" + passed + ","
            + "\"results\":[" + String.join(",", results) + "]"
            + "}";
    }

    private String checkCase(String name, List<Item> items, int capacity, long expected, String description) {
        OptimizationResult rbf = bruteForce.solve(items, capacity);
        OptimizationResult r2d = dp2d.solve(items, capacity, false);
        OptimizationResult r1d = dp1d.solve(items, capacity);

        boolean weightOk = r2d.getTotalWeight() <= capacity && rbf.getTotalWeight() <= capacity;
        Set<Integer> uniq = new HashSet<>(r2d.getSelectedItemIds());
        boolean noDupes = uniq.size() == r2d.getSelectedItemIds().size();
        boolean agree = rbf.getMaximumValue() == expected
            && r2d.getMaximumValue() == expected
            && r1d.getMaximumValue() == expected
            && weightOk && noDupes;

        return "{"
            + "\"name\":\"" + JsonUtil.escape(name) + "\","
            + "\"description\":\"" + JsonUtil.escape(description) + "\","
            + "\"expected\":" + expected + ","
            + "\"bruteForce\":" + rbf.getMaximumValue() + ","
            + "\"dp2d\":" + r2d.getMaximumValue() + ","
            + "\"dp1d\":" + r1d.getMaximumValue() + ","
            + "\"weightOk\":" + weightOk + ","
            + "\"noDuplicates\":" + noDupes + ","
            + "\"passed\":" + agree + ","
            + "\"detail\":\"BF=" + rbf.getMaximumValue() + ", 2D=" + r2d.getMaximumValue() + ", 1D=" + r1d.getMaximumValue()
            + " | Weight " + r2d.getTotalWeight() + "/" + capacity + " | Unique items: " + noDupes + "\""
            + "}";
    }

    private String checkSeededRandomOracle(int trials, long seed) {
        Random rng = new Random(seed);
        int matches = 0;
        for (int t = 0; t < trials; t++) {
            int n = 1 + rng.nextInt(10);
            int cap = rng.nextInt(35);
            List<Item> items = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                items.add(new Item(i + 1, "R" + i, 1 + rng.nextInt(12), rng.nextInt(100)));
            }
            long vBf = bruteForce.solve(items, cap).getMaximumValue();
            long v2d = dp2d.solve(items, cap, false).getMaximumValue();
            long v1d = dp1d.solve(items, cap).getMaximumValue();
            if (vBf == v2d && v2d == v1d) matches++;
        }
        boolean ok = matches == trials;
        return "{"
            + "\"name\":\"Seeded Random Oracle (" + trials + " cases, seed=" + seed + ")\","
            + "\"description\":\"Cross-validates 2D DP & 1D DP against Brute-Force oracle on random small inputs (n<=10).\","
            + "\"expected\":" + trials + ","
            + "\"bruteForce\":" + matches + ","
            + "\"dp2d\":" + matches + ","
            + "\"dp1d\":" + matches + ","
            + "\"weightOk\":true,"
            + "\"noDuplicates\":true,"
            + "\"passed\":" + ok + ","
            + "\"detail\":\"" + matches + "/" + trials + " random instances matched Brute-Force oracle exactly.\""
            + "}";
    }

    private String checkInvalidCase(String name, List<Item> items, int capacity, String description) {
        boolean rejected = false;
        String msg = "";
        try {
            dp2d.solve(items, capacity, false);
        } catch (ValidationException ex) {
            rejected = true;
            msg = ex.getMessage();
        }
        return "{"
            + "\"name\":\"" + JsonUtil.escape(name) + "\","
            + "\"description\":\"" + JsonUtil.escape(description) + "\","
            + "\"expected\":null,"
            + "\"bruteForce\":null,"
            + "\"dp2d\":null,"
            + "\"dp1d\":null,"
            + "\"weightOk\":true,"
            + "\"noDuplicates\":true,"
            + "\"passed\":" + rejected + ","
            + "\"detail\":\"ValidationException raised: " + JsonUtil.escape(msg) + "\""
            + "}";
    }
}
