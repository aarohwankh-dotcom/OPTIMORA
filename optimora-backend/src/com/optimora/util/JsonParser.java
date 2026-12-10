package com.optimora.util;

import com.optimora.exception.ValidationException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Strict RFC 8259 recursive-descent JSON parser.
 * Properly handles escaped quotes, Unicode (uXXXX), control characters,
 * nested objects/arrays, and rejects malformed JSON or trailing tokens.
 */
public final class JsonParser {
    private final String src;
    private int pos;

    private JsonParser(String src) {
        this.src = src;
        this.pos = 0;
    }

    public static Object parse(String json) {
        if (json == null || json.trim().isEmpty()) {
            throw new ValidationException("Request body cannot be empty.");
        }
        JsonParser p = new JsonParser(json);
        p.skipWs();
        Object val = p.readValue();
        p.skipWs();
        if (p.pos < p.src.length()) {
            throw new ValidationException("Malformed JSON: unexpected trailing characters at position " + p.pos);
        }
        return val;
    }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> parseObject(String json) {
        Object val = parse(json);
        if (!(val instanceof Map)) {
            throw new ValidationException("Expected a JSON object.");
        }
        return (Map<String, Object>) val;
    }

    private Object readValue() {
        skipWs();
        if (pos >= src.length()) {
            throw new ValidationException("Malformed JSON: unexpected end of input.");
        }
        char c = src.charAt(pos);
        if (c == '{') return readObject();
        if (c == '[') return readArray();
        if (c == '"') return readString();
        if (c == 't' || c == 'f') return readBoolean();
        if (c == 'n') return readNull();
        if (c == '-' || (c >= '0' && c <= '9')) return readNumber();
        throw new ValidationException("Malformed JSON: unexpected character '" + c + "' at position " + pos);
    }

    private Map<String, Object> readObject() {
        expect('{');
        Map<String, Object> map = new LinkedHashMap<>();
        skipWs();
        if (peek('}')) {
            pos++;
            return map;
        }
        while (true) {
            skipWs();
            if (!peek('"')) {
                throw new ValidationException("Malformed JSON: expected string key at position " + pos);
            }
            String key = readString();
            skipWs();
            expect(':');
            Object val = readValue();
            map.put(key, val);
            skipWs();
            if (peek('}')) {
                pos++;
                return map;
            }
            expect(',');
        }
    }

    private List<Object> readArray() {
        expect('[');
        List<Object> list = new ArrayList<>();
        skipWs();
        if (peek(']')) {
            pos++;
            return list;
        }
        while (true) {
            list.add(readValue());
            skipWs();
            if (peek(']')) {
                pos++;
                return list;
            }
            expect(',');
        }
    }

    private String readString() {
        expect('"');
        StringBuilder sb = new StringBuilder();
        while (pos < src.length()) {
            char c = src.charAt(pos++);
            if (c == '"') {
                return sb.toString();
            }
            if (c < 0x20) {
                throw new ValidationException("Malformed JSON: unescaped control character in string.");
            }
            if (c == '\\') {
                if (pos >= src.length()) {
                    throw new ValidationException("Malformed JSON: incomplete escape sequence.");
                }
                char esc = src.charAt(pos++);
                switch (esc) {
                    case '"': sb.append('"'); break;
                    case '\\': sb.append('\\'); break;
                    case '/': sb.append('/'); break;
                    case 'b': sb.append('\b'); break;
                    case 'f': sb.append('\f'); break;
                    case 'n': sb.append('\n'); break;
                    case 'r': sb.append('\r'); break;
                    case 't': sb.append('\t'); break;
                    case 'u':
                        if (pos + 4 > src.length()) {
                            throw new ValidationException("Malformed JSON: incomplete unicode escape.");
                        }
                        String hex = src.substring(pos, pos + 4);
                        try {
                            sb.append((char) Integer.parseInt(hex, 16));
                        } catch (NumberFormatException e) {
                            throw new ValidationException("Malformed JSON: invalid unicode escape \\u" + hex);
                        }
                        pos += 4;
                        break;
                    default:
                        throw new ValidationException("Malformed JSON: invalid escape \\" + esc);
                }
            } else {
                sb.append(c);
            }
        }
        throw new ValidationException("Malformed JSON: unterminated string literal.");
    }

    private Number readNumber() {
        int start = pos;
        if (peek('-')) pos++;
        if (pos >= src.length() || !Character.isDigit(src.charAt(pos))) {
            throw new ValidationException("Malformed JSON: invalid number at position " + start);
        }
        while (pos < src.length() && Character.isDigit(src.charAt(pos))) pos++;
        boolean isFloat = false;
        if (pos < src.length() && src.charAt(pos) == '.') {
            isFloat = true;
            pos++;
            if (pos >= src.length() || !Character.isDigit(src.charAt(pos))) {
                throw new ValidationException("Malformed JSON: invalid fraction in number at position " + start);
            }
            while (pos < src.length() && Character.isDigit(src.charAt(pos))) pos++;
        }
        if (pos < src.length() && (src.charAt(pos) == 'e' || src.charAt(pos) == 'E')) {
            isFloat = true;
            pos++;
            if (pos < src.length() && (src.charAt(pos) == '+' || src.charAt(pos) == '-')) pos++;
            if (pos >= src.length() || !Character.isDigit(src.charAt(pos))) {
                throw new ValidationException("Malformed JSON: invalid exponent in number at position " + start);
            }
            while (pos < src.length() && Character.isDigit(src.charAt(pos))) pos++;
        }
        String raw = src.substring(start, pos);
        try {
            if (isFloat) {
                return Double.parseDouble(raw);
            }
            return Long.parseLong(raw);
        } catch (NumberFormatException e) {
            throw new ValidationException("Malformed JSON: numeric value out of range: " + raw);
        }
    }

    private Boolean readBoolean() {
        if (src.startsWith("true", pos)) {
            pos += 4;
            return Boolean.TRUE;
        }
        if (src.startsWith("false", pos)) {
            pos += 5;
            return Boolean.FALSE;
        }
        throw new ValidationException("Malformed JSON: invalid literal at position " + pos);
    }

    private Object readNull() {
        if (src.startsWith("null", pos)) {
            pos += 4;
            return null;
        }
        throw new ValidationException("Malformed JSON: invalid literal at position " + pos);
    }

    private void skipWs() {
        while (pos < src.length()) {
            char c = src.charAt(pos);
            if (c == ' ' || c == '\t' || c == '\n' || c == '\r') {
                pos++;
            } else {
                break;
            }
        }
    }

    private boolean peek(char c) {
        return pos < src.length() && src.charAt(pos) == c;
    }

    private void expect(char c) {
        if (pos >= src.length() || src.charAt(pos) != c) {
            throw new ValidationException("Malformed JSON: expected '" + c + "' at position " + pos);
        }
        pos++;
    }
}
