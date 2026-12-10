package com.optimora.algorithms;

import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.validation.InputValidator;
import java.util.Collections;
import java.util.List;

public class Knapsack1D {
    public OptimizationResult solve(List<Item> items, int capacity) {
        InputValidator.validate(items, capacity, "DP_1D");
        int n = items.size();
        long t0 = System.nanoTime();

        if (n == 0 || capacity == 0) {
            long t1 = System.nanoTime();
            return new OptimizationResult(
                "DP_1D", 0L, 0L, capacity,
                Collections.emptyList(), Collections.emptyList(),
                0L, (t1 - t0) / 1_000_000.0, (long) (capacity + 1) * 8L,
                null,
                false,
                "Empty item list or zero capacity: optimal utility is 0."
            );
        }

        long[] dp = new long[capacity + 1];
        long operations = 0L;

        for (int i = 0; i < n; i++) {
            Item item = items.get(i);
            int w_i = item.getWeight();
            long u_i = item.getValue();
            if (w_i > capacity) {
                continue;
            }
            // Descending capacity sweep preserves the 0/1 at-most-once invariant
            for (int w = capacity; w >= w_i; w--) {
                operations++;
                long take = Math.addExact(dp[w - w_i], u_i);
                if (take > dp[w]) {
                    dp[w] = take;
                }
            }
        }

        long t1 = System.nanoTime();
        long memBytes = (long) (capacity + 1) * 8L;

        String explanation = "1D rolling array of size " + (capacity + 1) + " updated in descending capacity order "
            + "(" + operations + " transitions). Optimal utility = " + dp[capacity]
            + ". Item reconstruction is omitted in basic O(W) space mode.";

        return new OptimizationResult(
            "DP_1D",
            dp[capacity],
            -1L,
            -1L,
            Collections.emptyList(),
            Collections.emptyList(),
            operations,
            (t1 - t0) / 1_000_000.0,
            memBytes,
            null,
            false,
            explanation
        );
    }
}
