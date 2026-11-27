# QueryPilot – AI Data Analyst Agent

QueryPilot is an end-to-end **AI Data Analyst Agent** built with **React (Vite, TypeScript, Tailwind CSS, Recharts)** and **Python (FastAPI, SQLAlchemy, Pandas, SQLGlot, Google Gen AI SDK)**. Users can upload CSV files or query a SQLite database in natural language and inspect AST-validated read-only SQL, Pandas analytical summaries, Recharts visualizations, step-by-step agent logs, and benchmark metrics.

## Key Features

- **CSV Ingestion & Schema Inspection:** Drag-and-drop CSV upload, column sanitization, duplicate column handling, type inference, preview rows, and automatic SQLite table creation.
- **Read-Only Text-to-SQL Agent:** Schema-aware SQL generation via the official `google-genai` SDK with structured JSON output and a deterministic local fallback when no API key is configured.
- **SQL Safety Guardrails:** Enforces read-only connections, blocks `INSERT`/`UPDATE`/`DELETE`/`DROP`/`ALTER`/`CREATE`/`ATTACH`/`PRAGMA` and multi-statement queries via `sqlglot` AST parsing, blocks system tables (`sqlite_*`), caps returned rows, and applies execution timeouts.
- **Bounded Self-Correction Loop:** Captures SQL validation or execution errors and retries up to 3 total attempts with error context.
- **Result Analysis & Charts:** Computes aggregations, percentage changes, and IQR outliers with Pandas/NumPy, and renders `bar`, `line`, `area`, `pie`, and `scatter` charts in Recharts.
- **50-Question Benchmark Suite:** Evaluates SQL execution success, result-set correctness (with floating-point tolerance), retry recovery rate, agent step count, and latency.

## Windows PowerShell Setup & Run Commands

### 1. Backend Virtual Environment & Dependencies

```powershell
cd querypilot\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt