/**
 * gantt.js
 * ─────────────────────────────────────────────────────────────────
 * Renders a Gantt chart into #ganttSvg using inline SVG.
 * Depends on: nothing (pure DOM + SVG).
 * ─────────────────────────────────────────────────────────────────
 */

"use strict";

const GanttChart = (() => {

  /* ── colour palette: [fill, stroke, text] per process index ── */
  const COLORS = [
    ['#1a3a6b', '#4f7aff', '#a8c0ff'],
    ['#0b3b2e', '#34c77b', '#7ef5bb'],
    ['#3b2200', '#f0a532', '#ffd591'],
    ['#3b1010', '#f05454', '#ffaaaa'],
    ['#2d1b4e', '#9b72f0', '#d4b8ff'],
    ['#12303a', '#38c5d8', '#9ae8f4'],
    ['#1c3020', '#5ec95e', '#b4f0b4'],
    ['#38231c', '#e06b3f', '#ffb994'],
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  }

  /**
   * draw(gantt, processes)
   *  gantt     — [ { id, start, end }, … ]
   *  processes — original array (used to map pid → colour index)
   */
  function draw(gantt, processes) {
    const svg   = document.getElementById('ganttSvg');
    const wrap  = document.getElementById('ganttWrap');
    svg.innerHTML = '';

    if (!gantt.length) return;

    /* Build pid → index map */
    const pidIdx = {};
    processes.forEach((p, i) => { pidIdx[p.id] = i; });

    const totalTime = gantt[gantt.length - 1].end;
    const firstTime = gantt[0].start;

    /* Dynamic pixels-per-unit so chart fills ~900px max */
    const PPU = Math.max(20, Math.min(60, Math.floor(860 / Math.max(totalTime - firstTime, 1))));

    const LEFT_PAD   = 12;
    const BAR_Y      = 10;
    const BAR_H      = 48;
    const TICK_Y     = BAR_Y + BAR_H + 2;
    const LABEL_Y    = TICK_Y + 16;
    const SVG_H      = LABEL_Y + 10;
    const SVG_W      = LEFT_PAD + (totalTime - firstTime) * PPU + LEFT_PAD;

    svg.setAttribute('width',  SVG_W);
    svg.setAttribute('height', SVG_H);
    svg.setAttribute('viewBox', `0 0 ${SVG_W} ${SVG_H}`);

    /* Axis line */
    const axis = el('line', {
      x1: LEFT_PAD, y1: TICK_Y,
      x2: LEFT_PAD + (totalTime - firstTime) * PPU, y2: TICK_Y,
      stroke: '#2a3045', 'stroke-width': '1'
    });
    svg.appendChild(axis);

    /* Blocks */
    for (const block of gantt) {
      const idx  = pidIdx[block.id] ?? 0;
      const [fill, stroke, textColor] = COLORS[idx % COLORS.length];
      const x = LEFT_PAD + (block.start - firstTime) * PPU;
      const w = (block.end - block.start) * PPU;

      /* bar rect */
      const rect = el('rect', {
        x, y: BAR_Y, width: w, height: BAR_H,
        fill, stroke, 'stroke-width': '1.5', rx: '4'
      });
      svg.appendChild(rect);

      /* pid label — only if wide enough */
      if (w >= 20) {
        const label = el('text', {
          x: x + w / 2,
          y: BAR_Y + BAR_H / 2 + 5,
          'text-anchor': 'middle',
          fill: textColor,
          'font-size': '12',
          'font-weight': '600',
          'font-family': "'Segoe UI', system-ui, sans-serif"
        });
        label.textContent = block.id;
        svg.appendChild(label);
      }
    }

    /* Tick marks + time labels */
    const span = totalTime - firstTime;
    const step = span <= 20 ? 1 : span <= 50 ? 5 : span <= 100 ? 10 : 20;

    for (let t = firstTime; t <= totalTime; t++) {
      if ((t - firstTime) % step !== 0 && t !== totalTime) continue;
      const x = LEFT_PAD + (t - firstTime) * PPU;

      const tick = el('line', {
        x1: x, y1: TICK_Y, x2: x, y2: TICK_Y + 6,
        stroke: '#2a3045', 'stroke-width': '1'
      });
      svg.appendChild(tick);

      const lbl = el('text', {
        x, y: LABEL_Y,
        'text-anchor': 'middle',
        fill: '#5a6180',
        'font-size': '10',
        'font-family': "'Segoe UI', system-ui, sans-serif"
      });
      lbl.textContent = t;
      svg.appendChild(lbl);
    }
  }

  return { draw };
})();
