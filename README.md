# The December Room

3D Christmas tree decorating prototype inspired by the supplied reference photo.

Run locally:

```sh
cd prototype
npm install
npm run dev -- --host 0.0.0.0 --port 4173
```

Three.js room with orbit/zoom, pearl/silver/gold ornaments, name and message entry, lighting switch, and PNG scene export. Responsive desktop and phone layout. The standalone Vite preview supports individual decorating. The Cloudflare build also supports persistent shared rooms.

Build: `cd prototype && npm run build`.

## Shared rooms on Cloudflare

Use Node.js 24 and run these commands from `prototype/` after installing dependencies.

- `npm run dev:cloudflare` builds the shared-room frontend and starts Wrangler locally.
- `npm run test:cloudflare` exercises 20 simultaneous editors, reconnects, room isolation, limits, and SQLite rollback in the local Workers runtime.
- `npm run deploy:cloudflare` deploys the static assets and SQLite-backed Durable Object. Authenticate Wrangler with a Cloudflare Workers Free account that has a `workers.dev` subdomain.

Select **함께 꾸미기** to open a fresh tree, then **초대 링크 복사** to invite others. Anyone with the room link can edit it.
