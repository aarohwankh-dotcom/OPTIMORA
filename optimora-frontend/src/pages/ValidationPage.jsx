import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Play, CheckCircle2, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { optimoraApi } from '../api/optimoraApi';

export default function ValidationPage({ testSummary, setTestSummary }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedIdx, setExpandedIdx] = useState(null);

  const handleRun = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await optimoraApi.runTests();
      setTestSummary(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="bento-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} /> Automated Testing &amp; Cross-Validation
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
            Executes 14 Java validation suites via <span className="mono">/api/tests/run</span> (including 25 seeded random oracle cross-checks).
          </p>
        </div>

        <button className="dark-pill-btn" onClick={handleRun} disabled={loading}>
          <Play size={13} /> {loading ? 'Running Tests...' : 'Run Validation Suite'}
        </button>
      </div>

      {error && (
        <div className="bento-card" style={{ background: '#fff1f2', color: '#be123c', fontSize: '13px', fontWeight: 600 }}>
          Backend error: {error}
        </div>
      )}

      {testSummary && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="bento-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>
                Test Results: {testSummary.passed} / {testSummary.total} Passed ({testSummary.total - testSummary.passed} Failed)
              </h3>
              <p className="mono" style={{ fontSize: '11px', color: '#64748b' }}>
                Executed at: {new Date(testSummary.timestamp).toLocaleString()} • Duration: {testSummary.executionTimeMs} ms
              </p>
            </div>
            <span style={{
              padding: '4px 12px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 700,
              background: testSummary.passed === testSummary.total ? '#dcf7d5' : '#ffe4e6',
              color: testSummary.passed === testSummary.total ? '#166534' : '#be123c',
            }}>
              {testSummary.passed === testSummary.total ? '100% PASS RATE' : 'FAILURES DETECTED'}
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '11.5px' }}>
                <th style={{ padding: '8px' }}>Test Case</th>
                <th style={{ padding: '8px' }}>Expected</th>
                <th style={{ padding: '8px' }}>BF / 2D / 1D</th>
                <th style={{ padding: '8px' }}>Invariants</th>
                <th style={{ padding: '8px', textAlign: 'right' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {testSummary.results.map((r, i) => {
                const isOpen = expandedIdx === i;
                return (
                  <React.Fragment key={i}>
                    <tr
                      onClick={() => setExpandedIdx(isOpen ? null : i)}
                      style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: isOpen ? '#f8fafc' : 'transparent' }}
                    >
                      <td style={{ padding: '9px 8px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        {r.name}
                      </td>
                      <td className="mono" style={{ padding: '9px 8px' }}>{r.expected ?? 'Reject'}</td>
                      <td className="mono" style={{ padding: '9px 8px' }}>
                        {r.expected !== null ? `${r.bruteForce} / ${r.dp2d} / ${r.dp1d}` : 'ValidationException'}
                      </td>
                      <td className="mono" style={{ padding: '9px 8px', fontSize: '11px', color: '#475569' }}>
                        {r.weightOk ? 'W<=Cap' : 'W-ERR'} • {r.noDuplicates ? '0/1 Unique' : 'DUP-ERR'}
                      </td>
                      <td style={{ padding: '9px 8px', textAlign: 'right' }}>
                        {r.passed ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#15803d', fontWeight: 700 }}>
                            <CheckCircle2 size={14} /> PASS
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#be123c', fontWeight: 700 }}>
                            <XCircle size={14} /> FAIL
                          </span>
                        )}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <td colSpan={5} style={{ padding: '10px 16px', fontSize: '12px', color: '#334155' }}>
                          <div><strong>Purpose:</strong> {r.description}</div>
                          <div className="mono" style={{ marginTop: '4px', color: '#475569' }}><strong>Observed:</strong> {r.detail}</div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      )}
    </div>
  );
}
