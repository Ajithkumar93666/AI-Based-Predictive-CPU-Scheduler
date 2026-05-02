/**
 * algorithms.js
 * ─────────────────────────────────────────────────────────────────
 * CPU Scheduling Algorithms — CSE316 Operating Systems
 *
 * Each function receives an array of process objects:
 *   { id, ar (arrival), bt (burst), pr (priority, lower = higher) }
 *
 * Each function returns:
 *   {
 *     gantt : [ { id, start, end }, … ],          // timeline blocks
 *     result: { [pid]: { fi, wt, tat, rt } }       // per-process metrics
 *   }
 *
 * Metric definitions:
 *   fi  = Completion (Finish) time
 *   wt  = Waiting Time        = TAT - BT
 *   tat = Turnaround Time     = Finish - Arrival
 *   rt  = Response Time       = First CPU - Arrival
 * ─────────────────────────────────────────────────────────────────
 */

"use strict";

/* ── helpers ─────────────────────────────────────────────── */

/**
 * Build a result entry for a completed process.
 */
function makeResult(p, finishTime, responseTime) {
  return {
    fi:  finishTime,
    tat: finishTime - p.ar,
    wt:  finishTime - p.ar - p.bt,
    rt:  responseTime - p.ar
  };
}

/**
 * Merge adjacent Gantt blocks with the same pid to keep chart clean.
 */
function mergeGantt(gantt) {
  if (!gantt.length) return [];
  const out = [{ ...gantt[0] }];
  for (let i = 1; i < gantt.length; i++) {
    const last = out[out.length - 1];
    if (gantt[i].id === last.id && gantt[i].start === last.end) {
      last.end = gantt[i].end;
    } else {
      out.push({ ...gantt[i] });
    }
  }
  return out;
}

/* ── 1. FCFS — First Come First Serve ───────────────────── */
function scheduleFCFS(processes) {
  const sorted = [...processes].sort((a, b) => a.ar - b.ar || a.id.localeCompare(b.id));
  let time = 0;
  const gantt = [], result = {};

  for (const p of sorted) {
    if (time < p.ar) time = p.ar;         // idle gap
    const start = time;
    time += p.bt;
    gantt.push({ id: p.id, start, end: time });
    result[p.id] = makeResult(p, time, start);
  }

  return { gantt, result };
}

/* ── 2. SJF — Shortest Job First (Non-preemptive) ───────── */
function scheduleSJF(processes) {
  let time = 0;
  const done = new Set(), gantt = [], result = {};
  const total = processes.length;

  while (done.size < total) {
    const available = processes.filter(p => !done.has(p.id) && p.ar <= time);
    if (!available.length) {
      // advance to next arrival
      const nextArr = Math.min(...processes.filter(p => !done.has(p.id)).map(p => p.ar));
      time = nextArr;
      continue;
    }
    available.sort((a, b) => a.bt - b.bt || a.ar - b.ar);
    const p = available[0];
    const start = time;
    time += p.bt;
    gantt.push({ id: p.id, start, end: time });
    result[p.id] = makeResult(p, time, start);
    done.add(p.id);
  }

  return { gantt, result };
}

/* ── 3. SRTF — Shortest Remaining Time First (Preemptive) ── */
function scheduleSRTF(processes) {
  // work with mutable copies
  const procs = processes.map(p => ({ ...p, remaining: p.bt, firstRun: -1, done: false }));
  let time = 0;
  const gantt = [], result = {};
  let completed = 0;
  const MAX = processes.reduce((s, p) => s + p.bt, 0) + processes.reduce((s, p) => s + p.ar, 0) + 10;

  let prevId = null, blockStart = 0;

  while (completed < procs.length && time < MAX) {
    const available = procs.filter(p => !p.done && p.ar <= time);
    if (!available.length) {
      time++;
      continue;
    }
    available.sort((a, b) => a.remaining - b.remaining || a.ar - b.ar);
    const p = available[0];

    // record first run for response time
    if (p.firstRun === -1) p.firstRun = time;

    // gantt block boundary
    if (p.id !== prevId) {
      if (prevId !== null) gantt.push({ id: prevId, start: blockStart, end: time });
      blockStart = time;
      prevId = p.id;
    }

    p.remaining--;
    time++;

    if (p.remaining === 0) {
      p.done = true;
      gantt.push({ id: p.id, start: blockStart, end: time });
      result[p.id] = makeResult(p, time, p.firstRun);
      prevId = null;
      completed++;
    }
  }

  return { gantt: mergeGantt(gantt), result };
}

/* ── 4. Round Robin ─────────────────────────────────────── */
function scheduleRR(processes, quantum = 2) {
  // ready queue approach
  const procs = [...processes]
    .sort((a, b) => a.ar - b.ar)
    .map(p => ({ ...p, remaining: p.bt, firstRun: -1 }));

  let time = 0;
  let i = 0;                // pointer into sorted arrivals
  const queue = [];
  const gantt = [], result = {};

  // seed queue with all processes that arrive at time 0
  while (i < procs.length && procs[i].ar <= time) queue.push(procs[i++]);

  const SAFETY = processes.reduce((s, p) => s + p.bt, 0) * 4 + 400;
  let iter = 0;

  while ((queue.length > 0 || i < procs.length) && iter++ < SAFETY) {
    if (!queue.length) {
      time = procs[i].ar;
      while (i < procs.length && procs[i].ar <= time) queue.push(procs[i++]);
    }

    const p = queue.shift();
    if (p.firstRun === -1) p.firstRun = time;

    const exec = Math.min(p.remaining, quantum);
    gantt.push({ id: p.id, start: time, end: time + exec });
    time += exec;
    p.remaining -= exec;

    // enqueue newly arrived processes during this slice
    while (i < procs.length && procs[i].ar <= time) queue.push(procs[i++]);

    if (p.remaining > 0) {
      queue.push(p);
    } else {
      result[p.id] = makeResult(p, time, p.firstRun);
    }
  }

  return { gantt: mergeGantt(gantt), result };
}

/* ── 5. Priority Non-preemptive ─────────────────────────── */
function schedulePriorityNP(processes) {
  let time = 0;
  const done = new Set(), gantt = [], result = {};
  const total = processes.length;

  while (done.size < total) {
    const available = processes.filter(p => !done.has(p.id) && p.ar <= time);
    if (!available.length) {
      const nextArr = Math.min(...processes.filter(p => !done.has(p.id)).map(p => p.ar));
      time = nextArr;
      continue;
    }
    // lower pr value = higher priority; break ties by arrival then id
    available.sort((a, b) => a.pr - b.pr || a.ar - b.ar);
    const p = available[0];
    const start = time;
    time += p.bt;
    gantt.push({ id: p.id, start, end: time });
    result[p.id] = makeResult(p, time, start);
    done.add(p.id);
  }

  return { gantt, result };
}

/* ── 6. Priority Preemptive ─────────────────────────────── */
function schedulePriorityP(processes) {
  const procs = processes.map(p => ({ ...p, remaining: p.bt, firstRun: -1, done: false }));
  let time = 0;
  const gantt = [], result = {};
  let completed = 0;
  const MAX = processes.reduce((s, p) => s + p.bt, 0) + processes.reduce((s, p) => s + p.ar, 0) + 10;

  let prevId = null, blockStart = 0;

  while (completed < procs.length && time < MAX) {
    const available = procs.filter(p => !p.done && p.ar <= time);
    if (!available.length) {
      time++;
      continue;
    }
    available.sort((a, b) => a.pr - b.pr || a.ar - b.ar);
    const p = available[0];

    if (p.firstRun === -1) p.firstRun = time;

    if (p.id !== prevId) {
      if (prevId !== null) gantt.push({ id: prevId, start: blockStart, end: time });
      blockStart = time;
      prevId = p.id;
    }

    p.remaining--;
    time++;

    if (p.remaining === 0) {
      p.done = true;
      gantt.push({ id: p.id, start: blockStart, end: time });
      result[p.id] = makeResult(p, time, p.firstRun);
      prevId = null;
      completed++;
    }
  }

  return { gantt: mergeGantt(gantt), result };
}

/* ── Public API ─────────────────────────────────────────── */
const Algorithms = {
  fcfs:  scheduleFCFS,
  sjf:   scheduleSJF,
  srtf:  scheduleSRTF,
  rr:    scheduleRR,
  pnp:   schedulePriorityNP,
  pp:    schedulePriorityP,

  /** Compute average metrics from a result map and original processes */
  avgMetrics(processes, result) {
    let tw = 0, tt = 0, tr = 0, count = 0;
    for (const p of processes) {
      const r = result[p.id];
      if (!r) continue;
      tw += r.wt;
      tt += r.tat;
      tr += r.rt;
      count++;
    }
    if (!count) return { awt: 0, atat: 0, art: 0 };
    return {
      awt:  parseFloat((tw  / count).toFixed(2)),
      atat: parseFloat((tt  / count).toFixed(2)),
      art:  parseFloat((tr  / count).toFixed(2))
    };
  },

  /** Count context switches in a gantt array */
  contextSwitches(gantt) {
    let cs = 0;
    for (let i = 1; i < gantt.length; i++) {
      if (gantt[i].id !== gantt[i - 1].id) cs++;
    }
    return cs;
  },

  /**
   * CPU Utilisation:
   *   total_burst / (last_finish - first_start) × 100
   */
  cpuUtilisation(processes, gantt) {
    if (!gantt.length) return 0;
    const totalBurst = processes.reduce((s, p) => s + p.bt, 0);
    const span = gantt[gantt.length - 1].end - gantt[0].start;
    return span > 0 ? parseFloat(((totalBurst / span) * 100).toFixed(1)) : 0;
  },

  /**
   * Throughput: number of processes / total makespan
   */
  throughput(processes, gantt) {
    if (!gantt.length) return 0;
    const makespan = gantt[gantt.length - 1].end - gantt[0].start;
    return makespan > 0 ? parseFloat((processes.length / makespan).toFixed(3)) : 0;
  }
};
