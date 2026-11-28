# Ilham Work

Admin dashboard for file management, users, roles, and public share links.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS v4, shadcn/ui
- Biome for linting and formatting
- Axios API client with in-memory access token and refresh cookie rotation

## Screens

- `/login`: sign in
- `/dashboard/file-manager`: folders, files, preview (images, PDF, text, DOCX, XLSX, audio, video), trash, share links
- `/dashboard/users`: user accounts and role assignment
- `/dashboard/roles`: roles and permissions
- `/dashboard/profile`: current account and effective permissions
- `/share/[token]`: public share page with optional password unlock

## Setup

```bash
npm install
npm run dev
```

The development server runs on `http://localhost:3000` unless another port is passed.

Create `.env.local` from `.env.example` and set:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`FILE_SHARE_BASE_URL` in the backend must point to `<NEXT_PUBLIC_APP_URL>/share`, and the backend `CORS_ORIGINS` must include the frontend origin.

## Docker

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com \
  -t ilham-work .
docker run -p 7001:7001 ilham-work
```

The image uses Next.js standalone output and serves on port 7001.

## Validation

```bash
npm run build
npx biome check
```

The repository has pre-existing formatting differences outside the current screens. Check changed files individually when the full check reports unrelated issues.

## License

MIT. See [LICENSE](./LICENSE).
