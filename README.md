# CPU Scheduling Simulator

> **CSE316 — Operating Systems | Session 2025‑26**  
> A fully interactive, browser-based simulator for six classic CPU scheduling algorithms — built with vanilla HTML, CSS, and JavaScript.

---

## 📸 Preview

> Open `index.html` in your browser — no installation, no build step required.

---

## 🚀 Features

- **Six scheduling algorithms** implemented from scratch
  - First Come First Serve (FCFS)
  - Shortest Job First — Non-preemptive (SJF)
  - Shortest Remaining Time First — Preemptive (SRTF)
  - Round Robin (RR) with configurable time quantum
  - Priority Scheduling — Non-preemptive
  - Priority Scheduling — Preemptive
- **Animated Gantt chart** with colour-coded, glowing process bars
- **Per-process metrics table** — Completion, Waiting, Turnaround, and Response times
- **6 summary metric cards** — Avg WT, Avg TAT, Avg RT, Context Switches, CPU Utilisation, Throughput
- **Algorithm comparison bar chart** — compare all six algorithms side-by-side on the same process set
- **Dynamic process table** — add/remove up to 8 processes, edit all fields inline
- **Retro-futuristic mission-control UI** — dark theme, grid background, glow effects
- Zero dependencies — no Node.js, no npm, no build tools (Chart.js loaded from CDN)

---

## 📁 Project Structure

```
cpu-scheduler/
│
├── index.html          # Main HTML — structure and layout
│
├── css/
│   └── style.css       # Full styling — dark theme, animations, responsive layout
│
└── js/
    ├── algorithms.js   # All 6 scheduling algorithms + metric helpers
    ├── gantt.js        # SVG Gantt chart renderer with glow & animation
    ├── ui.js           # UI helpers — tables, metric cards, comparison chart
    └── main.js         # App controller — wires all modules together
```

---

## 🛠️ How to Run

### Option 1 — Direct (simplest)
1. Download or clone this repository
2. Double-click `index.html` — it opens directly in your browser

### Option 2 — VS Code Live Server (recommended)
1. Open the `cpu-scheduler/` folder in VS Code
2. Install the **Live Server** extension by Ritwick Dey
3. Right-click `index.html` → **Open with Live Server**
4. App runs at `http://localhost:5500`

> **No backend, no server, no build step required.** The only external resource is Chart.js loaded from a CDN — so an internet connection is needed for the comparison chart.

---

## 📖 Algorithms Covered

| Algorithm | Type | Key Property |
|-----------|------|-------------|
| FCFS | Non-preemptive | Executes in order of arrival |
| SJF | Non-preemptive | Shortest burst time goes first; minimises avg WT |
| SRTF | Preemptive | Preempts if a shorter job arrives; best avg WT |
| Round Robin | Preemptive | Fixed time quantum; fair for interactive systems |
| Priority (NP) | Non-preemptive | Lower number = higher priority; risk of starvation |
| Priority (P) | Preemptive | Higher-priority arrival immediately preempts |

---

## 📐 Metrics Explained

| Metric | Formula |
|--------|---------|
| **Completion Time (CT)** | Time at which process finishes execution |
| **Turnaround Time (TAT)** | CT − Arrival Time |
| **Waiting Time (WT)** | TAT − Burst Time |
| **Response Time (RT)** | First CPU time − Arrival Time |
| **CPU Utilisation** | Total Burst / Makespan × 100% |
| **Throughput** | Number of processes / Makespan |

---

## 💻 Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 |
| Styling | CSS3 (custom properties, animations, grid, flexbox) |
| Logic | Vanilla JavaScript (ES6+) |
| Charts | [Chart.js 4.4.3](https://www.chartjs.org/) via CDN |
| Fonts | [Space Mono](https://fonts.google.com/specimen/Space+Mono) + [Outfit](https://fonts.google.com/specimen/Outfit) via Google Fonts |

---

## 📚 References

1. Silberschatz, A., Galvin, P. B., & Gagne, G. — *Operating System Concepts* (Wiley)
2. Bach, M. J. — *Design of the UNIX Operating System* (Pearson)
3. Liu, J. W. S. — *Real-Time Systems* (Pearson)

---

## 🎓 Course Information

| Field | Detail |
|-------|--------|
| **Course** | CSE316 — Operating Systems |
| **Credits** | L:3 T:0 P:0 — 3 Credits |
| **Session** | 2025‑26 |
| **COs Addressed** | CO1, CO2 |

---

## 👤 Author

**[Your Name]**  
[Your Roll Number]  
[Your Institution Name]  

---

## 📄 License

This project is submitted as a university assignment for CSE316 — Operating Systems.  
Feel free to use it for learning purposes.
