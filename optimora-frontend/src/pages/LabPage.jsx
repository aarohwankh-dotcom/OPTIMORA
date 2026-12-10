import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FlaskConical, Play, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { optimoraApi } from '../api/optimoraApi';

export default function LabPage({
  items,
  capacity,
  datasetVersion,
  benchmarkData,
  setBenchmarkData,
  selectHistoricalBenchmark,
  benchmarkHistory,
  onComparisonComplete,
}) {
  const [compareRes, setCompareRes] = useState(null);
  const [compareVersion, setCompareVersion] = useState(null);
  const [loadingCmp, setLoadingCmp] = useState(false);
  const [loadingBench, setLoadingBench] = useState(false);
  const [error, setError] = useState('');
  const [logScale, setLogScale] = useState(true);
  const [workloadFilter, setWorkloadFilter] = useState('ALL');

  const handleCompare = async () => {
    setLoadingCmp(true);
    setError('');
    try {
      const res = await optimoraApi.compare(items, capacity);
      setCompareRes(res);
      setCompareVersion(datasetVersion);
      onComparisonComplete?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCmp(false);
    }
  };

  const handleBenchmark = async () => {
    setLoadingBench(true);
    setError('');
    try {
      const res = await optimoraApi.benchmark();
      setBenchmarkData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingBench(false);
    }
  };

  // Transform controlled Item-Scaling data (W = 200 fixed) for Graph A
  const itemScaleChartData = benchmarkData?.itemScaling
    ? Array.from(new Set(benchmarkData.itemScaling.map((r) => r.n)))
        .sort((a, b) => a - b)
        .map((nVal) => {
          const rows = benchmarkData.itemScaling.filter((r) => r.n === nVal);
          const bf = rows.find((r) => r.algorithm === 'BRUTE_FORCE');
          const d2 = rows.find((r) => r.algorithm === 'DP_2D');
          const d1 = rows.find((r) => r.algorithm === 'DP_1D');
          const floorVal = (v) => (logScale && v !== null && v <= 0 ? 0.0001 : v);
          return {
            n: nVal,
            BruteForce: bf && !bf.skipped ? floorVal(bf.medianMs) : null,
            DP_2D: d2 ? floorVal(d2.medianMs) : null,
            DP_1D: d1 ? floorVal(d1.medianMs) : null,
          };
        })
    : [];

  // Graph B (Memory) & Graph C (Operations) using Large workload (n=20, W=500)
  const largeRows = benchmarkData?.workloads?.filter((r) => r.category === 'Large') || [];
  const memoryChartData = largeRows.map((r) => ({
    algorithm: r.algorithm,
    estimatedKB: r.skipped ? 0 : Number((r.estimatedMemoryBytes / 1024).toFixed(2)),
  }));
  const opsChartData = largeRows.map((r) => ({
    algorithm: r.algorithm,
    operations: r.skipped ? 0 : r.operations,
  }));

  // Graph D (Capacity Scaling: fixed n=20, varying W)
  const capScaleChartData = benchmarkData?.capacityScaling
    ? Array.from(new Set(benchmarkData.capacityScaling.map((r) => r.capacity)))
        .sort((a, b) => a - b)
        .map((wVal) => {
          const rows = benchmarkData.capacityScaling.filter((r) => r.capacity === wVal);
          const d2 = rows.find((r) => r.algorithm === 'DP_2D');
          const d1 = rows.find((r) => r.algorithm === 'DP_1D');
          return {
            W: wVal,
            DP_2D: d2 ? d2.medianMs : null,
            DP_1D: d1 ? d1.medianMs : null,
          };
        })
    : [];

  const filteredWorkloads = benchmarkData?.workloads
    ? benchmarkData.workloads.filter((r) => workloadFilter === 'ALL' || r.category === workloadFilter)
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Action Header */}
      <div className="bento-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FlaskConical size={18} /> Algorithm Laboratory &amp; Benchmark Analytics
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
            Controlled Item-Scaling (W=200), Capacity-Scaling (n=20), and Mixed Workload benchmarks on Java 17.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="soft-pill-btn" onClick={handleCompare} disabled={loadingCmp}>
            <Play size={13} /> {loadingCmp ? 'Comparing...' : 'Compare on Current Input'}
          </button>
          <button className="dark-pill-btn" onClick={handleBenchmark} disabled={loadingBench}>
            <Play size={13} /> {loadingBench ? 'Running JVM Benchmarks...' : 'Run Full Benchmark Suite'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bento-card" style={{ background: '#fff1f2', color: '#be123c', fontSize: '13px', fontWeight: 600 }}>
          Backend connection error: {error}
        </div>
      )}

      {/* Live Comparison on Current Input */}
      {compareRes && compareVersion === datasetVersion && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="bento-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Current Dataset Cross-Comparison (n={items.length}, W={capacity})</h3>
            <span style={{
              padding: '4px 10px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 700,
              background: compareRes.allAgree ? '#dcf7d5' : '#ffe4e6',
              color: compareRes.allAgree ? '#166534' : '#be123c',
              display: 'inline-flex', alignItems: 'center', gap: '5px',
            }}>
              {compareRes.allAgree ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              {compareRes.allAgree ? 'All Solvers Agree' : 'Mismatch Detected'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            {[
              { label: 'Brute Force', data: compareRes.bruteForce, note: compareRes.bruteForceNote, bg: '#dcdefe', theo: 'O(2^n) / O(n)' },
              { label: '2D DP Table', data: compareRes.dp2d, bg: '#d5eefc', theo: 'O(nW) / O(nW)' },
              { label: '1D Space-Opt DP', data: compareRes.dp1d, bg: '#dcf7d5', theo: 'O(nW) / O(W)' },
            ].map((c) => (
              <div key={c.label} style={{ background: c.bg, borderRadius: '16px', padding: '14px' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 700 }}>{c.label}</div>
                <div className="mono" style={{ fontSize: '11px', color: '#475569', marginBottom: '8px' }}>Theory: {c.theo}</div>
                {c.data ? (
                  <div className="mono" style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>Max Utility: <strong>{c.data.maximumValue}</strong></span>
                    <span>Time: <strong>{c.data.executionTimeMs} ms</strong></span>
                    <span>Operations: <strong>{c.data.operations}</strong></span>
                    <span>Est. Space: <strong>{c.data.estimatedMemoryBytes} B</strong></span>
                  </div>
                ) : (
                  <p style={{ fontSize: '12px', color: '#475569' }}>{c.note}</p>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Empty State before Benchmark */}
      {!benchmarkData && !loadingBench && (
        <div className="bento-card" style={{ background: '#f5f1ea', textAlign: 'center', padding: '32px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700 }}>No Benchmark Data Yet</h3>
          <p style={{ fontSize: '12.5px', color: '#64748b', marginTop: '6px' }}>
            Click <strong>Run Full Benchmark Suite</strong> above to execute JVM-warmed experiments and populate all four Recharts visualizations.
          </p>
        </div>
      )}

      {/* 4 Recharts Graphs + Environment + Tables */}
      {benchmarkData && (
        <>
          {/* Environment Panel */}
          <div className="bento-card" style={{ background: '#f5f1ea', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', alignItems: 'center' }}>
            <div style={{ fontSize: '12px', color: '#334155' }}>
              <strong>Environment:</strong> Java {benchmarkData.environment.javaVersion} ({benchmarkData.environment.os}) &bull;{' '}
              <strong>JVM Warm-up:</strong> {benchmarkData.environment.jvmWarmup ? 'Enabled (15 runs)' : 'Off'} &bull;{' '}
              <strong>Repeats:</strong> {benchmarkData.environment.repeats} (median reported)
            </div>
            <div style={{ fontSize: '11.5px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Info size={14} /> {benchmarkData.environment.memoryMethod}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            {/* GRAPH A: Execution Time Comparison (Controlled Item Scaling W=200) */}
            <div className="bento-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <div>
                  <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Graph A: Execution Time vs. Items (W = 200)</h3>
                  <p style={{ fontSize: '11.5px', color: '#64748b' }}>Controlled item-scaling; Brute Force safeguarded above n=20.</p>
                </div>
                <label style={{ fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} /> Log Y
                </label>
              </div>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <LineChart data={itemScaleChartData} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="n" label={{ value: 'Items (n)', position: 'insideBottom', offset: -4, fontSize: 11 }} tick={{ fontSize: 11 }} />
                    <YAxis scale={logScale ? 'log' : 'auto'} domain={logScale ? ['auto', 'auto'] : [0, 'auto']} tick={{ fontSize: 11 }} unit="ms" />
                    <Tooltip formatter={(v) => [`${v} ms`]} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="BruteForce" stroke="#e11d48" strokeWidth={2.2} dot={{ r: 3 }} connectNulls={false} />
                    <Line type="monotone" dataKey="DP_2D" stroke="#2563eb" strokeWidth={2.2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="DP_1D" stroke="#10b981" strokeWidth={2.2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* GRAPH D: Capacity Scaling (Fixed n=20, varying W) */}
            <div className="bento-card">
              <div style={{ marginBottom: '6px' }}>
                <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Graph D: Capacity Scaling (Fixed n = 20)</h3>
                <p style={{ fontSize: '11.5px', color: '#64748b' }}>
                  Demonstrates pseudo-polynomial O(nW) linear runtime growth as capacity W increases.
                </p>
              </div>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <LineChart data={capScaleChartData} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="W" label={{ value: 'Capacity (W)', position: 'insideBottom', offset: -4, fontSize: 11 }} tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} unit="ms" />
                    <Tooltip formatter={(v) => [`${v} ms`]} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="DP_2D" stroke="#2563eb" strokeWidth={2.2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="DP_1D" stroke="#10b981" strokeWidth={2.2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* GRAPH B: Estimated Memory Usage Comparison */}
            <div className="bento-card">
              <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Graph B: Estimated Auxiliary Memory (n = 20, W = 500)</h3>
              <p style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '8px' }}>
                Structural byte estimates: 2D DP O(nW) vs 1D DP O(W) vs Brute Force O(n) stack. (Not direct JVM heap profiling.)
              </p>
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={memoryChartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="algorithm" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} unit=" KB" />
                    <Tooltip formatter={(v) => [`${v} KB`, 'Estimated Auxiliary Memory']} />
                    <Bar dataKey="estimatedKB" fill="#6366f1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* GRAPH C: Operation Count Comparison */}
            <div className="bento-card">
              <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Graph C: Operation Count Comparison (n = 20, W = 500)</h3>
              <p style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '8px' }}>
                BF counts recursive DFS calls; DP-2D/DP-1D count inner capacity transitions (not directly equivalent per-op cost).
              </p>
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={opsChartData} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="algorithm" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="operations" fill="#10b981" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Workload Table + Filter */}
          <div className="bento-card" style={{ overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Mixed Workload Benchmarks &amp; Theory Note</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                {['ALL', 'Small', 'Medium', 'Large', 'Stress'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setWorkloadFilter(f)}
                    className={workloadFilter === f ? 'dark-pill-btn' : 'soft-pill-btn'}
                    style={{ padding: '5px 11px', fontSize: '11px' }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <p style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '10px' }}>
              Both 2D DP and 1D DP have O(nW) time complexity; 1D DP reduces auxiliary space from O(nW) to O(W), though observed timings can vary slightly due to JVM JIT/cache behavior.
            </p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                  <th style={{ padding: '6px' }}>Workload</th>
                  <th style={{ padding: '6px' }}>Algorithm</th>
                  <th style={{ padding: '6px' }}>n / W</th>
                  <th style={{ padding: '6px' }}>Median (ms)</th>
                  <th style={{ padding: '6px' }}>Ops</th>
                  <th style={{ padding: '6px' }}>Est. Memory</th>
                  <th style={{ padding: '6px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkloads.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px', fontWeight: 600 }}>{row.category}</td>
                    <td className="mono" style={{ padding: '6px' }}>{row.algorithm}</td>
                    <td className="mono" style={{ padding: '6px' }}>{row.n} / {row.capacity}</td>
                    <td className="mono" style={{ padding: '6px' }}>{row.skipped ? 'Skipped' : row.medianMs.toFixed(4)}</td>
                    <td className="mono" style={{ padding: '6px' }}>{row.skipped ? '—' : row.operations}</td>
                    <td className="mono" style={{ padding: '6px' }}>{row.skipped ? '—' : `${row.estimatedMemoryBytes} B`}</td>
                    <td style={{ padding: '6px', color: row.skipped ? '#b45309' : '#15803d', fontWeight: 600 }}>
                      {row.skipped ? row.note : 'Verified'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Benchmark History */}
          {benchmarkHistory.length > 1 && (
            <div className="bento-card">
              <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px' }}>
                Session Benchmark History ({benchmarkHistory.length} runs)
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {benchmarkHistory.map((b, i) => (
                  <button key={i} className="soft-pill-btn" onClick={() => selectHistoricalBenchmark(b)}>
                    Run #{benchmarkHistory.length - i} • {new Date(b.timestamp).toLocaleTimeString()}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
