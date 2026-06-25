# ChessVault Analytics

ChessVault Analytics is a local-first chess analysis web app for importing games from Chess.com, Lichess, or PGN, then reviewing positions, dashboard stats, and training puzzles in the browser.

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS
- shadcn-style UI components
- Stockfish WASM assets served from `public/stockfish`

## Getting Started

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Checks

```powershell
npm run lint
npm run build
npm audit --audit-level=high
```

## Scripts

- `npm run dev` starts the Vite development server.
- `npm run build` runs TypeScript and creates a production build.
- `npm run lint` runs ESLint.
- `npm run preview` serves the production build locally.
