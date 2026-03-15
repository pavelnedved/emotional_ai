# Emotional AI Monorepo

This repository contains the emotional AI core library plus supporting workspace packages and apps.

## Layout

- `packages/emotional-ai`
  The core TypeScript library.
- `packages/storage-postgres`
  Official Postgres storage adapter package.
- `apps/showcase`
  A small consumer app that uses the library as a separate package.
- `PHILOSOPHY.md`
  Project thesis and conceptual framing.
- `DESIGN_PLAN.md`
  Current architecture and implementation direction.

## Workspace Commands

```bash
npm install
npm run check
npm test
npm run build
```

## Package Docs

- Core library: [`packages/emotional-ai/README.md`](/Users/david/projects/emotional_ai/packages/emotional-ai/README.md)

## Current Direction

The monorepo is structured so the core library stays clean and reusable while separate packages can provide:

- official storage adapters
- showcase applications
- future evaluation tooling

The first official storage package is `@emotional-ai/storage-postgres`.
