# ngpmath

[math.nicholasgp.lol](https://math.nicholasgp.lol/)

Games. Snow. Occasionally math.

```sh
npm install
npm run import-games
npm run check
npm run dev
```

Pushes to main build and deploy through GitHub Actions.

Library export/import is available in Settings; imports merge favorites and history. `npm run check` also writes `game-audit.json` with known unavailable, external, missing local and unverified entries. The existing import-time HTTP/frame-header audit remains in place. The report does not claim remote games actually run. Light/dark choices share a non-sensitive appearance cookie with NGP.lol and Connect.

`/admin/` redirects to the games section of the existing token-protected NGP administration hub. Catalog changes remain repository-managed; no credentials are stored in the static site.
