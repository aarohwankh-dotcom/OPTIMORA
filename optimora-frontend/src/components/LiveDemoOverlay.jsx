import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  X,
  AlertCircle,
} from 'lucide-react';
import { optimoraApi } from '../api/optimoraApi';

const DEMO_ITEMS = [
  { id: 1, name: 'Item A', weight: 2, value: 20 },
  { id: 2, name: 'Item B', weight: 3, value: 30 },
  { id: 3, name: 'Item C', weight: 4, value: 50 },
];
const DEMO_CAP = 7;

const STAGES = [
  {
    title: 'Stage 1: Problem Introduction',
    desc: 'A research team must select equipment under capacity W=7 to maximize total utility, picking each item at most once (0/1 Knapsack).',
    page: 'overview',
  },
  {
    title: 'Stage 2: Load Research Lab Kit',
    desc: 'Loaded Capacity W=7 and 3 items: A (w=2, u=20), B (w=3, u=30), C (w=4, u=50).',
    page: 'config',
    action: 'load',
  },
  {
    title: 'Stage 3: Execute 2D Dynamic Programming',
    desc: 'Calling POST /api/optimize on the Java 17 backend with algorithm=DP_2D...',
    page: 'studio',
    action: 'optimize_2d',
  },
  {
    title: 'Stage 4: Inspect 2D DP Table',
    desc: 'The Java 17 backend built the (n+1) x (W+1) DP table. Bottom-right cell dp[3][7] holds the global optimum.',
    page: 'studio',
  },
  {
    title: 'Stage 5: Explain TAKE vs SKIP at dp[3][7]',
    desc: 'For Item C (w=4, u=50): TAKE = 50 + dp[2][3] (30) = 80 vs SKIP = dp[2][7] (50). Chosen: TAKE (80).',
    page: 'studio',
  },
  {
    title: 'Stage 6: Selected Equipment & Weight',
    desc: 'Backtracking reconstructs the optimal equipment subset from the 2D DP table.',
    page: 'studio',
  },
  {
    title: 'Stage 7: Compare All Three Algorithms',
    desc: 'Calling POST /api/compare to verify Brute Force, 2D DP, and 1D DP on the same dataset.',
    page: 'lab',
    action: 'compare',
  },
  {
    title: 'Stage 8: Execute Automated Validation Tests',
    desc: 'Calling POST /api/tests/run to execute all Java validation & random oracle suites.',
    page: 'validation',
    action: 'tests',
  },
  {
    title: 'Stage 9: Execute JVM Benchmark Suite',
    desc: 'Calling POST /api/benchmark (JVM-warmed Item-Scaling, Capacity-Scaling & Mixed Workloads)...',
    page: 'lab',
    action: 'benchmark',
  },
  {
    title: 'Stage 10: Graphs & Export Evidence',
    desc: 'Review the 4 Recharts graphs in Algorithm Lab or export CSV & PDF evidence from Reports.',
    page: 'reports',
  },
];

export default function LiveDemoOverlay({
  onNavigate,
  setItems,
  setCapacity,
  onResult,
  onComparisonComplete,
  setTestSummary,
  setBenchmarkData,
  onExit,
}) {
  const [stageIdx, setStageIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [apiInfo, setApiInfo] = useState('');
  const [error, setError] = useState('');

  const abortRef = useRef(null);
  const tokenRef = useRef(0);

  useEffect(() => {
    return () => {
      tokenRef.current++;
      abortRef.current?.abort();
    };
  }, []);

  const stage = STAGES[stageIdx];

  const runStageAction = async (targetIdx) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const myToken = ++tokenRef.current;

    const s = STAGES[targetIdx];
    onNavigate(s.page);
    setError('');
    setApiInfo('');

    if (!s.action) return;
    setBusy(true);
    try {
      if (s.action === 'load') {
        setItems(DEMO_ITEMS);
        setCapacity(DEMO_CAP);
        setApiInfo('Loaded Research Lab Kit (W=7, n=3).');
      } else if (s.action === 'optimize_2d') {
        const res = await optimoraApi.optimize(DEMO_ITEMS, DEMO_CAP, 'DP_2D', controller.signal);
        if (tokenRef.current !== myToken) return;
        onResult(res);
        setApiInfo(
          `Java 17 /api/optimize -> maxUtility=${res.maximumValue}, totalWeight=${res.totalWeight}/${DEMO_CAP}, selected=${JSON.stringify(res.selectedItemNames)}, time=${res.executionTimeMs}ms`
        );
      } else if (s.action === 'compare') {
        const cmp = await optimoraApi.compare(DEMO_ITEMS, DEMO_CAP, controller.signal);
        if (tokenRef.current !== myToken) return;
        onComparisonComplete?.();
        setApiInfo(
          `Java 17 /api/compare -> allAgree=${cmp.allAgree} (BF=${cmp.bruteForce?.maximumValue}, 2D=${cmp.dp2d.maximumValue}, 1D=${cmp.dp1d.maximumValue})`
        );
      } else if (s.action === 'tests') {
        const t = await optimoraApi.runTests(controller.signal);
        if (tokenRef.current !== myToken) return;
        setTestSummary(t);
        setApiInfo(`Java 17 /api/tests/run -> ${t.passed}/${t.total} tests passed in ${t.executionTimeMs}ms.`);
      } else if (s.action === 'benchmark') {
        const b = await optimoraApi.benchmark(controller.signal);
        if (tokenRef.current !== myToken) return;
        setBenchmarkData(b);
        setApiInfo(
          `Java 17 /api/benchmark -> ${b.itemScaling.length} item-scale + ${b.capacityScaling.length} cap-scale + ${b.workloads.length} workload rows.`
        );
      }
    } catch (err) {
      if (err.name !== 'AbortError' && tokenRef.current === myToken) {
        setError(`Backend Connection Error: ${err.message}`);
      }
    } finally {
      if (tokenRef.current === myToken) setBusy(false);
    }
  };

  const goTo = (nextIdx) => {
    if (paused || busy) return;
    const bounded = Math.max(0, Math.min(STAGES.length - 1, nextIdx));
    setStageIdx(bounded);
    runStageAction(bounded);
  };

  const handleReset = () => {
    tokenRef.current++;
    abortRef.current?.abort();
    setBusy(false);
    setPaused(false);
    setStageIdx(0);
    setApiInfo('');
    setError('');
    onNavigate('overview');
  };

  const handleExit = () => {
    tokenRef.current++;
    abortRef.current?.abort();
    onExit();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: '#111827',
        color: '#ffffff',
        borderRadius: '20px',
        padding: '14px 18px',
        marginBottom: '18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="mono" style={{ background: '#dcf7d5', color: '#111827', padding: '3px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 800 }}>
            LIVE DEMO • {stageIdx + 1} / {STAGES.length}
          </span>
          <strong style={{ fontSize: '14px' }}>{stage.title}</strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button onClick={() => goTo(stageIdx - 1)} disabled={stageIdx === 0 || paused || busy} style={demoBtnStyle}>
            <ChevronLeft size={14} /> Prev
          </button>
          <button onClick={() => setPaused((p) => !p)} style={demoBtnStyle}>
            {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            onClick={() => goTo(stageIdx + 1)}
            disabled={stageIdx === STAGES.length - 1 || paused || busy}
            style={{ ...demoBtnStyle, background: '#dcf7d5', color: '#111827' }}
          >
            {busy ? 'Calling API...' : 'Next'} <ChevronRight size={14} />
          </button>
          <button onClick={handleReset} style={demoBtnStyle} title="Reset Demo">
            <RotateCcw size={14} />
          </button>
          <button onClick={handleExit} style={{ ...demoBtnStyle, background: '#be123c' }} title="Exit Demo">
            <X size={14} /> Exit
          </button>
        </div>
      </div>

      <div style={{ fontSize: '12.5px', color: '#cbd5e1' }}>{stage.desc}</div>

      <div style={{ height: '5px', borderRadius: '999px', background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
        <div style={{ width: `${((stageIdx + 1) / STAGES.length) * 100}%`, height: '100%', background: '#dcf7d5', transition: 'width 0.25s ease' }} />
      </div>

      {apiInfo && (
        <div className="mono" style={{ fontSize: '11.5px', color: '#86efac' }}>
          &gt; {apiInfo}
        </div>
      )}
      {error && (
        <div style={{ fontSize: '12px', color: '#fda4af', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={14} /> {error}
        </div>
      )}
    </motion.div>
  );
}

const demoBtnStyle = {
  background: 'rgba(255,255,255,0.12)',
  color: '#ffffff',
  border: 'none',
  borderRadius: '999px',
  padding: '6px 12px',
  fontSize: '12px',
  fontWeight: 600,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  cursor: 'pointer',
};
