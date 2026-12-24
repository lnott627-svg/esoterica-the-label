import assert from 'node:assert/strict';
import { test } from 'node:test';
import { subscribe, subscriptionBody, toAustralianE164 } from '../src/klaviyo.ts';

const base = { email: 'a@example.com', publicKey: 'k', listId: 'L', source: 'pop-up' };

test('email-only sign-ups carry no phone number or text consent', () => {
  const { attributes } = subscriptionBody({ ...base, phone: null }).data.attributes.profile.data;
  assert.deepEqual(attributes, {
    email: 'a@example.com',
    subscriptions: { email: { marketing: { consent: 'SUBSCRIBED' } } },
  });
});

test('a mobile adds text consent and a backup copy of the number', () => {
  const body = subscriptionBody({ ...base, phone: '+61412345678' }, new Date(0));
  const attributes = body.data.attributes.profile.data.attributes as Record<string, any>;
  assert.equal(attributes.phone_number, '+61412345678');
  assert.equal(attributes.subscriptions.sms.marketing.consent, 'SUBSCRIBED');
  assert.equal(attributes.properties['Mobile for texts'], '+61412345678');
  assert.equal(body.data.relationships.list.data.id, 'L');
});

test('australian mobiles are normalised and anything else is refused', () => {
  for (const n of ['0412 345 678', '412345678', '61412345678', '+61 412 345 678']) {
    assert.equal(toAustralianE164(n), '+61412345678');
  }
  for (const n of ['07 3000 0000', '12345', '+44 7700 900000']) assert.equal(toAustralianE164(n), null);
});

test('the email is still saved when Klaviyo refuses the mobile', async (t) => {
  const bodies: any[] = [];
  t.mock.method(globalThis, 'fetch', async (_url: unknown, init: RequestInit) => {
    const attributes = JSON.parse(String(init.body)).data.attributes.profile.data.attributes;
    bodies.push(attributes);
    return new Response(null, { status: attributes.phone_number ? 400 : 202 });
  });
  t.mock.method(console, 'warn', () => {});
  await subscribe({ ...base, phone: '+61412345678' });
  assert.equal(bodies.length, 2);
  assert.equal(bodies[1].email, 'a@example.com');
  assert.equal(bodies[1].subscriptions.sms, undefined);
  assert.equal(bodies[1].properties['Mobile for texts'], '+61412345678');
});
