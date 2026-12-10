package com.optimora.test;

import com.optimora.algorithms.Knapsack1D;
import com.optimora.algorithms.Knapsack2D;
import com.optimora.algorithms.KnapsackBruteForce;
import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.util.JsonParser;
import com.optimora.util.JsonUtil;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public class KnapsackTestSuite {
    private static int passed = 0;
    private static int failed = 0;

    public static void main(String[] args) {
        KnapsackBruteForce bf = new KnapsackBruteForce();
        Knapsack2D dp2 = new Knapsack2D();
        Knapsack1D dp1 = new Knapsack1D();

        // A. Normal baseline
        check("A. Baseline: A(2,20), B(3,30), C(4,50), W=7 -> 80", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 2, 20),
            new Item(2, "B", 3, 30),
            new Item(3, "C", 4, 50)
        ), 7, 80L);

        // B. Empty item list
        check("B. Empty item list: n=0, W=7 -> 0", bf, dp2, dp1, Collections.emptyList(), 7, 0L);

        // C. Zero capacity
        check("C. Zero capacity: A(2,20), B(3,30), W=0 -> 0", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 2, 20), new Item(2, "B", 3, 30)
        ), 0, 0L);

        // D. All items overweight
        check("D. All items overweight: A(8,20), B(10,30), W=7 -> 0", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 8, 20), new Item(2, "B", 10, 30)
        ), 7, 0L);

        // E. One item fits exactly
        check("E. One item fits exactly: A(7,50), W=7 -> 50", bf, dp2, dp1, Collections.singletonList(
            new Item(1, "A", 7, 50)
        ), 7, 50L);

        // F. One item exceeds capacity
        check("F. One item exceeds capacity: A(8,50), W=7 -> 0", bf, dp2, dp1, Collections.singletonList(
            new Item(1, "A", 8, 50)
        ), 7, 0L);

        // G. Only one item
        check("G. Only one item: A(2,20), W=7 -> 20", bf, dp2, dp1, Collections.singletonList(
            new Item(1, "A", 2, 20)
        ), 7, 20L);

        // H. Two items together exactly fill capacity
        check("H. Two items fill capacity: A(3,30), B(4,50), W=7 -> 80", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 3, 30), new Item(2, "B", 4, 50)
        ), 7, 80L);

        // I. Better individual item versus combination
        check("I. Combination beats single: A(4,50), B(3,30), C(2,30), W=5 -> 60", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 4, 50), new Item(2, "B", 3, 30), new Item(3, "C", 2, 30)
        ), 5, 60L);
        check("I2. Tied single vs combination: A(4,50), B(3,30), C(2,20), W=5 -> 50", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 4, 50), new Item(2, "B", 3, 30), new Item(3, "C", 2, 20)
        ), 5, 50L);

        // J. Duplicate weights
        check("J. Duplicate weights: A(4,20), B(4,35), C(4,15), W=8 -> 55", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 4, 20), new Item(2, "B", 4, 35), new Item(3, "C", 4, 15)
        ), 8, 55L);

        // K. Multiple optimal combinations
        check("K. Multiple optima: A(2,20), B(2,20), C(4,40), W=4 -> 40", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 2, 20), new Item(2, "B", 2, 20), new Item(3, "C", 4, 40)
        ), 4, 40L);

        // L. Capacity greater than all item weights
        check("L. Capacity > sum of weights: W=20 -> 100", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 2, 20), new Item(2, "B", 3, 30), new Item(3, "C", 4, 50)
        ), 20, 100L);

        // M. Item order changed
        check("M. Reordered items: C(4,50), A(2,20), B(3,30), W=7 -> 80", bf, dp2, dp1, Arrays.asList(
            new Item(1, "C", 4, 50), new Item(2, "A", 2, 20), new Item(3, "B", 3, 30)
        ), 7, 80L);

        // N. Zero utility
        check("N. Zero utility: A(2,0), B(3,30), W=3 -> 30", bf, dp2, dp1, Arrays.asList(
            new Item(1, "A", 2, 0), new Item(2, "B", 3, 30)
        ), 3, 30L);

        // O. Large utility & 64-bit overflow protection
        check("O. 64-bit Long Overflow Guard (> Integer.MAX_VALUE)", bf, dp2, dp1, Arrays.asList(
            new Item(1, "HugeA", 3, 1_500_000_000L),
            new Item(2, "HugeB", 4, 1_500_000_000L)
        ), 7, 3_000_000_000L);

        // 1D anti-reuse invariant
        check("1D Anti-Reuse (w=3, u=10, W=9 -> 10)", bf, dp2, dp1, Collections.singletonList(
            new Item(1, "Single", 3, 10)
        ), 9, 10L);

        // 50 Random Oracle Cross-Checks
        Random rng = new Random(42L);
        boolean oracleOk = true;
        for (int t = 0; t < 50; t++) {
            int n = 1 + rng.nextInt(10);
            int cap = rng.nextInt(30);
            List<Item> randItems = new java.util.ArrayList<>();
            for (int i = 0; i < n; i++) {
                randItems.add(new Item(i + 1, "R" + i, 1 + rng.nextInt(12), rng.nextInt(100)));
            }
            long vBf = bf.solve(randItems, cap).getMaximumValue();
            long v2d = dp2.solve(randItems, cap, false).getMaximumValue();
            long v1d = dp1.solve(randItems, cap).getMaximumValue();
            if (vBf != v2d || v2d != v1d) {
                oracleOk = false;
                break;
            }
        }
        record("50 Random Oracle Cross-Checks", oracleOk);

        // Safeguards & JSON parser checks
        boolean caughtWorkload = false;
        try {
            List<Item> many = new java.util.ArrayList<>();
            for (int i = 1; i <= 500; i++) many.add(new Item(i, "M" + i, 10, 10));
            dp2.solve(many, 20000, false);
        } catch (ValidationException e) {
            caughtWorkload = true;
        }
        record("Reject Unsafe 2D DP Workload (10M cells)", caughtWorkload);

        boolean caughtNeg = false;
        try {
            dp2.solve(Collections.singletonList(new Item(1, "A", 2, 10)), -1, false);
        } catch (ValidationException e) {
            caughtNeg = true;
        }
        record("Reject Negative Capacity", caughtNeg);

        boolean jsonEscOk = false;
        try {
            Map<String, Object> obj = JsonParser.parseObject(
                "{\"capacity\":7,\"algorithm\":\"DP_2D\",\"items\":[{\"id\":1,\"name\":\"Lab \\\"A\\\" \\u0042\",\"weight\":2,\"value\":20}]}"
            );
            List<Item> parsed = JsonUtil.requireItems(obj);
            jsonEscOk = parsed.size() == 1 && "Lab \"A\" B".equals(parsed.get(0).getName());
        } catch (Exception ignored) {}
        record("JSON Parser Escaped Quotes & Unicode", jsonEscOk);

        boolean jsonMalformedRejected = false;
        try {
            JsonParser.parseObject("{\"capacity\":7, \"items\":[{broken}]}");
        } catch (ValidationException e) {
            jsonMalformedRejected = true;
        }
        record("JSON Parser Rejects Malformed JSON", jsonMalformedRejected);

        System.out.println("\nSummary: " + passed + " passed, " + failed + " failed.");
        if (failed > 0) System.exit(1);
    }

    private static void check(
            String name, KnapsackBruteForce bf, Knapsack2D dp2, Knapsack1D dp1,
            List<Item> items, int cap, long expected) {
        OptimizationResult r1 = bf.solve(items, cap);
        OptimizationResult r2 = dp2.solve(items, cap, false);
        OptimizationResult r3 = dp1.solve(items, cap);

        boolean ok = r1.getMaximumValue() == expected
            && r2.getMaximumValue() == expected
            && r3.getMaximumValue() == expected
            && verifyReconstructed(items, r1, cap, expected)
            && verifyReconstructed(items, r2, cap, expected)
            && !r3.isReconstructionSupported();
        record(name, ok);
    }

    private static boolean verifyReconstructed(List<Item> items, OptimizationResult res, int cap, long expected) {
        Map<Integer, Item> byId = new HashMap<>();
        for (Item it : items) byId.put(it.getId(), it);

        Set<Integer> seen = new HashSet<>();
        long wSum = 0;
        long vSum = 0;
        for (int id : res.getSelectedItemIds()) {
            if (!seen.add(id)) return false;
            Item it = byId.get(id);
            if (it == null) return false;
            wSum += it.getWeight();
            vSum += it.getValue();
        }
        return wSum <= cap && wSum == res.getTotalWeight() && vSum == expected;
    }

    private static void record(String name, boolean ok) {
        if (ok) {
            passed++;
            System.out.println("[PASS] " + name);
        } else {
            failed++;
            System.out.println("[FAIL] " + name);
        }
    }
}
