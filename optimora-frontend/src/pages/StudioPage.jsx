import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { optimoraApi } from '../api/optimoraApi';
import {
  build1DTrace,
  build2DTrace,
  buildBruteForceTree,
  get1DArrayAtStep,
  get2DTableAtStep,
} from '../utils/algoTrace';

const ALGOS = [
  { id: 'DP_2D', label: '2D Dynamic Programming' },
  { id: 'DP_1D', label: '1D Space-Optimized DP' },
  { id: 'BRUTE_FORCE', label: 'Brute Force Enumeration' },
];

export default function StudioPage({ items, capacity, datasetVersion, onResult }) {
  const [selectedAlgo, setSelectedAlgo] = useState('DP_2D');
  const [result, setResult] = useState(null);
  const [resultDatasetVersion, setResultDatasetVersion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Build ONLY the selected algorithm's compact trace (never simultaneously!)
  const trace2D = useMemo(
    () => (selectedAlgo === 'DP_2D' ? build2DTrace(items, capacity) : null),
    [selectedAlgo, items, capacity]
  );
  const trace1D = useMemo(
    () => (selectedAlgo === 'DP_1D' ? build1DTrace(items, capacity) : null),
    [selectedAlgo, items, capacity]
  );
  const bfTree = useMemo(
    () => (selectedAlgo === 'BRUTE_FORCE' ? buildBruteForceTree(items, capacity, 4) : null),
    [selectedAlgo, items, capacity]
  );

  const maxSteps =
    selectedAlgo === 'DP_2D' && trace2D && !trace2D.tooLarge
      ? trace2D.steps.length
      : selectedAlgo === 'DP_1D' && trace1D && !trace1D.tooLarge
      ? trace1D.steps.length
      : 0;

  useEffect(() => {
    setStepIdx(Math.max(0, maxSteps - 1));
    setPlaying(false);
  }, [selectedAlgo, items, capacity, maxSteps]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!playing || maxSteps === 0) return;
    if (stepIdx >= maxSteps - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStepIdx((p) => p + 1), 180);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, maxSteps]);

  const handleSelectAlgo = (algoId) => {
    abortRef.current?.abort();
    setLoading(false);
    setError('');
    setSelectedAlgo(algoId);
    setResult(null);
    setResultDatasetVersion(null);
  };

  const handleRun = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqVersion = datasetVersion;
    const reqAlgo = selectedAlgo;

    setLoading(true);
    setError('');
    try {
      const res = await optimoraApi.optimize(items, capacity, reqAlgo, controller.signal);
      if (controller.signal.aborted) return;
      setResult(res);
      setResultDatasetVersion(reqVersion);
      onResult(res, reqVersion);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const isStale = result !== null && (resultDatasetVersion !== datasetVersion || result.algorithm !== selectedAlgo);
  const selectedIds = new Set(!isStale && result?.selectedItemIds ? result.selectedItemIds : []);

  // Trace vs Backend consistency check
  let traceMismatch = null;
  if (result && !isStale) {
    if (selectedAlgo === 'DP_2D' && trace2D && !trace2D.tooLarge && trace2D.finalValue !== result.maximumValue) {
      traceMismatch = `Trace mismatch: 2D trace computed ${trace2D.finalValue} while Java backend returned ${result.maximumValue}.`;
    } else if (selectedAlgo === 'DP_1D' && trace1D && !trace1D.tooLarge && trace1D.finalValue !== result.maximumValue) {
      traceMismatch = `Trace mismatch: 1D trace computed ${trace1D.finalValue} while Java backend returned ${result.maximumValue}.`;
    } else if (selectedAlgo === 'BRUTE_FORCE' && bfTree && !bfTree.truncated && bfTree.bestValue !== result.maximumValue) {
      traceMismatch = `Trace mismatch: Brute-force tree computed ${bfTree.bestValue} while Java backend returned ${result.maximumValue}.`;
    }
  }

  const current2DStep =
    selectedAlgo === 'DP_2D' && trace2D && !trace2D.tooLarge && trace2D.steps.length > 0
      ? trace2D.steps[Math.min(stepIdx, trace2D.steps.length - 1)]
      : null;

  const active2DTable = useMemo(() => {
    if (!current2DStep || !trace2D) return null;
    return get2DTableAtStep(items.length, capacity, trace2D.steps, stepIdx);
  }, [current2DStep, trace2D, items.length, capacity, stepIdx]);

  const current1DStep =
    selectedAlgo === 'DP_1D' && trace1D && !trace1D.tooLarge && trace1D.steps.length > 0
      ? trace1D.steps[Math.min(stepIdx, trace1D.steps.length - 1)]
      : null;

  const active1DArray = useMemo(() => {
    if (!current1DStep || !trace1D) return null;
    return get1DArrayAtStep(capacity, trace1D.steps, stepIdx);
  }, [current1DStep, trace1D, capacity, stepIdx]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Top Control Bar */}
      <div className="bento-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Optimization Studio</h2>
          <p className="mono" style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
            Capacity: {capacity} units • Items: {items.length}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', background: '#f1f5f9', padding: '5px', borderRadius: '999px' }}>
          {ALGOS.map((a) => {
            const active = selectedAlgo === a.id;
            return (
              <button
                key={a.id}
                onClick={() => handleSelectAlgo(a.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: 'none',
                  background: active ? '#111827' : 'transparent',
                  color: active ? '#ffffff' : '#475569',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {a.label}
              </button>
            );
          })}
        </div>

        <motion.button whileTap={{ scale: 0.96 }} onClick={handleRun} disabled={loading} className="dark-pill-btn">
          <Play size={14} /> {loading ? 'Computing via Java 17...' : 'Run Optimization'}
        </motion.button>
      </div>

      {error && (
        <div className="bento-card" style={{ background: '#fff1f2', borderColor: '#fecdd3', color: '#be123c', fontSize: '13px', fontWeight: 600 }}>
          {error}
        </div>
      )}

      {isStale && (
        <div className="bento-card" style={{ background: '#fffbeb', borderColor: '#fde68a', color: '#92400e', fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={15} /> Dataset or capacity changed since the last optimization run. Click <strong>Run Optimization</strong> to refresh backend results.
        </div>
      )}

      {traceMismatch && (
        <div className="bento-card" style={{ background: '#fff1f2', borderColor: '#fecdd3', color: '#be123c', fontSize: '13px', fontWeight: 700 }}>
          {traceMismatch}
        </div>
      )}

      {/* Backend Result Cards + Equipment Selection */}
      {result && !isStale && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="bento-card" style={{ background: '#dcf7d5' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#166534' }}>MAXIMUM UTILITY</div>
                <div className="mono" style={{ fontSize: '28px', fontWeight: 800, color: '#111827', marginTop: '4px' }}>
                  {result.maximumValue}
                </div>
              </div>
              <div className="bento-card" style={{ background: '#d5eefc' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#1e40af' }}>TOTAL WEIGHT</div>
                <div className="mono" style={{ fontSize: result.reconstructionSupported ? '26px' : '12.5px', fontWeight: 800, color: '#111827', marginTop: '6px' }}>
                  {result.reconstructionSupported ? `${result.totalWeight}/${capacity}` : 'Not tracked by this algorithm implementation'}
                </div>
              </div>
            </div>

            <div className="bento-card" style={{ background: '#f5f1ea' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '6px' }}>
                <Info size={15} color="#111827" />
                <span style={{ fontSize: '13px', fontWeight: 700 }}>Java 17 Backend Decision Summary</span>
              </div>
              <p style={{ fontSize: '12.5px', color: '#334155', lineHeight: 1.5 }}>{result.explanation}</p>
              <div className="mono" style={{ fontSize: '11px', color: '#64748b', marginTop: '8px' }}>
                Time: {result.executionTimeMs} ms • Ops: {result.operations} • Est. Mem: {result.estimatedMemoryBytes} B
              </div>
            </div>
          </div>

          <div className="bento-card">
            <h3 style={{ fontSize: '14.5px', fontWeight: 700, marginBottom: '10px' }}>Equipment Selection Breakdown</h3>
            {!result.reconstructionSupported && (
              <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '10px', fontSize: '12px', color: '#475569', marginBottom: '10px' }}>
                Note: Basic 1D DP computes the exact optimal utility ({result.maximumValue}) in O(W) space without storing parent pointers, so selected items are not reconstructed here.
              </div>
            )}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '11.5px' }}>
                  <th style={{ padding: '7px' }}>Equipment</th>
                  <th style={{ padding: '7px' }}>Weight</th>
                  <th style={{ padding: '7px' }}>Utility</th>
                  <th style={{ padding: '7px' }}>Selected</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const chosen = selectedIds.has(item.id);
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9', background: chosen ? 'rgba(220,247,213,0.45)' : 'transparent' }}>
                      <td style={{ padding: '8px 7px', fontWeight: 600 }}>{item.name}</td>
                      <td className="mono" style={{ padding: '8px 7px' }}>{item.weight}</td>
                      <td className="mono" style={{ padding: '8px 7px' }}>{item.value}</td>
                      <td style={{ padding: '8px 7px' }}>
                        {!result.reconstructionSupported ? (
                          <span style={{ fontSize: '11.5px', color: '#64748b' }}>Not tracked (1D)</span>
                        ) : chosen ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#15803d', fontWeight: 700, fontSize: '12px' }}>
                            <CheckCircle2 size={14} /> Yes
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#94a3b8', fontSize: '12px' }}>
                            <XCircle size={14} /> No
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Teaching Section */}
      <div className="bento-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>How the Algorithm Reached This Answer ({selectedAlgo})</h3>
            <p style={{ fontSize: '12px', color: '#64748b' }}>
              On-demand delta-reconstructed trace computed from your active equipment pool (n={items.length}, W={capacity}).
            </p>
          </div>

          {selectedAlgo !== 'BRUTE_FORCE' && maxSteps > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <button className="soft-pill-btn" onClick={() => { setPlaying(false); setStepIdx(0); }}>
                <RotateCcw size={13} /> Reset
              </button>
              <button className="soft-pill-btn" onClick={() => { setPlaying(false); setStepIdx((p) => Math.max(0, p - 1)); }}>
                <SkipBack size={13} /> Prev
              </button>
              <button className="dark-pill-btn" onClick={() => { if (stepIdx >= maxSteps - 1) setStepIdx(0); setPlaying((p) => !p); }}>
                {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Pause' : 'Play'}
              </button>
              <button className="soft-pill-btn" onClick={() => { setPlaying(false); setStepIdx((p) => Math.min(maxSteps - 1, p + 1)); }}>
                <SkipForward size={13} /> Next
              </button>
              <span className="mono" style={{ fontSize: '11.5px', color: '#64748b', marginLeft: '6px' }}>
                Step {stepIdx + 1}/{maxSteps}
              </span>
            </div>
          )}
        </div>

        {/* 2D DP Teaching View */}
        {selectedAlgo === 'DP_2D' && trace2D?.tooLarge && (
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '14px', fontSize: '12.5px', color: '#475569' }}>
            {trace2D.reason}
          </div>
        )}

        {selectedAlgo === 'DP_2D' && current2DStep && active2DTable && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', marginBottom: '14px' }}>
              <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>CURRENT STATE</div>
                <div className="mono" style={{ fontSize: '13px', fontWeight: 700, marginTop: '4px' }}>
                  dp[{current2DStep.i}][{current2DStep.w}] • {current2DStep.item.name} (w={current2DStep.item.weight}, u={current2DStep.item.value})
                </div>
              </div>
              <div style={{ background: !current2DStep.took ? '#dcdefe' : '#f8fafc', borderRadius: '14px', padding: '12px', border: !current2DStep.took ? '1.5px solid #4f46e5' : '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700 }}>SKIP OPTION</div>
                <div className="mono" style={{ fontSize: '13px', fontWeight: 700, marginTop: '4px' }}>
                  dp[{current2DStep.i - 1}][{current2DStep.w}] = {current2DStep.skipVal}
                </div>
              </div>
              <div style={{ background: current2DStep.took ? '#dcf7d5' : '#f8fafc', borderRadius: '14px', padding: '12px', border: current2DStep.took ? '1.5px solid #16a34a' : '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700 }}>TAKE OPTION</div>
                <div className="mono" style={{ fontSize: '13px', fontWeight: 700, marginTop: '4px' }}>
                  {current2DStep.canTake
                    ? `${current2DStep.item.value} + dp[${current2DStep.i - 1}][${current2DStep.w - current2DStep.item.weight}] (${current2DStep.prevSubVal}) = ${current2DStep.takeVal}`
                    : `Infeasible (w=${current2DStep.item.weight} > ${current2DStep.w})`}
                </div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'separate', borderSpacing: '4px', width: '100%' }}>
                <thead>
                  <tr>
                    <th className="mono" style={{ fontSize: '11px', color: '#64748b', textAlign: 'left', padding: '4px' }}>i \ w</th>
                    {active2DTable[0].map((_, w) => (
                      <th key={w} className="mono" style={{ fontSize: '11px', color: '#64748b', padding: '4px' }}>{w}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {active2DTable.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td className="mono" style={{ fontSize: '11px', color: '#64748b', padding: '4px', whiteSpace: 'nowrap' }}>
                        {rIdx === 0 ? '0 (∅)' : `${rIdx} (${items[rIdx - 1]?.name})`}
                      </td>
                      {row.map((val, cIdx) => {
                        const isCurr = rIdx === current2DStep.i && cIdx === current2DStep.w;
                        const isBack = stepIdx === maxSteps - 1 && trace2D.backtrackSet.has(`${rIdx}-${cIdx}`);
                        return (
                          <td
                            key={cIdx}
                            className="mono"
                            style={{
                              textAlign: 'center',
                              padding: '6px 4px',
                              borderRadius: '8px',
                              fontSize: '11.5px',
                              fontWeight: isCurr || isBack ? 800 : 500,
                              background: isCurr ? '#111827' : isBack ? '#dcf7d5' : '#f8fafc',
                              color: isCurr ? '#ffffff' : isBack ? '#166534' : '#1e293b',
                              border: isBack && !isCurr ? '1px solid #16a34a' : 'none',
                            }}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 1D DP Teaching View */}
        {selectedAlgo === 'DP_1D' && trace1D?.tooLarge && (
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '14px', fontSize: '12.5px', color: '#475569' }}>
            {trace1D.reason}
          </div>
        )}

        {selectedAlgo === 'DP_1D' && current1DStep && active1DArray && (
          <div>
            <div style={{ background: '#f5f1ea', borderRadius: '14px', padding: '12px', marginBottom: '12px', fontSize: '12.5px', color: '#334155' }}>
              <strong>Right-to-Left Invariant:</strong> Updating <span className="mono">w = {current1DStep.w}</span> using{' '}
              <span className="mono">dp[{current1DStep.fromW}]</span> while sweeping from <span className="mono">W={capacity}</span> down to{' '}
              <span className="mono">w_i={current1DStep.item.weight}</span> guarantees <span className="mono">dp[{current1DStep.fromW}]</span> still holds the previous item&apos;s state, preventing item reuse.
              <div className="mono" style={{ marginTop: '4px', fontWeight: 700 }}>
                Item: {current1DStep.item.name} | prev dp[{current1DStep.w}]={current1DStep.prevVal} vs take={current1DStep.takeVal} &rarr; {current1DStep.newVal}
              </div>
              <div className="mono" style={{ marginTop: '4px', color: '#166534', fontWeight: 700 }}>
                Global Answer is dp[W] = dp[{capacity}] = {active1DArray[capacity]} (intermediate cells like dp[w &lt; {capacity}] are subproblem capacities).
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {active1DArray.map((val, w) => {
                const isCurr = w === current1DStep.w;
                const isSrc = w === current1DStep.fromW;
                const isFinalAnswer = stepIdx === maxSteps - 1 && w === capacity;
                return (
                  <div
                    key={w}
                    className="mono"
                    style={{
                      minWidth: '50px',
                      padding: '8px 6px',
                      borderRadius: '10px',
                      textAlign: 'center',
                      background: isFinalAnswer ? '#dcf7d5' : isCurr ? '#111827' : isSrc ? '#dcdefe' : '#f8fafc',
                      color: isFinalAnswer ? '#166534' : isCurr ? '#ffffff' : '#111827',
                      border: isFinalAnswer ? '2px solid #16a34a' : isSrc ? '1.5px solid #4f46e5' : '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ fontSize: '10px', opacity: 0.75 }}>{w === capacity ? `w=${w} (W)` : `w=${w}`}</div>
                    <div style={{ fontSize: '13px', fontWeight: 700 }}>{val}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Brute Force Decision Tree View */}
        {selectedAlgo === 'BRUTE_FORCE' && bfTree && (
          <div>
            {bfTree.truncated ? (
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: '10px 12px', borderRadius: '12px', fontSize: '12px', marginBottom: '10px', fontWeight: 600 }}>
                Partial visualization: showing only the first {bfTree.shownDepth} of {bfTree.totalItems} items to prevent browser freeze. It does not show every combination; refer to the Java backend result above for the exact optimum.
              </div>
            ) : (
              <div style={{ background: '#dcf7d5', border: '1px solid #86efac', color: '#166534', padding: '10px 12px', borderRadius: '12px', fontSize: '12.5px', marginBottom: '12px', fontWeight: 600 }}>
                Best Feasible Leaf: Utility = <strong>{bfTree.bestValue}</strong> • Weight = <strong>{bfTree.bestWeight}/{capacity}</strong> • Selected = <strong>{bfTree.bestSelectedNames.length > 0 ? bfTree.bestSelectedNames.join(' + ') : 'None'}</strong>
              </div>
            )}
            <TreeBranch node={bfTree.root} />
          </div>
        )}
      </div>
    </div>
  );
}

function TreeBranch({ node }) {
  const badgeColor =
    node.status === 'pruned'
      ? { bg: '#ffe4e6', fg: '#be123c', border: '1px solid #fda4af' }
      : node.isWinningLeaf
      ? { bg: '#16a34a', fg: '#ffffff', border: '2px solid #14532d' }
      : node.isOptimalPath
      ? { bg: '#dcf7d5', fg: '#166534', border: '1.5px solid #16a34a' }
      : node.status === 'leaf'
      ? { bg: '#f1f5f9', fg: '#334155', border: '1px solid #cbd5e1' }
      : { bg: '#f8fafc', fg: '#475569', border: '1px solid #e2e8f0' };

  return (
    <div style={{ marginLeft: node.depth === 0 ? 0 : '18px', marginTop: '6px', borderLeft: node.depth > 0 ? '1.5px dashed #cbd5e1' : 'none', paddingLeft: node.depth > 0 ? '10px' : 0 }}>
      <span
        className="mono"
        style={{
          display: 'inline-block',
          padding: '4px 10px',
          borderRadius: '8px',
          fontSize: '11.5px',
          fontWeight: node.isOptimalPath ? 700 : 500,
          background: badgeColor.bg,
          color: badgeColor.fg,
          border: badgeColor.border,
        }}
      >
        {node.label}{node.isWinningLeaf ? '  ★ BEST FEASIBLE' : ''}
      </span>
      {node.children.map((ch) => (
        <TreeBranch key={ch.id} node={ch} />
      ))}
    </div>
  );
}
