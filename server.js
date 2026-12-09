require('dotenv').config();
const express = require('express'), Stripe = require('stripe'), jwt = require('jsonwebtoken');
const fs = require('fs'), path = require('path');
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const SECRET = process.env.JWT_SECRET, BASE = process.env.BASE_URL || 'http://localhost:3000';
const PRICE = Number(process.env.VIP_PRICE_CENTS || 999);
const DBF = path.join(__dirname, 'vip-db.json');
if (!SECRET) throw new Error('Set JWT_SECRET in .env');
const load = () => { try { return JSON.parse(fs.readFileSync(DBF, 'utf8')); } catch { return {}; } };
const save = (d) => fs.writeFileSync(DBF, JSON.stringify(d));
const app = express();

// Stripe webhook (raw body) - revokes VIP on refund
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  let ev;
  try { ev = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET); }
  catch (e) { return res.status(400).send('bad signature'); }
  if (ev.type === 'charge.refunded') {
    const pi = ev.data.object.payment_intent, db = load();
    for (const sid in db) if (db[sid].pi === pi) db[sid].revoked = true;
    save(db);
  }
  res.json({ received: true });
});

app.use(express.json());
app.get('/api/config', (q, r) => r.json({ price: (PRICE / 100).toFixed(2), currency: 'USD' }));

app.post('/api/checkout', async (q, r) => {
  try {
    const s = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: PRICE, product_data: { name: 'Car Gun City - VIP Pass' } } }],
      success_url: BASE + '/?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: BASE + '/'
    });
    r.json({ url: s.url });
  } catch (e) { console.error(e); r.status(500).json({ error: 'checkout' }); }
});

// After payment: exchange the paid Checkout session for a signed VIP token (one claim per purchase)
app.post('/api/claim', async (q, r) => {
  try {
    const s = await stripe.checkout.sessions.retrieve(String(q.body.session_id));
    if (s.payment_status !== 'paid') return r.status(402).json({ error: 'unpaid' });
    const db = load();
    if (db[s.id] && db[s.id].claimed) return r.status(409).json({ error: 'already claimed' });
    db[s.id] = { pi: s.payment_intent, claimed: true, revoked: false, at: Date.now() };
    save(db);
    r.json({ token: jwt.sign({ vip: true, sid: s.id }, SECRET) });
  } catch (e) { r.status(400).json({ error: 'claim' }); }
});

app.post('/api/verify', (q, r) => {
  try {
    const p = jwt.verify(String(q.body.token), SECRET), rec = load()[p.sid];
    r.json({ vip: !!(rec && !rec.revoked) });
  } catch { r.json({ vip: false }); }
});

app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3000, () => console.log('Car Gun City running on ' + BASE));
