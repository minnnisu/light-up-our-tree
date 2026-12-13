# The December Plaza

3D Christmas tree decorating prototype inspired by the supplied reference photo.

Run locally:

```sh
cd prototype
npm install
npm run dev -- --host 0.0.0.0 --port 4173
```

Three.js winter village plaza with orbit and zoom, tree and window decorations, gifts, and an ambient brightness control. Responsive desktop and phone layout. The standalone Vite preview supports individual decorating. The Cloudflare build provides one persistent public room.

Build: `cd prototype && npm run build`.

## Public room on Cloudflare

Use Node.js 24 and run these commands from `prototype/` after installing dependencies.

- `npm run dev:cloudflare` builds the shared-room frontend and starts Wrangler locally.
- `npm run test:cloudflare` exercises public room routing, live connection counts, 23 simultaneous editors, reconnects, limits, and SQLite rollback in the local Workers runtime.
- `npm run deploy:cloudflare` deploys the static assets and SQLite-backed Durable Object. Authenticate Wrangler with a Cloudflare Workers Free account that has a `workers.dev` subdomain.

The home page opens the public tree at `/tree`. Select **초대 링크 복사** to invite others. The live count includes each connected browser tab.
