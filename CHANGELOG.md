# Changelog

All notable changes to **TP TACTICS** will be documented in this file.

## [1.0.0] - 2026-12-09

### Added
- Pure immutable Tic-Tac-Toe Game Engine (`src/engines/game/ticTacToe.ts`) with extensible `StrategyGameEngine` interface.
- Classical AI Engine with 5 distinct difficulty tiers (`Beginner`, `Easy`, `Intermediate`, `Hard`, `Unbeatable`) powered by injectable PRNG, heuristics, depth-limited Minimax, and full Minimax + Alpha-Beta Pruning.
- Real-time explainability panel (**AI Insights**) displaying algorithm metrics, bounds, threats, opportunities, and deterministic rationale.
- Interactive **AI Lab** with custom board validator, Web Worker Minimax vs. Alpha-Beta benchmarks, and progressive search tree explorer.
- Four game modes: Human vs. AI, Human vs. Human (local), AI vs. AI (step & speed controls), and Training Mode (real-time tactical radar + 6 progressive challenges).
- Local-first persistence with `IndexedDB` (match history, achievements) and namespaced `LocalStorage` (preferences), plus formula-guarded CSV export and validated JSON backup/restore.
- Deterministic **Replay** viewer with timeline scrubber and historical AI decision inspection.
- Real-data **Statistics** dashboard and 10 verifiable **Achievements**.
- Synthesized Web Audio API tactile sound effects.
- Full internationalization (`pt-BR`, `en`, `es`) using `Intl` formatters.
- Dark, Light, and System themes with custom Design System tokens and WCAG 2.2 AA keyboard navigation.
- PWA support with Workbox offline caching, PNG/SVG icon suite, and non-disruptive update prompt.
