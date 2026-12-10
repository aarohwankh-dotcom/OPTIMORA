package com.optimora.validation;

import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class InputValidator {
    public static final int MAX_CAPACITY_LIMIT = 500_000;
    public static final int MAX_ITEMS_LIMIT = 2_000;
    public static final long MAX_DP_CELLS = 5_000_000L;
    public static final long MAX_ESTIMATED_DP_MEMORY_BYTES = 40_000_000L;
    public static final long MAX_OPERATIONS_LIMIT = 5_000_000L;
    public static final long MAX_VALUE_LIMIT = 1_000_000_000_000L; // 10^12 per item

    private InputValidator() {}

    public static void validate(List<Item> items, int capacity) {
        validate(items, capacity, null);
    }

    public static void validate(List<Item> items, int capacity, String algorithm) {
        if (capacity < 0) {
            throw new ValidationException("Capacity must be a non-negative integer, got: " + capacity);
        }
        if (capacity > MAX_CAPACITY_LIMIT) {
            throw new ValidationException("Capacity exceeds safety bound (" + MAX_CAPACITY_LIMIT + "): " + capacity);
        }
        if (items == null) {
            throw new ValidationException("Items list cannot be null.");
        }
        if (items.size() > MAX_ITEMS_LIMIT) {
            throw new ValidationException("Item count exceeds safety bound (" + MAX_ITEMS_LIMIT + "): " + items.size());
        }

        Set<Integer> seenIds = new HashSet<>();
        for (int i = 0; i < items.size(); i++) {
            Item item = items.get(i);
            if (item == null) {
                throw new ValidationException("Item at index " + i + " is null.");
            }
            if (item.getId() <= 0) {
                throw new ValidationException("Item ID must be a positive integer, got: " + item.getId());
            }
            if (!seenIds.add(item.getId())) {
                throw new ValidationException("Duplicate item ID detected: " + item.getId());
            }
            if (item.getName() == null || item.getName().trim().isEmpty()) {
                throw new ValidationException("Item name cannot be empty for ID: " + item.getId());
            }
            if (item.getWeight() <= 0) {
                throw new ValidationException("Item weight must be a positive integer for '" + item.getName() + "', got: " + item.getWeight());
            }
            if (item.getWeight() > MAX_CAPACITY_LIMIT * 10) {
                throw new ValidationException("Item weight exceeds safe integer bound for '" + item.getName() + "'.");
            }
            if (item.getValue() < 0 || item.getValue() > MAX_VALUE_LIMIT) {
                throw new ValidationException("Item value must be between 0 and " + MAX_VALUE_LIMIT + " for '" + item.getName() + "'.");
            }
        }

        // Combined DP workload limits
        if ("DP_2D".equalsIgnoreCase(algorithm)) {
            long cells = (long) (items.size() + 1) * (long) (capacity + 1);
            long estBytes = cells * 8L;
            if (cells > MAX_DP_CELLS || estBytes > MAX_ESTIMATED_DP_MEMORY_BYTES) {
                throw new ValidationException(
                    "2D DP workload (" + cells + " cells, ~" + (estBytes / 1024 / 1024)
                    + " MB) exceeds safety limit (" + MAX_DP_CELLS + " cells). Use DP_1D instead."
                );
            }
        } else if ("DP_1D".equalsIgnoreCase(algorithm)) {
            long ops = (long) items.size() * (long) (capacity + 1);
            if (ops > MAX_OPERATIONS_LIMIT) {
                throw new ValidationException(
                    "1D DP estimated operations (" + ops + ") exceed safety limit (" + MAX_OPERATIONS_LIMIT + ")."
                );
            }
        }
    }
}
