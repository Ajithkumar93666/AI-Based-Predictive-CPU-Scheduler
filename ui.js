/**
 * ui.js
 * ─────────────────────────────────────────────────────────────────
 * UI helpers: render process table, results table, metrics cards,
 * comparison bar chart.
 *
 * Depends on: algorithms.js  (Algorithms)
 *             Chart.js        (window.Chart — loaded from CDN)
 * ─────────────────────────────────────────────────────────────────
 */

"use strict";

const UI = (() => {

  /* ── colour strokes per process index ───────────────────── */
  const STROKES = [
    '#4f7aff','#34c77b','#f0a532','#f05454',
    '#9b72f0','#38c5d8','#5ec95e','#e06b3f'
  ];

  const ALGO_NAMES = {
    fcfs: 'FCFS',
    sjf:  'SJF',
    srtf: 'SRTF',
    rr:   'Round Robin',
    pnp:  'Priority (NP)',
    pp:   'Priority (P)'
  };

  const ALGO_DESC = {
    fcfs: 'Processes execute in order of arrival. Simple and fair but may cause the convoy effect with long bursts.',
    sjf:  'The process with the shortest burst time executes first among those already arrived. Minimises average waiting time.',
    srtf: 'Preemptive version of SJF — the running process is preempted if a new arrival has a shorter remaining time.',
    rr:   'Each process receives a fixed time quantum in rotation. Fair for interactive systems; performance depends on quantum size.',
    pnp:  'Lower priority number = higher priority. Selected non-preemptively from arrived processes. Risk of starvation.',
    pp:   'Preemptive priority scheduling. A newly arrived higher-priority process immediately preempts the current one.'
  };

  /* ── Process table ───────────────────────────────────────── */
  function renderProcessTable(processes, showPriority) {
    const colPri = document.getElementById('colPriority');
    colPri.classList.toggle('hidden', !showPriority);

    const tbody = document.getElementById('processBody');
    tbody.innerHTML = '';

    processes.forEach((p, i) => {
      const stroke = STROKES[i % STROKES.length];
      const tr = document.createElement('tr');

      tr.innerHTML = `
        <td>
          <div class="pid-cell">
            <span class="dot" style="background:${stroke}"></span>
            <strong>${p.id}</strong>
          </div>
        </td>
        <td><input type="number" min="0" max="999"
              value="${p.ar}" data-idx="${i}" data-field="ar"
              aria-label="Arrival time for ${p.id}" /></td>
        <td><input type="number" min="1" max="999"
              value="${p.bt}" data-idx="${i}" data-field="bt"
              aria-label="Burst time for ${p.id}" /></td>
        ${showPriority
          ? `<td><input type="number" min="1" max="10"
                  value="${p.pr}" data-idx="${i}" data-field="pr"
                  aria-label="Priority for ${p.id}" /></td>`
          : ''}
        <td>
          <button class="btn-del" data-idx="${i}" title="Remove ${p.id}">×</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  /* ── Algorithm description & UI state ───────────────────── */
  function updateAlgoUI(algo) {
    document.querySelectorAll('.algo-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.algo === algo);
    });
    document.getElementById('algoDesc').textContent = ALGO_DESC[algo] ?? '';
    document.getElementById('quantumRow').classList.toggle('hidden', algo !== 'rr');
  }

  /* ── Results table ───────────────────────────────────────── */
  function renderResults(processes, result, algo) {
    document.getElementById('results').classList.remove('hidden');
    document.getElementById('algoLabel').textContent = ALGO_NAMES[algo] ?? algo;

    const tbody = document.getElementById('resultsBody');
    const tfoot = document.getElementById('resultsFoot');
    tbody.innerHTML = '';
    tfoot.innerHTML = '';

    let tw = 0, tt = 0, tr2 = 0, count = 0;

    processes.forEach((p, i) => {
      const r = result[p.id];
      if (!r) return;
      tw += r.wt; tt += r.tat; tr2 += r.rt; count++;

      const tr = document.createElement('tr');
      tr.className = `row-p${i % 8}`;
      tr.innerHTML = `
        <td><div class="pid-cell">
          <span class="dot" style="background:${STROKES[i % STROKES.length]}"></span>
          <strong>${p.id}</strong>
        </div></td>
        <td>${p.ar}</td>
        <td>${p.bt}</td>
        <td>${r.fi}</td>
        <td>${r.wt}</td>
        <td>${r.tat}</td>
        <td>${r.rt}</td>
      `;
      tbody.appendChild(tr);
    });

    if (count) {
      const foot = document.createElement('tr');
      foot.innerHTML = `
        <td colspan="4" style="text-align:right;color:var(--text2)">Averages</td>
        <td>${(tw / count).toFixed(2)}</td>
        <td>${(tt / count).toFixed(2)}</td>
        <td>${(tr2 / count).toFixed(2)}</td>
      `;
      tfoot.appendChild(foot);
    }
  }

  /* ── Metric cards ────────────────────────────────────────── */
  function renderMetrics(processes, result, gantt) {
    const { awt, atat, art } = Algorithms.avgMetrics(processes, result);
    document.getElementById('mWT').textContent  = awt;
    document.getElementById('mTAT').textContent = atat;
    document.getElementById('mRT').textContent  = art;
    document.getElementById('mCS').textContent  = Algorithms.contextSwitches(gantt);
    document.getElementById('mCPU').textContent = Algorithms.cpuUtilisation(processes, gantt) + '%';
    document.getElementById('mTP').textContent  = Algorithms.throughput(processes, gantt);
  }

  /* ── Status message ──────────────────────────────────────── */
  function setStatus(msg, type = '') {
    const el = document.getElementById('statusMsg');
    el.textContent  = msg;
    el.className    = 'status-msg ' + type;
  }

  /* ── Comparison chart ────────────────────────────────────── */
  let _compChart = null;

  function renderComparisonChart(processes, quantum) {
    const algos   = ['fcfs','sjf','srtf','rr','pnp','pp'];
    const labels  = algos.map(a => ALGO_NAMES[a]);
    const wt_data  = [];
    const tat_data = [];

    for (const a of algos) {
      let out;
      try {
        if (a === 'rr') out = Algorithms.rr(processes, quantum);
        else            out = Algorithms[a](processes);
      } catch {
        wt_data.push(0); tat_data.push(0);
        continue;
      }
      const m = Algorithms.avgMetrics(processes, out.result);
      wt_data.push(m.awt);
      tat_data.push(m.atat);
    }

    if (_compChart) { _compChart.destroy(); _compChart = null; }

    const ctx = document.getElementById('compChart').getContext('2d');
    _compChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Avg Waiting Time',
            data:  wt_data,
            backgroundColor: 'rgba(79,122,255,.75)',
            borderColor: '#4f7aff',
            borderWidth: 1.5,
            borderRadius: 4
          },
          {
            label: 'Avg Turnaround Time',
            data:  tat_data,
            backgroundColor: 'rgba(52,199,123,.65)',
            borderColor: '#34c77b',
            borderWidth: 1.5,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.formattedValue} units` } }
        },
        scales: {
          x: {
            ticks: { color: '#8b93b3', font: { size: 12 } },
            grid:  { color: '#1c2235' }
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#8b93b3', font: { size: 12 } },
            grid:  { color: '#1c2235' }
          }
        }
      }
    });

    /* Custom legend */
    let legend = document.getElementById('compLegend');
    if (!legend) {
      legend = document.createElement('div');
      legend.id = 'compLegend';
      legend.style.cssText = 'display:flex;gap:18px;font-size:12px;color:var(--text2);margin-top:10px';
      document.getElementById('compChart').parentElement.after(legend);
    }
    legend.innerHTML = `
      <span style="display:flex;align-items:center;gap:5px">
        <span style="width:10px;height:10px;border-radius:2px;background:#4f7aff;display:inline-block"></span>
        Avg Waiting Time
      </span>
      <span style="display:flex;align-items:center;gap:5px">
        <span style="width:10px;height:10px;border-radius:2px;background:#34c77b;display:inline-block"></span>
        Avg Turnaround Time
      </span>
    `;
  }

  return {
    renderProcessTable,
    updateAlgoUI,
    renderResults,
    renderMetrics,
    setStatus,
    renderComparisonChart,
    ALGO_NAMES
  };
})();
