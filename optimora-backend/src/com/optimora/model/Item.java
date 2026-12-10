package com.optimora.model;

public class Item {
    private final int id;
    private final String name;
    private final int weight;
    private final long value;

    public Item(int id, String name, int weight, long value) {
        this.id = id;
        this.name = name;
        this.weight = weight;
        this.value = value;
    }

    public int getId() { return id; }
    public String getName() { return name; }
    public int getWeight() { return weight; }
    public long getValue() { return value; }
}
