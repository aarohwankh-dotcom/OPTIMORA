package com.optimora.algorithms;

import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.validation.InputValidator;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Knapsack2D {
    public OptimizationResult solve(List<Item> items, int capacity, boolean includeTable) {
        InputValidator.validate(items, capacity, "DP_2D");
        int n = items.size();
        long t0 = System.nanoTime();

        if (n == 0 || capacity == 0) {
            long t1 = System.nanoTime();
            return new OptimizationResult(
                "DP_2D", 0L, 0L, capacity,
                Collections.emptyList(), Collections.emptyList(),
                0L, (t1 - t0) / 1_000_000.0, 0L,
                includeTable ? new long[n + 1][capacity + 1] : null,
                true,
                "Empty item list or zero capacity: optimal utility is 0."
            );
        }

        long[][] dp = new long[n + 1][capacity + 1];
        long operations = 0L;

        for (int i = 1; i <= n; i++) {
            Item item = items.get(i - 1);
            int w_i = item.getWeight();
            long u_i = item.getValue();
            for (int w = 0; w <= capacity; w++) {
                operations++;
                long skip = dp[i - 1][w];
                if (w_i <= w) {
                    long take = Math.addExact(dp[i - 1][w - w_i], u_i);
                    dp[i][w] = Math.max(take, skip);
                } else {
                    dp[i][w] = skip;
                }
            }
        }

        // Reconstruct selected items by backtracking from dp[n][capacity]
        List<Integer> selectedIds = new ArrayList<>();
        List<String> selectedNames = new ArrayList<>();
        long totalWeight = 0L;
        int remW = capacity;
        for (int i = n; i >= 1; i--) {
            if (dp[i][remW] != dp[i - 1][remW]) {
                Item chosen = items.get(i - 1);
                selectedIds.add(chosen.getId());
                selectedNames.add(chosen.getName());
                totalWeight += chosen.getWeight();
                remW -= chosen.getWeight();
            }
        }
        Collections.reverse(selectedIds);
        Collections.reverse(selectedNames);

        long t1 = System.nanoTime();
        long memBytes = (long) (n + 1) * (long) (capacity + 1) * 8L;
        long[][] tableOut = (includeTable && n <= 25 && capacity <= 50) ? dp : null;

        String explanation = "Built (" + (n + 1) + " x " + (capacity + 1) + ") DP table (" + operations
            + " transitions). Backtracking selected " + selectedNames
            + " for total weight " + totalWeight + "/" + capacity + " and utility " + dp[n][capacity] + ".";

        return new OptimizationResult(
            "DP_2D",
            dp[n][capacity],
            totalWeight,
            (long) capacity - totalWeight,
            selectedIds,
            selectedNames,
            operations,
            (t1 - t0) / 1_000_000.0,
            memBytes,
            tableOut,
            true,
            explanation
        );
    }
}
