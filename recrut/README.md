# Frontend (React, TypeScript, Vite)

The interface is in Arabic (right-to-left). It talks only to the Flask API
(`/api/...`), never to Supabase directly, so no Supabase key is needed here.

## Requirements

- Node.js 18 or newer (`node -v`)
- the backend running on port 4500 (`python main.py` in `backend/`)

## Quick start (Windows)

```
setup.bat        one time: creates .env and installs the packages
start-dev.bat    development server: http://localhost:5173
```

Without the scripts: `npm install`, then `npm run dev`.

The first account you register on the site becomes the administrator.

## Configuration

`.env` (copied from `.env.example`) has one setting:

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | Leave empty. The site then calls `/api` on its own address and the dev server (or nginx) forwards it to the backend on port 4500. Set it only if the API is on another address, for example `https://api.example.com/api` (the backend then needs CORS enabled). |

If the backend listens somewhere else than `localhost:4500`, change the target
in `vite.config.ts` (development) or `BACKEND_URL` (Docker, below).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | development server with live reload (port 5173) |
| `npm run typecheck` | checks the TypeScript without building |
| `npm run build` | checks the types and builds the site into `dist/` |
| `npm run preview` | serves the built site (port 4173), with the same `/api` forwarding |

`start-prod.bat` runs `build` then `preview`.

## Docker (nginx)

The `Dockerfile` builds the site and serves it with nginx. nginx also forwards
`/api` to the backend, so the browser sees a single address.

From the project folder (the one with `docker-compose.yml`):

```
docker compose up --build
```

then open http://localhost:8080. By default the container reaches the backend
running on your machine through `http://host.docker.internal:4500`. To use another
backend, change `BACKEND_URL` in `docker-compose.yml`, for example
`https://api.example.com`.

Without compose:

```
docker build -t orientation-frontend .
docker run -p 8080:80 -e BACKEND_URL=http://host.docker.internal:4500 orientation-frontend
```

The same image can be deployed to any host that runs containers. For a static
host (no nginx), run `npm run build`, upload `dist/`, and make sure every address
falls back to `index.html`.

## Troubleshooting

- **Cannot reach the server / network error:** the backend is not running, or is
  not on port 4500.
- **Blank page after deploying:** the host must return `index.html` for unknown
  addresses (the nginx file does this).
- **Sent back to the login page every time:** the token expired (8 hours) or the
  account was disabled; log in again.
- **`Failed to load url /src/main.tsx` on Windows:** start the server from the
  real folder path, not through a drive alias or junction (for example use
  `C:\...` not `D:\...` if one points to the other).
