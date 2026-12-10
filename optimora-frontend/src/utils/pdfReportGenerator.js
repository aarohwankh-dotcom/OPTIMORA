import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function generateAcademicPdf({ benchmarkData, testSummary, sessionRuns, items, capacity }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 46;

  const addHeading = (text) => {
    if (y > 740) {
      doc.addPage();
      y = 46;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(17, 24, 39);
    doc.text(text, 40, y);
    y += 16;
  };

  const addBody = (text) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, pageWidth - 80);
    if (y + lines.length * 12 > 770) {
      doc.addPage();
      y = 46;
    }
    doc.text(lines, 40, y);
    y += lines.length * 12 + 8;
  };

  // Title Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text('OPTIMORA — Intelligent Resource Optimization Engine', 40, y);
  y += 18;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Case Study #172: Knapsack Planning with Resource Limits • B.Tech CSE (2025–2029)', 40, y);
  y += 14;
  doc.text(`Student: Aaroh Wankhade (150096726175) • Generated: ${new Date().toISOString()}`, 40, y);
  y += 22;

  // 1. Abstract & Problem Definition
  addHeading('1. Abstract & Problem Definition');
  addBody(
    'A research team must select a subset of equipment items under a strict weight or budget capacity W to maximize total research utility, where each item may be selected at most once (0/1 Knapsack). OPTIMORA implements and benchmarks three exact approaches in Pure Java 17 (com.sun.net.httpserver.HttpServer): Brute-Force Enumeration, 2D Dynamic Programming with item reconstruction, and 1D Space-Optimized Dynamic Programming.'
  );

  // 2. I/O Spec, Assumptions & Constraints
  addHeading('2. Input/Output Specification, Assumptions & Constraints');
  addBody(
    `Inputs: non-negative integer capacity W (current session W=${capacity}, n=${items.length}), unique item IDs, non-empty names, positive integer weights (w_i > 0), and non-negative integer utilities (u_i >= 0). Outputs: maximum achievable utility, selected item IDs/names (supported by Brute Force and 2D DP), operation count, execution time (ms), and estimated auxiliary memory bytes.`
  );

  // 3. Mathematical Formulation & Correctness Invariants
  addHeading('3. Mathematical Formulation & Correctness Invariants');
  addBody(
    'Objective: Maximize sum(u_i * x_i) subject to sum(w_i * x_i) <= W, x_i in {0, 1}. '
    + '2D Recurrence: dp[i][w] = max(dp[i-1][w], dp[i-1][w - w_{i-1}] + u_{i-1}) when w_{i-1} <= w, else dp[i-1][w]. '
    + 'Invariants: (1) Feasibility bound sum(w_i) <= W; (2) 0/1 uniqueness enforced in 1D DP via descending capacity sweep (W down to w_i); (3) Optimal substructure across prefixes.'
  );

  // 4. Pseudocode Summary
  addHeading('4. Pseudocode Summary (Brute Force, 2D DP, 1D DP)');
  addBody(
    'Brute Force: DFS(i, remW) = max(DFS(i+1, remW), u_i + DFS(i+1, remW - w_i) if w_i <= remW). '
    + '2D DP: Fill (n+1)x(W+1) table row-by-row; backtrack from (n, W) where dp[i][w] != dp[i-1][w]. '
    + '1D DP: Initialize dp[0..W]=0; for each item i, for w = W downto w_i: dp[w] = max(dp[w], dp[w - w_i] + u_i).'
  );

  // 5. Complexity Comparison
  addHeading('5. Theoretical Complexity Comparison');
  autoTable(doc, {
    startY: y,
    head: [['Algorithm', 'Time Complexity', 'Auxiliary Space', 'Item Reconstruction']],
    body: [
      ['Brute Force Enumeration', 'O(2^n)', 'O(n) recursion stack', 'Yes'],
      ['2D Dynamic Programming', 'O(nW)', 'O(nW) table', 'Yes (O(n) backtrack)'],
      ['1D Space-Optimized DP', 'O(nW)', 'O(W) array', 'No (value only)'],
    ],
    styles: { fontSize: 8.5 },
    margin: { left: 40, right: 40 },
  });
  y = doc.lastAutoTable.finalY + 18;

  // 6. Actual Validation Results
  addHeading('6. Automated Validation & Cross-Check Results (Java 17)');
  if (testSummary) {
    addBody(`Executed at ${testSummary.timestamp}: ${testSummary.passed} / ${testSummary.total} tests passed.`);
    autoTable(doc, {
      startY: y,
      head: [['Test Case', 'Expected', 'BF / 2D / 1D', 'Status']],
      body: testSummary.results.map((r) => [
        r.name,
        r.expected ?? 'Reject',
        r.expected !== null ? `${r.bruteForce} / ${r.dp2d} / ${r.dp1d}` : 'ValidationException',
        r.passed ? 'PASS' : 'FAIL',
      ]),
      styles: { fontSize: 8 },
      margin: { left: 40, right: 40 },
    });
    y = doc.lastAutoTable.finalY + 18;
  } else {
    addBody('Validation suite has not been executed in this session yet. Run Validation tab before exporting for full evidence.');
  }

  // 7. Actual Benchmark Environment & Measurements
  addHeading('7. Benchmark Environment & Measured Results (Java 17)');
  if (benchmarkData) {
    const env = benchmarkData.environment;
    addBody(
      `Environment: Java ${env.javaVersion} | ${env.os} | Repeats: ${env.repeats} (median reported) | JVM Warmup: ${env.jvmWarmup} | Memory: ${env.memoryMethod}`
    );
    const allRows = [
      ...(benchmarkData.workloads || []),
      ...(benchmarkData.itemScaling || []),
      ...(benchmarkData.capacityScaling || []),
    ];
    autoTable(doc, {
      startY: y,
      head: [['Experiment', 'Algorithm', 'n', 'W', 'Median (ms)', 'Operations', 'Est. Mem (B)']],
      body: allRows.map((r) => [
        r.category,
        r.algorithm,
        r.n,
        r.capacity,
        r.skipped ? 'Skipped' : r.medianMs.toFixed(4),
        r.skipped ? '—' : r.operations,
        r.skipped ? '—' : r.estimatedMemoryBytes,
      ]),
      styles: { fontSize: 7.5 },
      margin: { left: 40, right: 40 },
    });
    y = doc.lastAutoTable.finalY + 18;
  } else {
    addBody('Benchmark suite has not been executed in this session yet. Run Algorithm Lab benchmarks to populate measured tables.');
  }

  // 8. Interpretation, Limitations & References
  addHeading('8. Interpretation, Limitations & References');
  addBody(
    'Interpretation: Brute Force grows exponentially O(2^n) and is safeguarded above n=20 in benchmarks. Both 2D DP and 1D DP share O(nW) pseudo-polynomial time complexity; 1D DP reduces auxiliary space from O(nW) to O(W). '
    + 'Limitations: Integer-only weights, single capacity constraint, pseudo-polynomial blowup for huge W, and no item reconstruction in basic 1D DP. '
    + 'References: Cormen et al. (CLRS 4th Ed.), Karumanchi (DSA Made Easy), Weiss (DSA Analysis in C++).'
  );

  doc.save('OPTIMORA_CaseStudy172_Report.pdf');
}
