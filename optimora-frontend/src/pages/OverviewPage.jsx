import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Cpu,
  CheckCircle2,
  Sparkles,
  Activity,
  PlayCircle,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function OverviewPage({
  algorithms,
  sessionRuns,
  comparisonCount,
  latestResult,
  testSummary,
  benchmarkData,
  itemsCount,
  capacity,
  onNavigate,
  onStartDemo,
}) {
  const passRate = testSummary ? Math.round((testSummary.passed / testSummary.total) * 100) : null;

  // Never display a fixed 100% ring; calculate from actual latest reconstructed result
  const capPct =
    latestResult && latestResult.reconstructionSupported && latestResult.totalWeight >= 0 && capacity > 0
      ? Math.min(100, Math.round((latestResult.totalWeight / capacity) * 100))
      : null;

  const pastelTints = ['#dcdefe', '#d5eefc', '#dcf7d5'];

  // Small runtime comparison chart from latest benchmark ItemScale (n=20, W=200)
  const miniBenchData = benchmarkData?.itemScaling
    ? benchmarkData.itemScaling
        .filter((r) => r.n === 20 && !r.skipped)
        .map((r) => ({
          algo: r.algorithm.replace('BRUTE_FORCE', 'Brute Force').replace('DP_2D', '2D DP').replace('DP_1D', '1D DP'),
          ms: Number(r.medianMs.toFixed(4)),
        }))
    : [];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1.65fr', gap: '20px', alignItems: 'start' }}>
      {/* Left Column: Algorithms + Live Demo CTA */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="bento-card" style={{ background: '#111827', color: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div>
              <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#dcf7d5', letterSpacing: '0.05em' }}>
                RECOMMENDED FOR VIVA
              </span>
              <h2 style={{ fontSize: '16px', fontWeight: 800, marginTop: '4px' }}>
                OPTIMORA — Live Demonstration
              </h2>
              <p style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>
                10-stage guided walkthrough executing real Java 17 API calls on Research Lab Kit (W=7).
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={onStartDemo}
              style={{
                background: '#dcf7d5',
                color: '#111827',
                border: 'none',
                borderRadius: '999px',
                padding: '10px 16px',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <PlayCircle size={16} /> Start Live Demo
            </motion.button>
          </div>
        </div>

        <div className="bento-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Optimization Engines</h2>
              <p style={{ fontSize: '12px', color: '#64748b' }}>Case Study #172 • 3 verified solvers</p>
            </div>
            <button className="soft-pill-btn" onClick={() => onNavigate('studio')}>
              Open Studio <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {(algorithms.length > 0
              ? algorithms
              : [
                  { id: 'BRUTE_FORCE', name: 'Brute Force Enumeration', time: 'O(2^n)', space: 'O(n) stack', role: 'Baseline & Independent Oracle' },
                  { id: 'DP_2D', name: '2D Dynamic Programming', time: 'O(nW)', space: 'O(nW) table', role: 'Primary Solution + Backtracking' },
                  { id: 'DP_1D', name: '1D Space-Optimized DP', time: 'O(nW)', space: 'O(W) array', role: 'Memory-Optimized Reverse Sweep' },
                ]
            ).map((alg, idx) => (
              <motion.div
                key={alg.id}
                whileHover={{ y: -2 }}
                onClick={() => onNavigate('studio')}
                style={{
                  background: pastelTints[idx % 3],
                  borderRadius: '18px',
                  padding: '15px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#111827' }}>{alg.name}</span>
                  <span className="mono" style={{ fontSize: '11px', fontWeight: 700, background: '#111827', color: '#fff', padding: '3px 9px', borderRadius: '999px' }}>
                    {alg.time}
                  </span>
                </div>
                <p style={{ fontSize: '12px', color: '#334155', marginBottom: '6px' }}>{alg.role}</p>
                <div className="mono" style={{ fontSize: '11px', color: '#475569' }}>
                  Auxiliary Space: <strong>{alg.space}</strong>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Session Metrics + Rings + Mini Runtime Chart + Recent Runs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          <div className="bento-card" style={{ background: '#f5f1ea', padding: '15px' }}>
            <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 700 }}>SESSION RUNS</div>
            <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {sessionRuns.length} <Activity size={16} color="#6366f1" />
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>Pool: {itemsCount} items • W={capacity}</div>
          </div>

          <div className="bento-card" style={{ padding: '15px' }}>
            <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 700 }}>COMPARISONS</div>
            <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '5px' }}>{comparisonCount}</div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>Session multi-solver runs</div>
          </div>

          <div className="bento-card" style={{ padding: '15px' }}>
            <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 700 }}>LATEST OPTIMUM</div>
            <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {latestResult ? latestResult.maximumValue : '—'} <Sparkles size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
              {latestResult ? `${latestResult.algorithm}` : 'No run yet'}
            </div>
          </div>

          <div className="bento-card" style={{ background: '#d5eefc', padding: '15px' }}>
            <div style={{ fontSize: '10.5px', color: '#1e40af', fontWeight: 700 }}>BEST SPACE ALGO</div>
            <div style={{ fontSize: '17px', fontWeight: 800, marginTop: '7px', color: '#111827' }}>DP_1D O(W)</div>
            <div style={{ fontSize: '11px', color: '#334155', marginTop: '4px' }}>
              {benchmarkData ? `Bench: ${new Date(benchmarkData.timestamp).toLocaleTimeString()}` : 'Run Lab to benchmark'}
            </div>
          </div>
        </div>

        {/* Rings + Mini Runtime Chart */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.25fr', gap: '14px' }}>
          <div className="bento-card" style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '18px 12px' }}>
            <ProgressRing
              pct={capPct ?? 0}
              display={capPct !== null ? `${capPct}%` : 'N/A'}
              label="Latest Capacity Used"
              color="#6366f1"
            />
            <ProgressRing
              pct={passRate ?? 0}
              display={passRate !== null ? `${passRate}%` : '—'}
              label="Validation Pass Rate"
              color="#10b981"
            />
          </div>

          <div className="bento-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h3 style={{ fontSize: '13.5px', fontWeight: 700 }}>Latest Benchmark (n=20, W=200)</h3>
              <Clock size={14} color="#64748b" />
            </div>
            {miniBenchData.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#64748b', paddingTop: '12px' }}>
                No benchmark executed in this session yet.{' '}
                <button
                  onClick={() => onNavigate('lab')}
                  style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Run in Algorithm Lab
                </button>
              </div>
            ) : (
              <div style={{ width: '100%', height: 120 }}>
                <ResponsiveContainer>
                  <BarChart data={miniBenchData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="algo" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v) => [`${v} ms`, 'Median Time']} />
                    <Bar dataKey="ms" fill="#111827" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Recent Session Runs */}
        <div className="bento-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700 }}>Session Optimization History (Current Session Only)</h3>
            <Cpu size={15} color="#64748b" />
          </div>
          {sessionRuns.length === 0 ? (
            <p style={{ fontSize: '12px', color: '#64748b' }}>
              No optimization runs yet in this session. Open <strong>Studio</strong> or click <strong>Start Live Demo</strong>.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {sessionRuns.slice(0, 4).map((run, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: '12px',
                    background: '#f8fafc',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{run.algorithm}</span>
                  <span className="mono" style={{ color: '#0f172a' }}>
                    utility={run.maximumValue} • {run.executionTimeMs}ms • {run.operations} ops
                  </span>
                  <CheckCircle2 size={14} color="#10b981" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressRing({ pct, display, label, color }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
      <div style={{ position: 'relative', width: 84, height: 84 }}>
        <svg width="84" height="84" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="42" cy="42" r={r} stroke="#e2e8f0" strokeWidth="7" fill="none" />
          <motion.circle
            cx="42"
            cy="42"
            r={r}
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        </svg>
        <div
          className="mono"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '13px',
            fontWeight: 800,
          }}
        >
          {display}
        </div>
      </div>
      <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', textAlign: 'center' }}>{label}</span>
    </div>
  );
}
