/**
 * main.js
 * ─────────────────────────────────────────────────────────────────
 * Application entry point.
 * Wires: process state ↔ UI table ↔ algorithm runner ↔ Gantt/charts
 *
 * Depends on (in load order):
 *   Chart.js       (CDN)
 *   algorithms.js  → Algorithms
 *   gantt.js       → GanttChart
 *   ui.js          → UI
 * ─────────────────────────────────────────────────────────────────
 */

"use strict";

/* ── Initial process data ────────────────────────────────── */
let processes = [
  { id: 'P1', ar: 0, bt: 5, pr: 3 },
  { id: 'P2', ar: 1, bt: 3, pr: 1 },
  { id: 'P3', ar: 2, bt: 8, pr: 4 },
  { id: 'P4', ar: 3, bt: 6, pr: 2 },
  { id: 'P5', ar: 4, bt: 4, pr: 3 },
];

let currentAlgo = 'fcfs';

/* ── Helpers ─────────────────────────────────────────────── */
function needsPriority() { return currentAlgo === 'pnp' || currentAlgo === 'pp'; }
function getQuantum()    { return Math.max(1, parseInt(document.getElementById('quantum').value) || 2); }

function reassignIds() {
  processes.forEach((p, i) => { p.id = `P${i + 1}`; });
}

/* ── Render process table ────────────────────────────────── */
function renderTable() {
  UI.renderProcessTable(processes, needsPriority());
}

/* ── Add / Delete processes ──────────────────────────────── */
document.getElementById('btnAdd').addEventListener('click', () => {
  if (processes.length >= 8) {
    UI.setStatus('Maximum 8 processes allowed.', 'error');
    return;
  }
  processes.push({ id: `P${processes.length + 1}`, ar: 0, bt: 4, pr: 1 });
  renderTable();
  UI.setStatus('');
});

/* Delegated delete buttons */
document.getElementById('processBody').addEventListener('click', e => {
  const btn = e.target.closest('.btn-del');
  if (!btn) return;
  if (processes.length <= 1) {
    UI.setStatus('At least one process is required.', 'error');
    return;
  }
  const idx = parseInt(btn.dataset.idx);
  processes.splice(idx, 1);
  reassignIds();
  renderTable();
  UI.setStatus('');
});

/* Delegated input changes */
document.getElementById('processBody').addEventListener('change', e => {
  const input = e.target.closest('input[data-field]');
  if (!input) return;
  const idx   = parseInt(input.dataset.idx);
  const field = input.dataset.field;
  const val   = parseInt(input.value);
  if (!isNaN(val)) processes[idx][field] = val;
});

/* ── Algorithm selection ─────────────────────────────────── */
document.getElementById('algoGrid').addEventListener('click', e => {
  const btn = e.target.closest('.algo-btn');
  if (!btn) return;
  currentAlgo = btn.dataset.algo;
  UI.updateAlgoUI(currentAlgo);
  renderTable(); // show/hide priority column
  UI.setStatus('');
  // hide old results when algo changes
  document.getElementById('results').classList.add('hidden');
});

/* ── Validation ──────────────────────────────────────────── */
function validate() {
  for (const p of processes) {
    if (p.ar < 0)  return `${p.id}: arrival time cannot be negative.`;
    if (p.bt < 1)  return `${p.id}: burst time must be at least 1.`;
    if (needsPriority() && (p.pr < 1 || p.pr > 10)) return `${p.id}: priority must be 1–10.`;
  }
  return null;
}

/* ── Run simulation ──────────────────────────────────────── */
document.getElementById('btnRun').addEventListener('click', () => {

  // sync any unsaved inputs
  document.querySelectorAll('#processBody input[data-field]').forEach(inp => {
    const idx   = parseInt(inp.dataset.idx);
    const field = inp.dataset.field;
    const val   = parseInt(inp.value);
    if (!isNaN(val)) processes[idx][field] = val;
  });

  const err = validate();
  if (err) { UI.setStatus(err, 'error'); return; }

  let out;
  try {
    switch (currentAlgo) {
      case 'fcfs': out = Algorithms.fcfs(processes);              break;
      case 'sjf':  out = Algorithms.sjf(processes);               break;
      case 'srtf': out = Algorithms.srtf(processes);              break;
      case 'rr':   out = Algorithms.rr(processes, getQuantum());  break;
      case 'pnp':  out = Algorithms.pnp(processes);               break;
      case 'pp':   out = Algorithms.pp(processes);                break;
      default:     throw new Error('Unknown algorithm: ' + currentAlgo);
    }
  } catch (ex) {
    UI.setStatus('Simulation error: ' + ex.message, 'error');
    return;
  }

  /* Draw all result panels */
  GanttChart.draw(out.gantt, processes);
  UI.renderResults(processes, out.result, currentAlgo);
  UI.renderMetrics(processes, out.result, out.gantt);
  UI.renderComparisonChart(processes, getQuantum());

  UI.setStatus('Simulation complete — scroll down to see results.', 'ok');

  /* Scroll into view smoothly */
  document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ── Compare all algorithms button ──────────────────────── */
document.getElementById('btnCompare').addEventListener('click', () => {
  const err = validate();
  if (err) { UI.setStatus(err, 'error'); return; }
  UI.renderComparisonChart(processes, getQuantum());
  UI.setStatus('Comparison chart updated.', 'ok');
});

/* ── Expose Algorithms methods used by UI ────────────────── */
// Map shorthand names → full functions so ui.js can call them via string key
Algorithms.fcfs = Algorithms.fcfs;
Algorithms.sjf  = Algorithms.sjf;
Algorithms.srtf = Algorithms.srtf;
Algorithms.rr   = Algorithms.rr;
Algorithms.pnp  = Algorithms.pnp;
Algorithms.pp   = Algorithms.pp;

/* ── Initialise ──────────────────────────────────────────── */
UI.updateAlgoUI(currentAlgo);
renderTable();
UI.setStatus('Edit process values and click Run Simulation.');
