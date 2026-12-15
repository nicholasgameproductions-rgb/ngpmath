# ngpmath

[math.nicholasgp.lol](https://math.nicholasgp.lol/) · [NGP Hub](https://nicholasgp.lol/)

Games. Snow. Occasionally math.

A browser game library with a searchable catalog, favorites, history and appearance settings. Favorites and history can be exported and imported from Settings.

## Development

```sh
npm install
npm run import-games
npm run check
npm run dev
```

The import script refreshes the catalog and optimizes thumbnails. The check script writes `game-audit.json`, identifying missing local files, known unavailable games, external entries and unverified entries. A passing catalog check is not proof that every game plays correctly.

## Deployment

GitHub Actions and Cloudflare Workers handle the site build and deployment. `npm run deploy` runs the checks before Wrangler deploys. The game catalog stays managed in this repository.

The light/dark preference shares a non-sensitive appearance cookie with NGP Hub and Connect. The `/admin/` route opens the protected games section of the NGP administration hub; no admin credentials belong in the static site.

## Third-party games

See [THIRD-PARTY.md](THIRD-PARTY.md) for source and attribution information. Game rights remain with their respective owners.

— nicholasgp
