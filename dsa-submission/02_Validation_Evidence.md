# OPTIMORA — Source Code & Validation Evidence
## Case Study No. 172: Knapsack Planning with Resource Limits

**Student:** Aaroh Wankhade (`150096726175`) • **Batch:** B.Tech CSE 2025–2029 (Sem III)  
**Institution:** ITM Skills University, Kharghar (School of Future Tech)  

---

## 1. Standalone Java CLI Test Suite (`KnapsackTestSuite.java`)
Executed via `java -cp out com.optimora.test.KnapsackTestSuite` — **22 / 22 Passed (0 Failed)**:

1. `A. Baseline: A(2,20), B(3,30), C(4,50), W=7 -> 80` (**PASS**) — Selected `B + C`, Weight `7/7`
2. `B. Empty item list: n=0, W=7 -> 0` (**PASS**)
3. `C. Zero capacity: A(2,20), B(3,30), W=0 -> 0` (**PASS**)
4. `D. All items overweight: A(8,20), B(10,30), W=7 -> 0` (**PASS**)
5. `E. One item fits exactly: A(7,50), W=7 -> 50` (**PASS**)
6. `F. One item exceeds capacity: A(8,50), W=7 -> 0` (**PASS**)
7. `G. Only one item: A(2,20), W=7 -> 20` (**PASS**)
8. `H. Two items fill capacity: A(3,30), B(4,50), W=7 -> 80` (**PASS**)
9. `I. Combination beats single: A(4,50), B(3,30), C(2,30), W=5 -> 60` (**PASS**)
10. `I2. Tied single vs combination: A(4,50), B(3,30), C(2,20), W=5 -> 50` (**PASS**)
11. `J. Duplicate weights: A(4,20), B(4,35), C(4,15), W=8 -> 55` (**PASS**)
12. `K. Multiple optima: A(2,20), B(2,20), C(4,40), W=4 -> 40` (**PASS**)
13. `L. Capacity > sum of weights: W=20 -> 100` (**PASS**)
14. `M. Reordered items: C(4,50), A(2,20), B(3,30), W=7 -> 80` (**PASS**)
15. `N. Zero utility: A(2,0), B(3,30), W=3 -> 30` (**PASS**)
16. `O. 64-bit Long Overflow Guard (> Integer.MAX_VALUE)` (**PASS**) — `1.5B + 1.5B = 3,000,000,000`
17. `1D Anti-Reuse (w=3, u=10, W=9 -> 10)` (**PASS**)
18. `50 Random Oracle Cross-Checks (seed=42)` (**PASS**)
19. `Reject Unsafe 2D DP Workload (10M cells)` (**PASS**)
20. `Reject Negative Capacity` (**PASS**)
21. `JSON Parser Escaped Quotes & Unicode` (**PASS**)
22. `JSON Parser Rejects Malformed JSON` (**PASS**)

---

## 2. Live Validation REST API (`POST /api/tests/run`)
Executed live against `http://localhost:8080/api/tests/run` — **15 / 15 Passed** in `7.6446 ms` (raw evidence saved in [java_validation_results.json](../benchmarks/java_validation_results.json)).

---

## 3. Assumptions & Known Limitations
- **Positive Integer Weights:** `InputValidator.java` requires $w_i > 0$ and $W \ge 0$; fractional weights require prior scaling.
- **Pseudo-Polynomial Bound:** $O(nW)$ grows linearly with $W$; `InputValidator` caps 2D DP at `5,000,000` cells (`~40 MB`) and 1D DP at `5,000,000` operations.
- **1D Reconstruction:** Basic `DP_1D` returns `maximumValue` in $O(W)$ space without parent pointers (`reconstructionSupported: false`).
- **Estimated Memory:** Benchmark memory values are structural byte estimates, not direct JVM heap measurements.
