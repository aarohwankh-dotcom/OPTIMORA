package com.optimora.model;

import java.util.List;

public class OptimizationResult {
    private final String algorithm;
    private final long maximumValue;
    private final long totalWeight;
    private final long remainingCapacity;
    private final List<Integer> selectedItemIds;
    private final List<String> selectedItemNames;
    private final long operations;
    private final double executionTimeMs;
    private final long estimatedMemoryBytes;
    private final long[][] dpTable;
    private final boolean reconstructionSupported;
    private final String explanation;

    public OptimizationResult(
            String algorithm,
            long maximumValue,
            long totalWeight,
            long remainingCapacity,
            List<Integer> selectedItemIds,
            List<String> selectedItemNames,
            long operations,
            double executionTimeMs,
            long estimatedMemoryBytes,
            long[][] dpTable,
            boolean reconstructionSupported,
            String explanation) {
        this.algorithm = algorithm;
        this.maximumValue = maximumValue;
        this.totalWeight = totalWeight;
        this.remainingCapacity = remainingCapacity;
        this.selectedItemIds = selectedItemIds;
        this.selectedItemNames = selectedItemNames;
        this.operations = operations;
        this.executionTimeMs = executionTimeMs;
        this.estimatedMemoryBytes = estimatedMemoryBytes;
        this.dpTable = dpTable;
        this.reconstructionSupported = reconstructionSupported;
        this.explanation = explanation;
    }

    public String getAlgorithm() { return algorithm; }
    public long getMaximumValue() { return maximumValue; }
    public long getTotalWeight() { return totalWeight; }
    public long getRemainingCapacity() { return remainingCapacity; }
    public List<Integer> getSelectedItemIds() { return selectedItemIds; }
    public List<String> getSelectedItemNames() { return selectedItemNames; }
    public long getOperations() { return operations; }
    public double getExecutionTimeMs() { return executionTimeMs; }
    public long getEstimatedMemoryBytes() { return estimatedMemoryBytes; }
    public long[][] getDpTable() { return dpTable; }
    public boolean isReconstructionSupported() { return reconstructionSupported; }
    public String getExplanation() { return explanation; }
}
