# matana

matana is a small Secret Santa web app in German and English. It picks a supported language from your browser preferences and remembers your choice if you switch languages. Create a round, set a gift budget, add at least three participants, and run the draw. Each participant gets a private link to their assigned recipient and can add their own gift ideas. The admin link grants access to manage the round. Save it somewhere private.

## Docker Compose

On a fresh checkout, copy the example to a local Compose file, then start the app from the repository directory.

```bash
cp compose.example.yaml compose.yaml
mkdir -p data
docker compose up --build -d
```

Open [http://localhost:3000](http://localhost:3000). Stop the app with `docker compose down`.

Edit `compose.yaml` for your deployment. Git ignores this local file.

## Docker

To run matana with Docker directly, use the same repository directory.

```bash
mkdir -p data
docker build -t matana .
docker run -d --rm --name matana \
  --publish 127.0.0.1:3000:3000 \
  --env ORIGIN=http://localhost:3000 \
  --mount "type=bind,source=$PWD/data,target=/data" \
  --read-only --cap-drop=ALL --security-opt=no-new-privileges:true \
  --cpus=1 --memory=512m --pids-limit=128 --log-driver=local \
  matana
```

Open [http://localhost:3000](http://localhost:3000). Stop the app with `docker stop matana`.

## Storage and reverse proxy

Both methods store SQLite at `data/matana.sqlite` on the host. On Linux, ensure the container user (`1000:1000`) can write to `data/`. For a fresh directory, use `sudo install -d -m 0750 -o 1000 -g 1000 data` if needed.

Behind a reverse proxy, set `MATANA_PUBLIC_URL=https://wichteln.example.org` in the `.env` next to `compose.yaml`. With plain Docker, set `ORIGIN` to the public HTTPS address instead. matana uses that address for admin and participant links. A proxy running on the host forwards to `http://127.0.0.1:3000`. A proxy on the same Compose network can forward to `http://app:3000`.

## Request and storage limits

Set these variables in the `.env` file next to `compose.yaml` to override the Compose defaults.

| Variable | Default | Scope |
| --- | --- | --- |
| `MATANA_ROUND_LIMIT` | `1000` | Total stored rounds |
| `MATANA_PARTICIPANT_LIMIT` | `100` | Participants per round |
| `BODY_SIZE_LIMIT` | `64K` | HTTP request body size |

Set either count limit to `0` to remove that cap. To remove both caps while keeping the request body limit, use this configuration.

```dotenv
MATANA_ROUND_LIMIT=0
MATANA_PARTICIPANT_LIMIT=0
BODY_SIZE_LIMIT=64K
```

Existing rounds stay available when capacity is reached. Gift ideas are limited to 2,000 characters per entry. A smaller request body limit at the reverse proxy still applies.

For public deployments, rate-limit `POST /` at the reverse proxy to slow down automated round creation. Apply a request body limit at the proxy as well so oversized requests are rejected before reaching the app.

## Server administration

Run these commands from the Compose directory as a server administrator. Use the round ID from the list for the following commands.

```bash
docker compose exec -T app node scripts/admin.mjs sessions list
docker compose exec -T app node scripts/admin.mjs sessions show ROUND_ID
docker compose exec -T app node scripts/admin.mjs sessions delete ROUND_ID --yes
```

The commands print JSON. The list includes each round's ID, name, budget in cents, exchange date, draw timestamp in Unix milliseconds (or `null` before the draw), and participant count. The details include participant names and exclusions. Deleting a round permanently removes its participants, gift ideas, exclusions and assignments, and invalidates its links.

For a local installation, run the same `node scripts/admin.mjs` commands from the repository directory. Set `DATABASE_PATH` if the database is stored somewhere other than `data/matana.sqlite`. Start matana once to initialize or upgrade the database before using the CLI.

## Tests

With Node.js 24 or later, run `npm ci` and `npm test`. The test command builds the app and runs integration tests against the built SvelteKit routes with temporary SQLite databases. The tests cover round creation, admin and ticket links, draws and exclusions, gift ideas, storage limits, language switching, and upgrades from legacy data. They require no browser or running server.

## License

Copyright © 2026 Kavod'or.

matana is licensed under the [GNU Affero General Public License, version 3](LICENSE) (`AGPL-3.0-only`). If you run a modified version for others over a network, offer those users access to the corresponding source of that version as described in section 13 of the license.

The footer links to [the matana repository](https://github.com/kavod-or/matana) by default. Set `MATANA_SOURCE_URL` in your Compose `.env` or pass it to the Docker container to link to the corresponding source for your deployment. Make sure users of the app can download the source at that address.
