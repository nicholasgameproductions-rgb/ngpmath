# ngpmath

[math.nicholasgp.lol](https://math.nicholasgp.lol/) · [NGP Hub](https://nicholasgp.lol/)

Games. Snow. Occasionally math.

## Build a Play later queue

1. Use **Play later** on any playable game. Open the list from the sidebar.
2. Use the arrows beneath a game to move it earlier or later. The numbers show its place in the full queue, even when you search.
3. Open a game and choose **Play next** to follow your order. Removing a game gives you a short window to undo the change.

The queue syncs across tabs in the same browser. To move to another browser, export your library in **Settings** and import it there. Imports merge favorites, recent games and Play later entries with the existing library.

For a quick launch, type an exact game title and press **Enter**. Press **↓** to browse matches.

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

The optional [Unity integration guide](unity/README.md) covers the Snow Rider scene component. See [THIRD-PARTY.md](THIRD-PARTY.md) for source and attribution information. Game rights remain with their respective owners.

— nicholasgp
