package com.optimora.service;

import com.optimora.algorithms.Knapsack1D;
import com.optimora.algorithms.Knapsack2D;
import com.optimora.algorithms.KnapsackBruteForce;
import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class OptimizationService {
    private final KnapsackBruteForce bruteForce = new KnapsackBruteForce();
    private final Knapsack2D dp2d = new Knapsack2D();
    private final Knapsack1D dp1d = new Knapsack1D();

    public OptimizationResult optimize(List<Item> items, int capacity, String algorithm) {
        if (algorithm == null) {
            throw new ValidationException("Algorithm must be specified (BRUTE_FORCE, DP_2D, or DP_1D).");
        }
        switch (algorithm.toUpperCase()) {
            case "BRUTE_FORCE":
                return bruteForce.solve(items, capacity);
            case "DP_2D":
                return dp2d.solve(items, capacity, true);
            case "DP_1D":
                return dp1d.solve(items, capacity);
            default:
                throw new ValidationException("Unsupported algorithm: " + algorithm);
        }
    }

    public Map<String, Object> compareAll(List<Item> items, int capacity) {
        OptimizationResult r2d = dp2d.solve(items, capacity, true);
        OptimizationResult r1d = dp1d.solve(items, capacity);
        OptimizationResult rbf = null;
        String bfNote = null;

        if (items.size() <= KnapsackBruteForce.MAX_BRUTE_FORCE_ITEMS) {
            rbf = bruteForce.solve(items, capacity);
        } else {
            bfNote = "Skipped Brute Force: n=" + items.size() + " exceeds safety bound (" + KnapsackBruteForce.MAX_BRUTE_FORCE_ITEMS + ").";
        }

        boolean allAgree = (r2d.getMaximumValue() == r1d.getMaximumValue())
            && (rbf == null || rbf.getMaximumValue() == r2d.getMaximumValue());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("dp2d", r2d);
        out.put("dp1d", r1d);
        out.put("bruteForce", rbf);
        out.put("bruteForceNote", bfNote);
        out.put("allAgree", allAgree);
        return out;
    }
}
