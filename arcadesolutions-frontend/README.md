# arcadesolutions-frontend

The ArcadeOT website (web server frontend): React + TypeScript + Vite. It shows live plant data from `arcadeweb-backend` (the web server backend); the desktop collector uploads the data. Sign in with an account on that backend. The supplied component library is integrated directly in `src/design-system`, including its tokens, styles, icons, and Inter fonts loaded from Google Fonts.

## Development

Requires a current Node.js LTS and npm.

### Run the web app

From the repository root:

```sh
npm install
npm run dev -- --host
```

Open <http://localhost:5173/>. Always pass `--host` so the server is also reachable from other devices on the network (Vite prints the network URL). Project knowledge lives in `src/docs/`.

The app calls `/api` on its own origin. In `npm run dev`, Vite forwards `/api` to `VITE_API_PROXY` (default `http://127.0.0.1:9000`, where `arcadeweb-backend` listens). To run on built-in sample data with no backend, use `VITE_AUTH=mock npm run dev`. See `.env.example`.

### Deploy

`npm run build`, then copy the **contents of `dist/`** (`index.html`, `assets/`, `favicon.svg`) to `/var/www/arcadesolutions/arcadeweb-frontend/` on the server. nginx serves those files and forwards `/api` to the backend, so no Node is needed on the server. The full steps are in `arcadeweb-backend/README.md`.

## Commands

- `npm run build`: regenerate tokens, typecheck all source, and build the app.
- `npm run preview`: preview the production build.
- `npm test`: run the supplied component tests.
- `npm run typecheck`: check all application and library TypeScript.

## Native components

```tsx
import { Button, Input } from '@ds/index';
```

Use the supplied components and semantic CSS tokens for future application screens. Component library documentation is preserved in [src/docs/COMPONENT_LIBRARY.md](src/docs/COMPONENT_LIBRARY.md). Icons currently use the supplied pinned Lucide CDN script and need network access. Product screens and business logic will be added after project requirements are defined.
