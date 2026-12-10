package com.optimora.algorithms;

import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import com.optimora.validation.InputValidator;
import java.util.ArrayList;
import java.util.List;

public class KnapsackBruteForce {
    public static final int MAX_BRUTE_FORCE_ITEMS = 25;

    private static class State {
        long bestValue = 0L;
        long bestWeight = 0L;
        List<Integer> bestIndices = new ArrayList<>();
        long operations = 0L;
    }

    public OptimizationResult solve(List<Item> items, int capacity) {
        InputValidator.validate(items, capacity, "BRUTE_FORCE");
        int n = items.size();
        if (n > MAX_BRUTE_FORCE_ITEMS) {
            throw new ValidationException(
                "Brute Force is limited to n <= " + MAX_BRUTE_FORCE_ITEMS + " items (O(2^n) bound)."
            );
        }

        long t0 = System.nanoTime();
        State state = new State();
        List<Integer> current = new ArrayList<>();
        dfs(items, capacity, 0, 0L, 0L, current, state);
        long t1 = System.nanoTime();

        List<Integer> selectedIds = new ArrayList<>();
        List<String> selectedNames = new ArrayList<>();
        for (int idx : state.bestIndices) {
            selectedIds.add(items.get(idx).getId());
            selectedNames.add(items.get(idx).getName());
        }

        String explanation = n == 0 || capacity == 0
            ? "Empty input or zero capacity: optimal utility is 0."
            : "Evaluated " + state.operations + " recursive states across subsets; selected "
              + selectedNames + " (weight " + state.bestWeight + "/" + capacity + ", utility " + state.bestValue + ").";

        return new OptimizationResult(
            "BRUTE_FORCE",
            state.bestValue,
            state.bestWeight,
            (long) capacity - state.bestWeight,
            selectedIds,
            selectedNames,
            state.operations,
            (t1 - t0) / 1_000_000.0,
            (long) n * 32L,
            null,
            true,
            explanation
        );
    }

    private void dfs(
            List<Item> items, int capacity, int idx,
            long currWeight, long currValue,
            List<Integer> current, State state) {
        state.operations++;
        if (idx == items.size()) {
            if (currValue > state.bestValue) {
                state.bestValue = currValue;
                state.bestWeight = currWeight;
                state.bestIndices = new ArrayList<>(current);
            }
            return;
        }

        // Option 1: Skip item idx
        dfs(items, capacity, idx + 1, currWeight, currValue, current, state);

        // Option 2: Take item idx if feasible
        Item item = items.get(idx);
        long nextW = currWeight + (long) item.getWeight();
        if (nextW <= capacity) {
            current.add(idx);
            dfs(items, capacity, idx + 1,
                nextW,
                Math.addExact(currValue, item.getValue()),
                current, state);
            current.remove(current.size() - 1);
        }
    }
}
