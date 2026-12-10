# OPTIMORA — Algorithm Design Document
## Case Study No. 172: Knapsack Planning with Resource Limits

**Student:** Aaroh Wankhade  
**Roll No / Student ID:** `150096726175`  
**Programme & Batch:** B.Tech Computer Science Engineering (Batch 2025–2029, Semester III)  
**Institution:** ITM Skills University, Kharghar (School of Future Tech)  
**Course:** Data Structures & Algorithms — II (CS / IT)  
**Implementation:** Pure Java 17 (`com.sun.net.httpserver.HttpServer`) + React 18 / Vite  

---

## 1. Problem Definition
A research laboratory must select a subset of $n$ candidate scientific equipment items under a strict resource limit (weight or budget) $W \ge 0$ to maximize total research utility. Each item $i \in \{1, \dots, n\}$ has a positive integer weight $w_i > 0$ and a non-negative integer utility $u_i \ge 0$, and may be selected **at most once** ($x_i \in \{0, 1\}$):

$$\max_{x \in \{0,1\}^n} \sum_{i=1}^{n} u_i x_i \quad \text{subject to} \quad \sum_{i=1}^{n} w_i x_i \le W$$

---

## 2. Input / Output Specification, Assumptions & Constraints
- **Inputs:**
  - `capacity` ($W$): integer $0 \le W \le 500{,}000$.
  - `items`: array of up to $2{,}000$ equipment objects, each with unique positive `id`, non-empty `name`, positive integer `weight` ($w_i > 0$), and non-negative 64-bit integer `value` ($0 \le u_i \le 10^{12}$).
- **Outputs (`OptimizationResult`):**
  - `algorithm`: `BRUTE_FORCE`, `DP_2D`, or `DP_1D`.
  - `maximumValue`: 64-bit `long` optimal utility.
  - `totalWeight`, `remainingCapacity`, `selectedItemIds`, `selectedItemNames`: populated for `BRUTE_FORCE` and `DP_2D`; omitted (`reconstructionSupported: false`) for basic `DP_1D`.
  - `operations`, `executionTimeMs`, `estimatedMemoryBytes`.
- **Combined Safeguards (`InputValidator.java`):**
  - `MAX_DP_CELLS = 5,000,000` and `MAX_ESTIMATED_DP_MEMORY_BYTES = 40 MB` for `DP_2D`.
  - `MAX_OPERATIONS_LIMIT = 5,000,000` for `DP_1D`.
  - `MAX_BRUTE_FORCE_ITEMS = 25` for `BRUTE_FORCE`.
  - `MAX_REQUEST_BODY_BYTES = 512 KB` in `ApiRouter.java`.

---

## 3. Correctness Invariants & Validation Rules
1. **Feasibility Bound:** Every candidate and final subset satisfies $\sum w_i \le W$.
2. **0/1 Uniqueness (Anti-Reuse):** In `DP_1D`, iterating capacity `w` in **descending order** ($W$ down to $w_i$) guarantees `dp[w - w_i]` reflects item $i-1$ rather than reusing item $i$.
3. **Prefix Optimal Substructure:** After processing $i$ items, `dp[i][w]` (and `dp[w]`) equals the exact maximum utility for items $\{0 \dots i-1\}$ within capacity $w$.
4. **64-bit Overflow Protection:** All utility sums and DP tables use 64-bit `long` with `Math.addExact` to prevent silent 32-bit wrap-around.

---

## 4. Pseudocode

### 4.1 Brute Force Enumeration
```text
FUNCTION KnapsackBruteForce(items, W, idx, currW, currU):
    IF idx == length(items):
        IF currU > bestU: bestU <- currU; bestSubset <- copy(current)
        RETURN
    KnapsackBruteForce(items, W, idx + 1, currW, currU) // Skip
    IF currW + items[idx].weight <= W:
        append idx to current
        KnapsackBruteForce(items, W, idx + 1, currW + w, currU + u) // Take
        pop from current
```

### 4.2 2D Dynamic Programming + Item Reconstruction
```text
FUNCTION Knapsack2D(items, W):
    dp <- 64-bit long array (n + 1) x (W + 1) initialized to 0
    FOR i FROM 1 TO n:
        FOR w FROM 0 TO W:
            skip <- dp[i - 1][w]
            IF w_i <= w:
                dp[i][w] <- MAX(skip, dp[i - 1][w - w_i] + u_i)
            ELSE:
                dp[i][w] <- skip
    // Backtrack from (n, W)
    remW <- W
    FOR i FROM n DOWNTO 1:
        IF dp[i][remW] != dp[i - 1][remW]:
            add items[i - 1] to selected; remW <- remW - w_i
    RETURN (dp[n][W], reverse(selected))
```

### 4.3 1D Space-Optimized DP
```text
FUNCTION Knapsack1D(items, W):
    dp <- 64-bit long array of size (W + 1) initialized to 0
    FOR i FROM 0 TO n - 1:
        IF w_i > W: CONTINUE
        FOR w FROM W DOWNTO w_i:   // Descending sweep prevents item reuse
            dp[w] <- MAX(dp[w], dp[w - w_i] + u_i)
    RETURN dp[W]
```

---

## 5. Complexity Analysis & Data-Structure Justification
| Algorithm | Time Complexity | Auxiliary Space | Item Reconstruction | Role in OPTIMORA |
| :--- | :--- | :--- | :--- | :--- |
| **Brute Force (`KnapsackBruteForce`)** | $O(2^n)$ | $O(n)$ stack | Yes | Baseline & independent oracle ($n \le 25$) |
| **2D DP (`Knapsack2D`)** | $\Theta(nW)$ | $\Theta(nW)$ table | Yes ($O(n)$ backtrack) | Primary solver when item list is needed |
| **1D DP (`Knapsack1D`)** | $O(nW)$ | $\Theta(W)$ array | No (value only) | Memory-optimized solver ($n$-fold RAM reduction) |

**Justification:** Contiguous `long[]` / `long[][]` arrays provide $O(1)$ random access over dense integer capacity states $0 \dots W$ and strong CPU cache locality.
