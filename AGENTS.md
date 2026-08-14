# Modo repository guide

Expo 54 / React Native 0.81 task planner. Use Node from `.nvmrc` and Yarn 1.

## Fast map

- `app/`: Expo Router screens and orchestration.
- `components/`: reusable UI, sheets, timeline and gestures.
- `stores/`: Zustand state and persistence coordination.
- `services/ai/`: mobile AI contracts, validation and local fallback.
- `ai-gateway/`: Cloudflare Worker; provider keys never enter the app bundle.
- `utils/`: pure date and planning algorithms.
- `types/`: shared domain contracts.
- `tests/`: Node tests for pure behavior.

Read the nearest nested `AGENTS.md` before editing a module. Do not scan generated folders (`node_modules`, `.expo`, `dist`) unless debugging dependencies.

## Required checks

```bash
nvm use
yarn typecheck
yarn lint
yarn test
yarn doctor
yarn --cwd ai-gateway typecheck
```

Preserve Turkish copy, local-time semantics and the existing Modo palette. Keep API keys in ignored `.env` / `.dev.vars` files.
