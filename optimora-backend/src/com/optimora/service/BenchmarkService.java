package com.optimora.service;

import com.optimora.algorithms.Knapsack1D;
import com.optimora.algorithms.Knapsack2D;
import com.optimora.algorithms.KnapsackBruteForce;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.util.JsonUtil;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Random;

public class BenchmarkService {
    private final KnapsackBruteForce bruteForce = new KnapsackBruteForce();
    private final Knapsack2D dp2d = new Knapsack2D();
    private final Knapsack1D dp1d = new Knapsack1D();

    public String runBenchmarksJson() {
        // JVM warm-up before timed measurements
        List<Item> warmItems = generateItems(12, 100, 99L);
        for (int i = 0; i < 15; i++) {
            bruteForce.solve(warmItems, 100);
            dp2d.solve(warmItems, 100, false);
            dp1d.solve(warmItems, 100);
        }

        // 1. Mixed Workload Benchmarks (Small, Medium, Large, Stress)
        StringBuilder workloadsJson = new StringBuilder("[");
        boolean firstW = true;
        int[][] workloads = {{5, 50}, {10, 100}, {20, 500}, {25, 1000}};
        String[] labels = {"Small", "Medium", "Large", "Stress"};

        for (int idx = 0; idx < workloads.length; idx++) {
            int n = workloads[idx][0];
            int w = workloads[idx][1];
            List<Item> items = generateItems(n, 42 + idx, 42L + idx);
            long expected = dp2d.solve(items, w, false).getMaximumValue();

            if (!firstW) workloadsJson.append(",");
            firstW = false;
            if (n <= 20) {
                workloadsJson.append(measureRow(labels[idx], "BRUTE_FORCE", n, w, expected, () -> bruteForce.solve(items, w)));
            } else {
                workloadsJson.append(skippedRow(labels[idx], "BRUTE_FORCE", n, w, "Skipped: O(2^n) exceeds interactive safety limit (n > 20)"));
            }
            workloadsJson.append(",").append(measureRow(labels[idx], "DP_2D", n, w, expected, () -> dp2d.solve(items, w, false)));
            workloadsJson.append(",").append(measureRow(labels[idx], "DP_1D", n, w, expected, () -> dp1d.solve(items, w)));
        }
        workloadsJson.append("]");

        // 2. Controlled Item-Scaling Experiment (Fixed W = 200, varying n)
        int fixedW = 200;
        int[] itemCounts = {5, 10, 14, 16, 18, 20, 50, 100};
        StringBuilder itemScaleJson = new StringBuilder("[");
        boolean firstI = true;
        for (int n : itemCounts) {
            List<Item> items = generateItems(n, 50, 100L + n);
            long expected = dp2d.solve(items, fixedW, false).getMaximumValue();
            if (!firstI) itemScaleJson.append(",");
            firstI = false;
            if (n <= 20) {
                itemScaleJson.append(measureRow("ItemScale", "BRUTE_FORCE", n, fixedW, expected, () -> bruteForce.solve(items, fixedW)));
            } else {
                itemScaleJson.append(skippedRow("ItemScale", "BRUTE_FORCE", n, fixedW, "Skipped: O(2^n) safety limit at n=" + n));
            }
            itemScaleJson.append(",").append(measureRow("ItemScale", "DP_2D", n, fixedW, expected, () -> dp2d.solve(items, fixedW, false)));
            itemScaleJson.append(",").append(measureRow("ItemScale", "DP_1D", n, fixedW, expected, () -> dp1d.solve(items, fixedW)));
        }
        itemScaleJson.append("]");

        // 3. Controlled Capacity-Scaling Experiment (Fixed n = 20, varying W: DP_2D vs DP_1D)
        int fixedN = 20;
        int[] capacities = {100, 500, 1000, 5000, 10000, 25000};
        List<Item> capBase = generateItems(fixedN, 80, 777L);
        StringBuilder capScaleJson = new StringBuilder("[");
        boolean firstC = true;
        for (int w : capacities) {
            long expected = dp2d.solve(capBase, w, false).getMaximumValue();
            if (!firstC) capScaleJson.append(",");
            firstC = false;
            capScaleJson.append(measureRow("CapacityScale", "DP_2D", fixedN, w, expected, () -> dp2d.solve(capBase, w, false)));
            capScaleJson.append(",").append(measureRow("CapacityScale", "DP_1D", fixedN, w, expected, () -> dp1d.solve(capBase, w)));
        }
        capScaleJson.append("]");

        return "{"
            + "\"timestamp\":\"" + Instant.now().toString() + "\","
            + "\"environment\":{"
            + "\"javaVersion\":\"" + JsonUtil.escape(System.getProperty("java.version")) + "\","
            + "\"os\":\"" + JsonUtil.escape(System.getProperty("os.name") + " " + System.getProperty("os.arch")) + "\","
            + "\"repeats\":5,"
            + "\"jvmWarmup\":true,"
            + "\"memoryMethod\":\"Theoretical/Structural Byte Estimate (not direct JVM heap profiling)\""
            + "},"
            + "\"workloads\":" + workloadsJson.toString() + ","
            + "\"itemScaling\":" + itemScaleJson.toString() + ","
            + "\"capacityScaling\":" + capScaleJson.toString()
            + "}";
    }

    private interface SolverCall {
        OptimizationResult run();
    }

    private String measureRow(String category, String algo, int n, int w, long expected, SolverCall call) {
        int repeats = 5;
        double[] times = new double[repeats];
        OptimizationResult last = null;
        for (int r = 0; r < repeats; r++) {
            last = call.run();
            times[r] = last.getExecutionTimeMs();
        }
        Arrays.sort(times);
        double median = times[repeats / 2];
        boolean correct = last != null && last.getMaximumValue() == expected;

        return String.format(
            Locale.US,
            "{\"category\":\"%s\",\"algorithm\":\"%s\",\"n\":%d,\"capacity\":%d,"
            + "\"medianMs\":%.4f,\"operations\":%d,\"estimatedMemoryBytes\":%d,"
            + "\"maxUtility\":%d,\"correct\":%s,\"skipped\":false}",
            JsonUtil.escape(category), JsonUtil.escape(algo), n, w,
            median, last.getOperations(), last.getEstimatedMemoryBytes(),
            last.getMaximumValue(), correct
        );
    }

    private String skippedRow(String category, String algo, int n, int w, String note) {
        return String.format(
            Locale.US,
            "{\"category\":\"%s\",\"algorithm\":\"%s\",\"n\":%d,\"capacity\":%d,"
            + "\"medianMs\":null,\"operations\":null,\"estimatedMemoryBytes\":null,"
            + "\"maxUtility\":null,\"correct\":true,\"skipped\":true,\"note\":\"%s\"}",
            JsonUtil.escape(category), JsonUtil.escape(algo), n, w, JsonUtil.escape(note)
        );
    }

    private List<Item> generateItems(int n, int maxW, long seed) {
        Random rng = new Random(seed);
        List<Item> items = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            items.add(new Item(i + 1, "Instrument-" + (i + 1), 1 + rng.nextInt(maxW), 10 + rng.nextInt(200)));
        }
        return items;
    }
}
