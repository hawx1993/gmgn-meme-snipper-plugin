# MemeScout

[中文 README](./README.md)

MemeScout is an on-chain intelligence browser extension for meme coin research. It detects token contract addresses on web pages and brings market context, on-chain tracking, smart-money signals, radar monitoring, and quick research workflows into a browser side panel.

> This repository contains the browser extension front-end built with Vite + React. The target runtime is a Chrome / Chromium Manifest V3 extension.

## Highlights

- **Contract detection on web pages**: Find or select token contract addresses on any page and start the analysis flow quickly.
- **Twitter/X toolbar entry**: Add a fast analysis entry point for Twitter/X research workflows, reducing repeated copy-and-paste steps.
- **Side panel intelligence view**: Show research results in the browser Side Panel without interrupting the current page.
- **Radar monitoring**: Surface unusual activity, heat changes, and key on-chain signals as an early-discovery workflow.
- **Smart-money clues**: Use smart-money behavior, fund flow, and potential follow signals to decide whether a token deserves deeper research.
- **Mobile experience direction**: The included assets also cover mobile usage scenarios, which can guide future responsive layouts or companion pages.

## Screenshots

### Twitter/X Toolbar

![Twitter/X toolbar entry](./public/tuite-toolbar.png)

A quick entry point inside social feeds, useful when a contract, KOL mention, or project clue appears on Twitter/X.

### Radar Monitoring

![Radar monitoring](./public/leida.png)

A centralized view for token activity and potential opportunities, helping you decide what deserves further attention.

### Long-range Tracking

![Long-range tracking](./public/qianli.png)

A tracking-oriented view for on-chain addresses, transaction paths, and related behavior.

### Smart-money Analysis

![Smart-money analysis](./public/congming-money.png)

An analysis perspective around smart money, fund flow, and on-chain behavior for meme coin screening and review.

### Mobile Experience

![Mobile experience](./public/yidong.png)

A mobile usage preview that can guide future companion pages, mobile views, or responsive analysis panels.

## Tech Stack

- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- TypeScript
- Chrome Extension Manifest V3
- `@crxjs/vite-plugin`

## Local Development

### Requirements

- Node.js 18+ (current LTS recommended)
- npm or pnpm
- Chrome / Chromium browser

### Install dependencies

```bash
npm install
```

If you prefer pnpm:

```bash
pnpm install
```

### Start development server

```bash
npm run dev
```

### Build the extension

```bash
npm run build
```

Build artifacts are generated in the `dist/` directory.

## Load the Extension in Chrome

1. Run `npm run build`.
2. Open Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked**.
5. Select the generated `dist/` directory.
6. Open any page, select or discover a token contract address, then use MemeScout to start analysis.

## Project Structure

```text
.
├── manifest.json          # Browser extension Manifest V3 config
├── public/                # README screenshots and static assets
├── src/                   # Extension front-end source code
├── vite.config.ts         # Vite / CRX build config
├── package.json           # Project scripts and dependencies
└── README.md              # Chinese README
```

## Scripts

```bash
npm run dev      # Start local development
npm run build    # Build the browser extension
npm run preview  # Preview build output
```

## Disclaimer

MemeScout is intended for information aggregation and research assistance only. It is not financial advice. Meme coins are extremely risky. Always verify contracts, security risks, liquidity, holder distribution, and project background independently before making any decision.
