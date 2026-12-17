# OPTIMORA — Intelligent Resource Optimization Engine

**Case Study #172: Knapsack Planning with Resource Limits**  
**Course:** B.Tech Computer Science and Engineering (Batch 2025–2029, Semester III) — Data Structures and Algorithms II  
**Institution:** ITM Skills University, Kharghar (School of Future Tech)  
**Student:** Aaroh Wankhade (`150096726175`)  
**Live App (Render):** https://optimora-wqtd.onrender.com/  
**Backend Health API:** https://optimora-wqtd.onrender.com/api/health

---

## 1. Problem Overview

A research team must select equipment items under a fixed weight or budget limit $W$ to maximize total utility. Each item $i$ has a positive integer weight $w_i$ and utility $v_i$, and may be selected **at most once** ($x_i \in \{0, 1\}$):

$$\max \sum_{i=1}^{n} v_i x_i \quad \text{subject to} \quad \sum_{i=1}^{n} w_i x_i \le W, \quad x_i \in \{0, 1\}$$

OPTIMORA implements and empirically compares **three exact algorithms**:
1. **Brute Force Enumeration** (`O(2^n)` time, `O(n)` recursion stack) — baseline & independent correctness oracle (capped at `n <= 25`).
2. **2D Dynamic Programming** (`O(nW)` time, `O(nW)` auxiliary space) — primary solution with full item-selection backtracking.
3. **1D Space-Optimized DP** (`O(nW)` time, `O(W)` auxiliary space) — rolling 1D array updated in descending capacity order (`w = W` down to `w_i`) to prevent item reuse.

---

## 2. Repository Structure & Deliverables

| Deliverable / Component | Path | Description |
| :--- | :--- | :--- |
| **Algorithm Design Document** | [`docs/OPTIMORA_Algorithm_Design.md`](docs/OPTIMORA_Algorithm_Design.md) | Formal I/O spec, pseudocode, 3 invariants, complexity & data-structure justification |
| **Final Report (7 Pages)** | [`docs/OPTIMORA_Case_Study_172_Report.pdf`](docs/OPTIMORA_Case_Study_172_Report.pdf) | Complete academic report with benchmark tables, labelled graphs, interpretation & limitations |
| **12-Slide Presentation** | [`docs/OPTIMORA_12Slide_Academic_Presentation.pptx`](docs/OPTIMORA_12Slide_Academic_Presentation.pptx) / [`.pdf`](docs/OPTIMORA_12Slide_Academic_Presentation.pdf) | Technical & viva presentation deck |
| **Validation Evidence** | [`docs/OPTIMORA_Validation_Evidence.md`](docs/OPTIMORA_Validation_Evidence.md) | 22/22 unit test & 15/15 live REST edge-case test results |
| **Java 17 Backend** | [`optimora-backend/src/`](optimora-backend/src) | Zero-dependency `HttpServer` (`:8080`), RFC 8259 `JsonParser`, `InputValidator`, 3 solvers, services |
| **React 18 Frontend** | [`optimora-frontend/src/`](optimora-frontend/src) | 6-page interactive studio (`:5174`) with DP trace, Recharts graphs, PDF export & Live Demo |
| **Benchmark Data & Plots** | [`benchmarks/`](benchmarks) | Raw Java 17 CSV/JSON results & labelled figures |

---

## 3. Measured Java 17 Benchmark Evidence

Measured on **Java `17.0.20.1` (`Mac OS X aarch64`)** after **15 JVM warm-up iterations**, reporting the **median of 5 repeated runs**:

| Experiment | Parameters | Brute Force | 2D DP | 1D DP (Space-Opt.) |
| :--- | :--- | :--- | :--- | :--- |
| **Item Scaling** | `n = 5, W = 200` | `0.0003 ms` | `0.0019 ms` | `0.0003 ms` |
| **Item Scaling** | `n = 20, W = 200` | `2.412 ms` (`970,607 ops`) | `0.0058 ms` (`4,020 ops`) | `0.0013 ms` (`3,587 ops`) |
| **Item Scaling** | `n = 100, W = 200` | Capped (`n > 25`) | `0.0338 ms` (`162,408 B` est.) | `0.0067 ms` (`1,608 B` est.) |
| **Capacity Scaling** | `n = 20, W = 100 -> 25,000` | N/A (exp. in `n`) | `0.0038 -> 0.8161 ms` | `0.0006 -> 0.1604 ms` |

![Item Scaling](benchmarks/figures/fig1_item_scaling.png)
![Capacity Scaling](benchmarks/figures/fig4_capacity_scaling.png)

---

## 4. Verification & Defensive Safeguards

- **Java Unit Suite (`KnapsackTestSuite`):** `22 passed, 0 failed` (includes 50 seeded random oracle cross-checks, `W=0`, `n=0`, overweight items, duplicate weights, tied values, and 64-bit `long` overflow checks).
- **Live REST Validation (`ValidationService`):** `15 / 15 passed`.
- **Safeguards (`InputValidator`):** 64-bit `long` with `Math.addExact()`, `MAX_BRUTE_FORCE_ITEMS = 25`, `MAX_DP_CELLS = 5,000,000` (`40 MB`), `MAX_OPERATIONS_LIMIT = 5,000,000`, and `512 KB` HTTP payload cap.

---

## 5. How to Run Locally

### Run Java 17 Unit Tests
```bash
cd optimora-backend
mkdir -p out
javac -d out $(find src -name "*.java")
java -cp out com.optimora.test.KnapsackTestSuite
```

### Start Backend (`http://localhost:8080`)
```bash
cd optimora-backend
java -cp out com.optimora.OptimoraApplication
```

### Start Frontend (`http://localhost:5174`)
```bash
cd optimora-frontend
npm install
npm run dev -- --port 5174
```
