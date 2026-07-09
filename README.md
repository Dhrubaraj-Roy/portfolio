# Portfolio

My personal developer portfolio. A static front end (HTML/CSS/JS) with a Three.js hero animation and a small canvas game — plus a global leaderboard backed by a serverless function.

**Live:** https://portfolio-ten-sand-4x9ir566qk.vercel.app

## Structure

```
index.html          # markup
assets/css/         # styles
assets/js/          # hero animation + the "Ship It!" game
api/scores.js       # serverless function: GET/POST the top-3 leaderboard
```

## Running it

The page itself is static — open `index.html`, or serve the folder:

```bash
python3 -m http.server
```

The leaderboard needs the serverless function + KV store, so run it with the Vercel CLI to test that part locally:

```bash
vercel dev
```

## Leaderboard

`api/scores.js` keeps the top 3 scores (name + score + date) in a Vercel KV store.
It needs two env vars, which Vercel injects automatically once a KV store is linked
to the project: `KV_REST_API_URL` and `KV_REST_API_TOKEN`.

## Deploying

Hosted on Vercel:

```bash
vercel --prod
```

— Dhrubaraj Roy
