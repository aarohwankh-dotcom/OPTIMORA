import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  Sliders,
  Sparkles,
  FlaskConical,
  ShieldCheck,
  FileBarChart,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { optimoraApi, SAMPLE_DATASETS } from './api/optimoraApi';
import OverviewPage from './pages/OverviewPage';
import ConfigPage from './pages/ConfigPage';
import StudioPage from './pages/StudioPage';
import LabPage from './pages/LabPage';
import ValidationPage from './pages/ValidationPage';
import ReportsPage from './pages/ReportsPage';
import LiveDemoOverlay from './components/LiveDemoOverlay';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'config', label: 'Configuration', icon: Sliders },
  { id: 'studio', label: 'Studio', icon: Sparkles },
  { id: 'lab', label: 'Algorithm Lab', icon: FlaskConical },
  { id: 'validation', label: 'Validation', icon: ShieldCheck },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
];

export default function App() {
  const [page, setPage] = useState('overview');
  const [backendStatus, setBackendStatus] = useState('Checking...');
  const [algorithms, setAlgorithms] = useState([]);

  const [items, setItemsState] = useState(SAMPLE_DATASETS[0].items);
  const [capacity, setCapacityState] = useState(SAMPLE_DATASETS[0].capacity);
  const [datasetVersion, setDatasetVersion] = useState(1);
  const [sessionRuns, setSessionRuns] = useState([]);
  const [comparisonCount, setComparisonCount] = useState(0);
  const [benchmarkData, setBenchmarkDataState] = useState(null);
  const [benchmarkHistory, setBenchmarkHistory] = useState([]);
  const [testSummary, setTestSummary] = useState(null);

  const setItems = (next) => {
    setItemsState(next);
    setDatasetVersion((v) => v + 1);
  };

  const setCapacity = (next) => {
    setCapacityState(next);
    setDatasetVersion((v) => v + 1);
  };

  const [demoMode, setDemoMode] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  useEffect(() => {
    optimoraApi
      .health()
      .then((d) => setBackendStatus(`${d.engine} (${d.status})`))
      .catch(() => setBackendStatus('Offline'));
    optimoraApi
      .algorithms()
      .then(setAlgorithms)
      .catch(() => {});
  }, []);

  const handleRecordRun = (res) => {
    setSessionRuns((prev) => [res, ...prev]);
  };

  const handleAddBenchmarkData = (data) => {
    setBenchmarkDataState(data);
    setBenchmarkHistory((prev) => [data, ...prev]);
  };

  const handleSelectBenchmarkData = (data) => {
    setBenchmarkDataState(data);
  };

  return (
    <div
      className="app-shell"
      style={{
        maxWidth: presentationMode ? '1520px' : '1380px',
        fontSize: presentationMode ? '1.06em' : '1em',
      }}
    >
      {/* Top Bar */}
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: 38, height: 38, borderRadius: '12px', background: '#111827',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: '16px',
          }}>
            O
          </div>
          <div>
            <div style={{ fontSize: '17px', fontWeight: 800, letterSpacing: '-0.02em' }}>OPTIMORA</div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>Case Study #172 • Knapsack Optimization Engine</div>
          </div>
        </div>

        {/* Center Pill Navigation */}
        <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', background: '#f1f5f9', padding: '5px', borderRadius: '999px' }}>
          {NAV.map((n) => {
            const active = page === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setPage(n.id)}
                style={{
                  position: 'relative',
                  padding: '8px 15px',
                  border: 'none',
                  background: 'transparent',
                  color: active ? '#ffffff' : '#64748b',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  zIndex: 1,
                }}
              >
                {active && (
                  <motion.div
                    layoutId="navPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '999px',
                      background: '#111827',
                      zIndex: -1,
                    }}
                  />
                )}
                {n.label}
              </button>
            );
          })}
        </nav>

        {/* Status + Presentation Toggle + Student Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className={presentationMode ? 'dark-pill-btn' : 'soft-pill-btn'}
            onClick={() => setPresentationMode((p) => !p)}
            title="Toggle Presentation Mode"
          >
            {presentationMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            {presentationMode ? 'Exit Presentation' : 'Present'}
          </button>

          {!presentationMode && (
            <>
              <span className="mono" style={{
                fontSize: '11px',
                padding: '5px 10px',
                borderRadius: '999px',
                background: backendStatus.includes('UP') ? '#dcf7d5' : '#ffe4e6',
                color: backendStatus.includes('UP') ? '#166534' : '#be123c',
                fontWeight: 700,
              }}>
                {backendStatus}
              </span>
              <div style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: '#ffffff',
                border: '1px solid rgba(15,23,42,0.08)',
                fontSize: '12px',
                fontWeight: 600,
              }}>
                Aaroh Wankhade
              </div>
            </>
          )}
        </div>
      </header>

      {/* Guided Live Demonstration Bar */}
      {demoMode && (
        <LiveDemoOverlay
          onNavigate={setPage}
          setItems={setItems}
          setCapacity={setCapacity}
          onResult={handleRecordRun}
          onComparisonComplete={() => setComparisonCount((c) => c + 1)}
          setTestSummary={setTestSummary}
          setBenchmarkData={handleAddBenchmarkData}
          onExit={() => setDemoMode(false)}
        />
      )}

      {/* Main Layout: Left Icon Rail (hidden in Presentation Mode) + Page Content */}
      <div className={`shell-grid${presentationMode ? ' presentation' : ''}`}>
        {!presentationMode && (
          <aside className="left-rail" style={{
            background: '#ffffff',
            border: '1px solid rgba(15,23,42,0.07)',
            borderRadius: '24px',
            padding: '10px 8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
          }}>
            {NAV.map((n) => {
              const Icon = n.icon;
              const active = page === n.id;
              return (
                <button
                  key={n.id}
                  onClick={() => setPage(n.id)}
                  title={n.label}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '14px',
                    border: 'none',
                    background: active ? '#111827' : 'transparent',
                    color: active ? '#ffffff' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={18} />
                </button>
              );
            })}
          </aside>
        )}

        <AnimatePresence mode="wait">
          <motion.main
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {page === 'overview' && (
              <OverviewPage
                algorithms={algorithms}
                sessionRuns={sessionRuns}
                comparisonCount={comparisonCount}
                latestResult={sessionRuns[0]}
                testSummary={testSummary}
                benchmarkData={benchmarkData}
                itemsCount={items.length}
                capacity={capacity}
                onNavigate={setPage}
                onStartDemo={() => setDemoMode(true)}
              />
            )}
            {page === 'config' && (
              <ConfigPage
                items={items}
                setItems={setItems}
                capacity={capacity}
                setCapacity={setCapacity}
              />
            )}
            {page === 'studio' && (
              <StudioPage
                items={items}
                capacity={capacity}
                datasetVersion={datasetVersion}
                onResult={handleRecordRun}
              />
            )}
            {page === 'lab' && (
              <LabPage
                items={items}
                capacity={capacity}
                datasetVersion={datasetVersion}
                benchmarkData={benchmarkData}
                setBenchmarkData={handleAddBenchmarkData}
                selectHistoricalBenchmark={handleSelectBenchmarkData}
                benchmarkHistory={benchmarkHistory}
                onComparisonComplete={() => setComparisonCount((c) => c + 1)}
              />
            )}
            {page === 'validation' && (
              <ValidationPage
                testSummary={testSummary}
                setTestSummary={setTestSummary}
              />
            )}
            {page === 'reports' && (
              <ReportsPage
                sessionRuns={sessionRuns}
                benchmarkData={benchmarkData}
                testSummary={testSummary}
                items={items}
                capacity={capacity}
              />
            )}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}
