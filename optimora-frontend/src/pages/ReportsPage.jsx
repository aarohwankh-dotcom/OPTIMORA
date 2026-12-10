import React from 'react';
import { Download, FileText, CheckCircle2, FileDown } from 'lucide-react';
import { generateAcademicPdf } from '../utils/pdfReportGenerator';

export default function ReportsPage({ sessionRuns, benchmarkData, testSummary, items, capacity }) {
  const downloadCsv = (filename, headers, rows) => {
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportBenchmarks = () => {
    if (!benchmarkData) return;
    const all = [
      ...(benchmarkData.workloads || []),
      ...(benchmarkData.itemScaling || []),
      ...(benchmarkData.capacityScaling || []),
    ];
    downloadCsv(
      'optimora_benchmarks_java17.csv',
      ['Category', 'Algorithm', 'n', 'Capacity', 'MedianMs', 'Operations', 'EstMemBytes', 'MaxUtility', 'Correct', 'Skipped'],
      all.map((r) => [r.category, r.algorithm, r.n, r.capacity, r.medianMs, r.operations, r.estimatedMemoryBytes, r.maxUtility, r.correct, r.skipped])
    );
  };

  const handleExportTests = () => {
    if (!testSummary) return;
    downloadCsv(
      'optimora_validation_tests_java17.csv',
      ['TestCase', 'Expected', 'BruteForce', 'DP_2D', 'DP_1D', 'WeightOK', 'UniqueOK', 'Passed', 'Detail'],
      testSummary.results.map((r) => [r.name, r.expected, r.bruteForce, r.dp2d, r.dp1d, r.weightOk, r.noDuplicates, r.passed, r.detail])
    );
  };

  const handleExportPdf = () => {
    generateAcademicPdf({ benchmarkData, testSummary, sessionRuns, items, capacity });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
      <div className="bento-card" style={{ background: '#f5f1ea' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <FileText size={18} />
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Academic Reports &amp; Evidence Exports</h2>
        </div>
        <p style={{ fontSize: '12.5px', color: '#475569', marginBottom: '16px' }}>
          Export measured Java 17 benchmark results, validation test evidence, and a complete academic PDF report populated strictly from live session data.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            className="dark-pill-btn"
            onClick={handleExportPdf}
            style={{ justifyContent: 'center' }}
          >
            <FileDown size={14} /> Download Complete PDF Report (Java 17 Evidence)
          </button>

          <button
            className="soft-pill-btn"
            onClick={handleExportBenchmarks}
            disabled={!benchmarkData}
            style={{ opacity: benchmarkData ? 1 : 0.45, justifyContent: 'center' }}
          >
            <Download size={14} /> {benchmarkData ? 'Download Benchmark Results CSV' : 'Run Benchmarks in Algorithm Lab First'}
          </button>

          <button
            className="soft-pill-btn"
            onClick={handleExportTests}
            disabled={!testSummary}
            style={{ opacity: testSummary ? 1 : 0.45, justifyContent: 'center' }}
          >
            <Download size={14} /> {testSummary ? 'Download Validation Tests CSV' : 'Run Tests in Validation Tab First'}
          </button>
        </div>
      </div>

      <div className="bento-card">
        <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px' }}>Session Optimization Summary</h3>
        {sessionRuns.length === 0 ? (
          <p style={{ fontSize: '12.5px', color: '#64748b' }}>
            Run an optimization in the Studio to record session results here.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sessionRuns.map((run, idx) => (
              <div key={idx} style={{ padding: '10px 12px', borderRadius: '14px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{run.algorithm}</div>
                  <div className="mono" style={{ fontSize: '11px', color: '#64748b' }}>
                    Max Utility: {run.maximumValue} • Ops: {run.operations} • {run.executionTimeMs} ms
                  </div>
                </div>
                <CheckCircle2 size={16} color="#10b981" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
