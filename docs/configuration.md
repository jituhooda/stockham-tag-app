# Configuration

Everything is bundled into the web app at build time.

## `config/` (checked in, validated by `config/config.schema.json`)

| File | Contents |
| --- | --- |
| `app.config.json` | name, version (shown in the menu footer as "<companyName> Tag Mgmt · Version …"; bump it before each push), default divisions, editable statuses |
| `branding.config.json` | company name, titles, colours |
| `features.config.json` | switches; parts without a known eMachine API stay `false` |
| `integrations.config.json` | eMachine paths, **all read queries**, and the fields each table write may send |

Only flip a feature switch once its eMachine call is implemented and tested.

Ask Me posts to the same-origin `/api/integrations/<askMe.integration>` proxy with
`{ path: askMe.path, method: "POST", json_body: { question } }`; it does not send
the eMachine token. In studio deployments the studio serves that proxy. It stays
same-origin because the prediction service rejects the `Origin: null` that sandboxed
studio frames send. `askMe.path` must be a chatflow on the server the studio's
integration targets. `npm run dev` / `preview` provide a local stand-in that accepts
only `askMe.path` and forwards it to `askMe.devTarget` + `askMe.devPath`. The
Docker/nginx image has no such proxy.

## Build-time variables (`frontend/.env.local`, Docker build args)

| Variable | Default | |
| --- | --- | --- |
| `VITE_EMACHINE_WRITES` | `false` | **Saving to eMachine.** Off = Save logs requests and sends nothing |
| `VITE_EMACHINE_BASE_URL` | `emachine.baseUrl` (`https://emachine.instantar.io`) | where the browser calls eMachine. It is called directly and is fixed; nothing is proxied through the app's own host |
| `VITE_EMACHINE_TOKEN` | empty | built-in token for every user (visible to anyone who loads the site); empty = users paste their own |
| `VITE_KEYCLOAK_ISSUER` / `VITE_KEYCLOAK_CLIENT_ID` | from `auth` in `config/integrations.config.json` | Keycloak realm URL and client used by **Sign in** (see below) |
| `EMACHINE_PROXY_TARGET` | `https://emachine.instantar.io` | where `npm run dev` / `preview` forward `/datamodel` |

Root `.env` (docker compose / scripts): `WEB_PORT`, `APP_VERSION`, `VITE_EMACHINE_WRITES`.

## Keycloak sign-in

The sign-in screen sends users to Keycloak (`auth.issuer`, client `auth.clientId` in
`config/integrations.config.json`) using the authorization-code flow with PKCE, and Logout ends the Keycloak
session with the refresh token. In Keycloak (realm `Stockham`, client `emachine`) set:

- **Valid redirect URIs**: one entry for every address the app is served from, e.g.
  `https://stockham-tag-app-20290.netlify.app/*`, `https://aziro.ngrok.app/*`, `http://localhost:5190/*`
  (the app redirects back to `<origin>/`).
- **Web origins**: the same origins (or `+`), so the browser may call the token and logout endpoints.
- **Standard flow** on, **Client authentication** off (public client), **PKCE method** `S256`.
- Keep `offline_access` out of `auth.scope`: offline refresh tokens never expire.

## On the device

Stored in the browser's localStorage: the access token (if pasted), the chosen
employee / divisions, and remembered approver names per customer.
