# WixAssist Mini App

Frontend for the existing WixAssist `miniapp_api.py`, using the Telekit UI component library.

## Included
- Home, Shop, Premium, Profile, More/Settings and Notifications screens
- Telegram theme variables and safe-area layout
- Telekit components (`titleBar`, `section`, `row`, `hero`, `mount`, `delegate`)
- Telegram `initData` sent as `Authorization: tma <initData>`
- Existing API endpoints only; no bot token in frontend

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## API address
By default the frontend calls the same origin. If the API is hosted separately, set this before the app loads:
```js
window.WIXASSIST_API_BASE = "https://YOUR-HTTPS-API-HOST";
```
Edit the included `config.js`; it is loaded before `/src/app.js`.

The API must have `MINIAPP_ORIGIN` set to the exact deployed frontend origin. Keep `BOT_TOKEN` only on the backend.

## Existing backend contract
- `GET /api/me`
- `POST /api/bonus`
- `POST /api/shop/buy` with `{ "id": "..." }`
- `POST /api/premium/buy` with `{ "plan": "..." }`
- `POST /api/settings`
- `GET /api/notifications`
- `POST /api/notifications/read`
- `POST /api/notifications/clear`

The frontend does not alter the SQLite schema or the Telegram bot.
