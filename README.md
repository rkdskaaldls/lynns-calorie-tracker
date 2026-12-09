# Petal

Cute pastel-pink calorie tracker (PWA) for your Galaxy phone.

## Features

- Log food in Korean and/or English
- Calories + optional macros
- Time eaten
- Saved favorite meals
- Barcode lookup (Open Food Facts)
- Nutrition label photo → OpenAI vision
- Export log text to paste into ChatGPT
- Net calories: eaten − burned (enter Samsung Health activity calories)
- JSON backup + optional Google Drive backup

## Run locally

```bash
npm install
npm run dev
```

Open the printed URL on your PC, or on your Galaxy (same Wi‑Fi) using your computer’s LAN IP.

### Install on Galaxy S25

1. Open the site in **Chrome**
2. Menu → **Add to Home screen** / Install app

## OpenAI key

1. Create a key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. In Petal → Settings → paste the key (stored only on your device)

ChatGPT Plus alone is not enough — the app needs an API key.

## Google Drive backup (optional)

1. Google Cloud Console → create OAuth Client ID (Web)
2. Add your site origin (e.g. `http://localhost:5173` or your hosted URL)
3. Paste Client ID in Settings
4. Use Backup / Restore to Drive

## Scripts

- `npm run dev` — development
- `npm run build` — production build
- `npm run preview` — preview production build
