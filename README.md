# PerpLens — Solana Perps Risk Radar

Built during the **Solana Perps & Prediction Markets Hackathon** (Dec 2026) by Ryugujiken.

Perp venues on Solana (Drift, Phoenix, Jupiter Perps) move fast and liquidate
faster. PerpLens is a read-only risk terminal for perp traders:

- **Anomaly board** — live price, 24h move, funding rate, realized volatility
  (annualized, from 1h klines) and a blended anomaly score flagging
  liquidation-cascade conditions across SOL/JUP/PYTH/WIF/BONK/RAY/RENDER/JTO
  perps plus BTC/ETH benchmarks, with 48h sparklines.
- **Liquidation calculator** — isolated-margin liquidation price with
  maintenance-margin input, distance-to-liquidation, position size, notional
  and live funding cost/receipt per 8h.
- **Paper position simulator** — stress the same position across price moves,
  PnL/ROE table and an explicit "liquidated at this move" flag. No wallet,
  no deposit.

## Data
Live from the OKX SWAP public API (no key required): 24h ticker,
premium index (funding) and 1h klines, refreshed every 30 seconds via
`/api/markets`. Underlyings mirror the markets traded on Solana perp venues.

## Run
```bash
npm install
npm run dev   # http://localhost:3000
npm run build
```

## Stack
Next.js 15 + React 19, zero runtime dependencies beyond the framework.
Liquidation math is an isolated-margin estimate; venue rules differ.
Not financial advice.
