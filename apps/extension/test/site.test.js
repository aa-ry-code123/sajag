import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categorise, isSensitiveHost, isSensitivePage, hasSensitiveInputs, CATEGORIES } from '../lib/site.js';

test('categorise maps hostnames to the fixed small set', () => {
  const cases = {
    'www.youtube.com': 'video', 'm.youtube.com': 'video', 'www.hotstar.com': 'video',
    'www.instagram.com': 'social', 'x.com': 'social', 'www.reddit.com': 'social',
    'www.google.co.in': 'search', 'duckduckgo.com': 'search',
    'www.roblox.com': 'games', 'poki.com': 'games',
    'www.flipkart.com': 'shopping', 'www.amazon.in': 'shopping',
    'www.thehindu.com': 'news', 'indianexpress.com': 'news',
    'en.wikipedia.org': 'education', 'www.khanacademy.org': 'education', 'iitb.ac.in': 'education',
    'example.org': 'other', '': 'other',
  };
  for (const [h, c] of Object.entries(cases)) assert.equal(categorise(h), c, h);
  for (const h of Object.keys(cases)) assert.ok(CATEGORIES.includes(categorise(h)));
});

test('sensitive hosts are skipped', () => {
  for (const h of ['onlinesbi.sbi.bank.in', 'www.hdfcbank.com', 'paytm.com', 'pay.google.com', 'www.phonepe.com',
    'mail.google.com', 'outlook.live.com/mail', 'accounts.google.com', 'login.microsoftonline.com', 'auth.example.com',
    'www.india.gov.in', 'uidai.gov.in', 'shop.example.com/checkout', 'myaadhaar.uidai.gov.in', 'www.irctc.co.in', 'healthify.me'])
    assert.equal(isSensitiveHost(h), true, h);
  for (const h of ['www.youtube.com', 'en.wikipedia.org', 'www.roblox.com', 'news.ycombinator.com'])
    assert.equal(isSensitiveHost(h), false, h);
});

const fakeDoc = (selectors) => ({ querySelector: (s) => (selectors.some((x) => s.includes(x)) ? {} : null) });

test('pages with password, card, OTP or UPI inputs are sensitive', () => {
  assert.equal(hasSensitiveInputs(fakeDoc(['type="password"'])), true);
  assert.equal(hasSensitiveInputs(fakeDoc(['cc-'])), true);
  assert.equal(hasSensitiveInputs(fakeDoc(['otp'])), true);
  assert.equal(hasSensitiveInputs(fakeDoc(['upi'])), true);
  assert.equal(hasSensitiveInputs(fakeDoc([])), false);
  assert.equal(hasSensitiveInputs({ querySelector() { throw new Error('x'); } }), true);
});

test('isSensitivePage: iframes and non-http are always skipped', () => {
  const doc = fakeDoc([]);
  assert.equal(isSensitivePage({ hostname: 'www.youtube.com', doc, isTopFrame: false }), true);
  assert.equal(isSensitivePage({ hostname: 'www.youtube.com', doc, protocol: 'file:' }), true);
  assert.equal(isSensitivePage({ hostname: 'www.youtube.com', doc }), false);
  assert.equal(isSensitivePage({ hostname: 'www.youtube.com', doc: fakeDoc(['type="password"']) }), true);
});
