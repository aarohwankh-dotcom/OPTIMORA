import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Upload, Database, Download, Pencil, Check, X, AlertCircle } from 'lucide-react';
import { SAMPLE_DATASETS } from '../api/optimoraApi';

const MAX_CSV_BYTES = 1_000_000;
const MAX_VALUE = 1_000_000_000_000;

/** RFC 4180 CSV line parser supporting quoted fields and escaped quotes. */
function parseCsvLine(line) {
  const fields = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (inQuotes) throw new Error('Unterminated quoted string in CSV.');
  fields.push(cur.trim());
  return fields;
}

function parseStrictInt(raw, label, min, max) {
  const trimmed = String(raw).trim();
  if (!/^-?\d+$/.test(trimmed)) {
    throw new Error(`${label} must be an integer (got "${raw}").`);
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < min || num > max) {
    throw new Error(`${label} must be between ${min} and ${max.toLocaleString()}.`);
  }
  return num;
}

export default function ConfigPage({ items, setItems, capacity, setCapacity }) {
  const [name, setName] = useState('');
  const [weight, setWeight] = useState('3');
  const [value, setValue] = useState('25');
  const [validationMsg, setValidationMsg] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editValue, setEditValue] = useState('');

  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingCsvItems, setPendingCsvItems] = useState(null);

  const totalInventoryWeight = items.reduce((acc, it) => acc + it.weight, 0);
  const totalPotentialUtility = items.reduce((acc, it) => acc + it.value, 0);

  const weightCounts = items.reduce((acc, it) => {
    acc[it.weight] = (acc[it.weight] || 0) + 1;
    return acc;
  }, {});
  const hasDuplicateWeights = Object.values(weightCounts).some((c) => c > 1);

  const handleAdd = (e) => {
    e.preventDefault();
    try {
      const w = parseStrictInt(weight, 'Weight', 1, 500_000);
      const v = parseStrictInt(value, 'Utility', 0, MAX_VALUE);
      const nextId = items.length > 0 ? Math.max(...items.map((x) => x.id)) + 1 : 1;
      if (items.some((x) => x.id === nextId)) {
        throw new Error(`Duplicate ID #${nextId} blocked.`);
      }
      setValidationMsg('');
      setItems([...items, { id: nextId, name: name.trim() || `Equipment ${nextId}`, weight: w, value: v }]);
      setName('');
    } catch (err) {
      setValidationMsg(err.message);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditWeight(String(item.weight));
    setEditValue(String(item.value));
  };

  const saveEdit = (id) => {
    try {
      if (!editName.trim()) throw new Error('Equipment name cannot be empty.');
      const w = parseStrictInt(editWeight, 'Weight', 1, 500_000);
      const v = parseStrictInt(editValue, 'Utility', 0, MAX_VALUE);
      setValidationMsg('');
      setItems(items.map((it) => (it.id === id ? { ...it, name: editName.trim(), weight: w, value: v } : it)));
      setEditingId(null);
    } catch (err) {
      setValidationMsg(err.message);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = 'name,weight,value\n"Microscope, Lab",4,50\nThermal Sensor,2,20\nCryo Unit,3,35\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'optimora_equipment_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // Allow re-importing the same file
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      setValidationMsg(`CSV file exceeds 1 MB limit (${(file.size / 1024).toFixed(1)} KB).`);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setValidationMsg('Failed to read CSV file.');
    reader.onload = (ev) => {
      try {
        const lines = String(ev.target.result).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
        const parsed = [];
        lines.forEach((line, idx) => {
          if (!line.trim()) return;
          const cols = parseCsvLine(line);
          if (idx === 0 && cols[0].toLowerCase() === 'name') return;
          if (cols.length < 3) {
            throw new Error(`Row ${idx + 1}: expected 3 columns (name,weight,value).`);
          }
          const [nStr, wStr, vStr] = cols;
          if (!nStr) throw new Error(`Row ${idx + 1}: equipment name cannot be empty.`);
          const w = parseStrictInt(wStr, `Row ${idx + 1} weight`, 1, 500_000);
          const v = parseStrictInt(vStr, `Row ${idx + 1} utility`, 0, MAX_VALUE);
          parsed.push({ id: parsed.length + 1, name: nStr, weight: w, value: v });
        });
        if (parsed.length === 0) throw new Error('CSV contained no valid equipment rows.');
        setValidationMsg('');
        if (items.length > 0) {
          setPendingCsvItems(parsed);
        } else {
          setItems(parsed);
        }
      } catch (err) {
        setValidationMsg(err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
      {/* Left: Capacity, Inventory Summary & Sample Datasets */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="bento-card" style={{ background: '#dcdefe' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px' }}>Resource Capacity Limit (W)</h2>
          <p style={{ fontSize: '12px', color: '#475569', marginBottom: '12px' }}>
            Maximum integer weight or budget units (0 to 500,000).
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="number"
              min={0}
              max={500000}
              step={1}
              value={capacity}
              onChange={(e) => {
                try {
                  const val = parseStrictInt(e.target.value || '0', 'Capacity', 0, 500_000);
                  setValidationMsg('');
                  setCapacity(val);
                } catch (err) {
                  setValidationMsg(err.message);
                }
              }}
              className="mono"
              style={{
                width: '130px',
                padding: '10px 12px',
                borderRadius: '12px',
                border: '1px solid rgba(15,23,42,0.12)',
                fontSize: '15px',
                fontWeight: 700,
              }}
            />
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>units</span>
          </div>
        </div>

        <div className="bento-card" style={{ background: '#f5f1ea' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px' }}>Inventory Totals</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>TOTAL INVENTORY WEIGHT</div>
              <div className="mono" style={{ fontSize: '20px', fontWeight: 800 }}>{totalInventoryWeight}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>POTENTIAL UTILITY SUM</div>
              <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: '#059669' }}>{totalPotentialUtility}</div>
            </div>
          </div>
          {hasDuplicateWeights && (
            <div style={{ marginTop: '10px', fontSize: '11.5px', color: '#334155', background: '#fff', padding: '7px 10px', borderRadius: '10px' }}>
              Note: Dataset contains duplicate weights — valid in 0/1 Knapsack (each item still has a unique ID).
            </div>
          )}
        </div>

        <div className="bento-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Database size={16} color="#111827" />
            <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Sample Datasets &amp; CSV</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {SAMPLE_DATASETS.map((ds) => (
              <motion.button
                key={ds.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setItems(ds.items);
                  setCapacity(ds.capacity);
                  setValidationMsg('');
                  setPendingCsvItems(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: '14px',
                  border: '1px solid rgba(15,23,42,0.08)',
                  background: '#f8fafc',
                  cursor: 'pointer',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>{ds.name}</span>
                <span className="mono" style={{ color: '#64748b' }}>n={ds.items.length}</span>
              </motion.button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '14px' }}>
            <button className="soft-pill-btn" onClick={handleDownloadTemplate} style={{ justifyContent: 'center' }}>
              <Download size={13} /> CSV Template
            </button>
            <label className="soft-pill-btn" style={{ justifyContent: 'center' }}>
              <Upload size={13} /> Import CSV
              <input type="file" accept=".csv" onChange={handleCsvUpload} style={{ display: 'none' }} />
            </label>
          </div>

          {pendingCsvItems && (
            <div style={{ marginTop: '12px', background: '#fffbeb', border: '1px solid #fde68a', padding: '10px', borderRadius: '12px', fontSize: '12px' }}>
              <div style={{ fontWeight: 700, color: '#92400e', marginBottom: '6px' }}>
                Replace existing {items.length} items with {pendingCsvItems.length} CSV items?
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="dark-pill-btn" style={{ padding: '5px 12px' }} onClick={() => { setItems(pendingCsvItems); setPendingCsvItems(null); }}>
                  Confirm Replace
                </button>
                <button className="soft-pill-btn" style={{ padding: '5px 12px' }} onClick={() => setPendingCsvItems(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Equipment Table, Inline Edit & Add Form */}
      <div className="bento-card" style={{ overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Equipment Inventory ({items.length} items)</h2>
          {!confirmClear ? (
            <button className="soft-pill-btn" onClick={() => setConfirmClear(true)} disabled={items.length === 0}>
              Delete All
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11.5px', color: '#be123c', fontWeight: 600 }}>Confirm clear?</span>
              <button
                className="dark-pill-btn"
                style={{ padding: '5px 10px', background: '#be123c' }}
                onClick={() => {
                  setItems([]);
                  setConfirmClear(false);
                }}
              >
                Yes, Clear
              </button>
              <button className="soft-pill-btn" style={{ padding: '5px 10px' }} onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>

        {validationMsg && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: '#fff1f2', color: '#be123c', padding: '9px 12px',
            borderRadius: '12px', fontSize: '12px', fontWeight: 600, marginBottom: '12px',
          }}>
            <AlertCircle size={15} /> {validationMsg}
          </div>
        )}

        <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px auto', gap: '8px', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="Equipment name (e.g. Microscope)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
          <input type="number" min={1} step={1} placeholder="Weight" value={weight} onChange={(e) => setWeight(e.target.value)} style={inputStyle} />
          <input type="number" min={0} step={1} placeholder="Utility" value={value} onChange={(e) => setValue(e.target.value)} style={inputStyle} />
          <button type="submit" className="dark-pill-btn">
            <Plus size={14} /> Add
          </button>
        </form>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '11.5px' }}>
              <th style={{ padding: '8px' }}>ID</th>
              <th style={{ padding: '8px' }}>Equipment</th>
              <th style={{ padding: '8px' }}>Weight / Cost</th>
              <th style={{ padding: '8px' }}>Utility</th>
              <th style={{ padding: '8px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isEdit = editingId === item.id;
              return (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td className="mono" style={{ padding: '9px 8px', color: '#64748b' }}>#{item.id}</td>
                  <td style={{ padding: '9px 8px', fontWeight: 600 }}>
                    {isEdit ? (
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} style={{ ...inputStyle, padding: '5px 8px', width: '100%' }} />
                    ) : (
                      item.name
                    )}
                  </td>
                  <td className="mono" style={{ padding: '9px 8px' }}>
                    {isEdit ? (
                      <input type="number" min={1} step={1} value={editWeight} onChange={(e) => setEditWeight(e.target.value)} style={{ ...inputStyle, padding: '5px 8px', width: '70px' }} />
                    ) : (
                      item.weight
                    )}
                  </td>
                  <td className="mono" style={{ padding: '9px 8px', color: '#059669', fontWeight: 600 }}>
                    {isEdit ? (
                      <input type="number" min={0} step={1} value={editValue} onChange={(e) => setEditValue(e.target.value)} style={{ ...inputStyle, padding: '5px 8px', width: '70px' }} />
                    ) : (
                      item.value
                    )}
                  </td>
                  <td style={{ padding: '9px 8px', textAlign: 'right' }}>
                    {isEdit ? (
                      <span style={{ display: 'inline-flex', gap: '6px' }}>
                        <button onClick={() => saveEdit(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#059669' }}>
                          <Check size={15} />
                        </button>
                        <button onClick={() => setEditingId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                          <X size={15} />
                        </button>
                      </span>
                    ) : (
                      <span style={{ display: 'inline-flex', gap: '8px' }}>
                        <button onClick={() => startEdit(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} title="Edit">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => setItems(items.filter((x) => x.id !== item.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }} title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const inputStyle = {
  padding: '9px 12px',
  borderRadius: '12px',
  border: '1px solid #e2e8f0',
  fontSize: '12.5px',
  background: '#f8fafc',
};
