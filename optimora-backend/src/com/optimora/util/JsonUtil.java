package com.optimora.util;

import com.optimora.exception.ValidationException;
import com.optimora.model.Item;
import com.optimora.model.OptimizationResult;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class JsonUtil {
    private JsonUtil() {}

    public static String escape(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.length() + 8);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\b': sb.append("\\b"); break;
                case '\f': sb.append("\\f"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                default:
                    if (c < 0x20) {
                        sb.append(String.format(Locale.US, "\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
            }
        }
        return sb.toString();
    }

    public static String toJson(OptimizationResult r) {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"algorithm\":\"").append(escape(r.getAlgorithm())).append("\",");
        sb.append("\"maximumValue\":").append(r.getMaximumValue()).append(",");
        sb.append("\"totalWeight\":").append(r.getTotalWeight()).append(",");
        sb.append("\"remainingCapacity\":").append(r.getRemainingCapacity()).append(",");
        sb.append("\"selectedItemIds\":").append(intListJson(r.getSelectedItemIds())).append(",");
        sb.append("\"selectedItemNames\":").append(strListJson(r.getSelectedItemNames())).append(",");
        sb.append("\"operations\":").append(r.getOperations()).append(",");
        sb.append("\"executionTimeMs\":").append(String.format(Locale.US, "%.4f", r.getExecutionTimeMs())).append(",");
        sb.append("\"estimatedMemoryBytes\":").append(r.getEstimatedMemoryBytes()).append(",");
        sb.append("\"reconstructionSupported\":").append(r.isReconstructionSupported()).append(",");
        sb.append("\"explanation\":\"").append(escape(r.getExplanation())).append("\"");
        if (r.getDpTable() != null) {
            sb.append(",\"dpTable\":").append(matrixJson(r.getDpTable()));
        }
        sb.append("}");
        return sb.toString();
    }

    public static String intListJson(List<Integer> list) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(",");
            sb.append(list.get(i));
        }
        return sb.append("]").toString();
    }

    public static String strListJson(List<String> list) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(",");
            sb.append("\"").append(escape(list.get(i))).append("\"");
        }
        return sb.append("]").toString();
    }

    public static String matrixJson(long[][] m) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < m.length; i++) {
            if (i > 0) sb.append(",");
            sb.append("[");
            for (int j = 0; j < m[i].length; j++) {
                if (j > 0) sb.append(",");
                sb.append(m[i][j]);
            }
            sb.append("]");
        }
        return sb.append("]").toString();
    }

    public static int requireInt(Map<String, Object> map, String key) {
        if (!map.containsKey(key) || map.get(key) == null) {
            throw new ValidationException("Missing required integer field: '" + key + "'.");
        }
        Object v = map.get(key);
        if (!(v instanceof Long)) {
            throw new ValidationException("Field '" + key + "' must be an integer.");
        }
        long l = (Long) v;
        if (l < Integer.MIN_VALUE || l > Integer.MAX_VALUE) {
            throw new ValidationException("Field '" + key + "' exceeds 32-bit integer range: " + l);
        }
        return (int) l;
    }

    public static long requireLong(Map<String, Object> map, String key) {
        if (!map.containsKey(key) || map.get(key) == null) {
            throw new ValidationException("Missing required numeric field: '" + key + "'.");
        }
        Object v = map.get(key);
        if (!(v instanceof Long)) {
            throw new ValidationException("Field '" + key + "' must be an integer.");
        }
        return (Long) v;
    }

    public static String requireString(Map<String, Object> map, String key) {
        if (!map.containsKey(key) || map.get(key) == null) {
            throw new ValidationException("Missing required string field: '" + key + "'.");
        }
        Object v = map.get(key);
        if (!(v instanceof String)) {
            throw new ValidationException("Field '" + key + "' must be a string.");
        }
        return (String) v;
    }

    @SuppressWarnings("unchecked")
    public static List<Item> requireItems(Map<String, Object> map) {
        if (!map.containsKey("items") || map.get("items") == null) {
            throw new ValidationException("Missing required field: 'items'.");
        }
        Object rawList = map.get("items");
        if (!(rawList instanceof List)) {
            throw new ValidationException("Field 'items' must be a JSON array.");
        }
        List<Object> arr = (List<Object>) rawList;
        List<Item> items = new ArrayList<>(arr.size());
        for (int idx = 0; idx < arr.size(); idx++) {
            Object elem = arr.get(idx);
            if (!(elem instanceof Map)) {
                throw new ValidationException("items[" + idx + "] must be a JSON object.");
            }
            Map<String, Object> obj = (Map<String, Object>) elem;
            int id = obj.containsKey("id") ? requireInt(obj, "id") : (idx + 1);
            String name = requireString(obj, "name");
            int weight = requireInt(obj, "weight");
            long value = requireLong(obj, "value");
            items.add(new Item(id, name, weight, value));
        }
        return items;
    }
}
