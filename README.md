# NGP Math

Game library for math.nicholasgp.lol, maintained by nicholasgp.

## Build and deploy

GitHub Actions imports the upstream game index and checks Cloudflare's free static asset limits. No local multi-gigabyte clone is needed. The workflow deploys only once the repository secrets are configured:

- CLOUDFLARE_API_TOKEN
- CLOUDFLARE_ACCOUNT_ID

Use Cloudflare's Edit Cloudflare Workers token template, restricted to your account and zone. Run the Build and deploy workflow manually after adding the secrets.

## Game sources

The catalog is sourced from [HackerGavin/g](https://github.com/HackerGavin/g). All Eaglercraft entries use NGP Client (WASM and JS) on nicholasgp.lol. External games retain their original provider; availability and embedding depend on the provider.

The upstream catalog contains games with differing copyright and license terms. A public repository is not itself a redistribution license. `approved-games.json` is a list of exact titles or game IDs reviewed for permission to host. It starts empty. Approved assets are downloaded on the runner using a sparse checkout, with original notices preserved. Other archive games link to their original source. If a game exceeds free hosting limits, the check prevents deployment instead of silently publishing a broken file. Game play and remote embedding must be verified in a browser.

For development: npm install; npm run import-games; npm run dev.

NGP branding does not change ownership of third-party games.
