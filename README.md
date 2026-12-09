# Car Gun City - VIP (paid) edition

Game + payment server. Players tap the "GET VIP" button, pay through Stripe Checkout,
and the server gives their browser a signed token that unlocks: Aurum VIP Hypercar,
Golden Gun, 2x cash, auto-heal, gold aura and the Gold VIP Suit.
VIP is checked on the server (/api/verify), refunds revoke it automatically.

## Run locally
1. Install Node.js 18+.
2. `npm install`
3. Copy `.env.example` to `.env` and fill it in (Stripe keys from dashboard.stripe.com -> Developers -> API keys; use TEST keys first).
4. `npm start`  ->  open http://localhost:3000
5. Webhook (for refunds): `stripe listen --forward-to localhost:3000/api/webhook` and put the printed `whsec_...` in `.env`.
6. Test payment card: 4242 4242 4242 4242, any future date, any CVC.

## Go live
- Deploy this folder to Render / Railway / Fly.io (Node service, start command `npm start`).
- Set the same variables in the host's dashboard, `BASE_URL` = your https domain, switch to LIVE Stripe keys.
- In Stripe -> Developers -> Webhooks add `https://YOUR-DOMAIN/api/webhook`, event `charge.refunded`, copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
- `vip-db.json` stores purchases: use a persistent disk (or swap for a real database) on your host.

## Before you sell it (important)
- The 6 city photos in the game are not yours: use photos you own or that are licensed for commercial use.
- Car names (Lamborghini, Porsche, Ferrari, Corvette, Mustang, BMW) are trademarks: rename them before charging money.
- Check Stripe's rules for your country and add terms/refund policy pages.
- If you only open `public/index.html` without the server, the game runs in free DEMO mode (VIP button gives VIP for free).
