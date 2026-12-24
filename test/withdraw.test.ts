import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { clearWithdrawLimits, parseWithdrawal, withdraw, type Mail } from '../server/withdraw.ts';

const ok = { name: 'Ana', email: 'ana@example.com', order: '#1002', items: '' };
beforeEach(clearWithdrawLimits);

test('sends an acknowledgement with the statement, date and time', async () => {
  const sent: Mail[] = [];
  await withdraw(ok, async (m) => void sent.push(m), new Date('2027-01-08T03:04:05Z'));
  assert.equal(sent[0].to, 'ana@example.com');
  assert.match(sent[0].text, /withdraw from my contract/);
  assert.match(sent[0].text, /Order: #1002/);
  assert.match(sent[0].text, /2027-01-08 03:04 UTC/);
});

test('never reports success if the email cannot be sent', async () => {
  await assert.rejects(withdraw(ok, null, new Date()));
  await assert.rejects(withdraw(ok, async () => { throw new Error('down'); }, new Date()));
});

test('rejects bad details, extra recipients and links', () => {
  for (const bad of [{ name: '' }, { email: 'a@b.co,c@d.co' }, { email: 'nope' }, { order: 'abc' }, { items: 'see https://x.co' }]) {
    assert.throws(() => parseWithdrawal({ ...ok, ...bad }));
  }
  assert.equal(parseWithdrawal({ ...ok, name: 'A\r\nBcc: x' }).name, 'A Bcc: x');
});

test('limits repeat emails to one address', async () => {
  const now = new Date();
  for (let i = 0; i < 3; i += 1) await withdraw(ok, async () => {}, now);
  await assert.rejects(withdraw(ok, async () => {}, now));
});
