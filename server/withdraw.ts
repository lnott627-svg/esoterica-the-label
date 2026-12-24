import { OrderError } from '../src/domain.ts';
import { site } from '../src/store.config.ts';

/*
 * The "withdraw from contract" form for UK and EU orders. EU rules (Directive 2011/83/EU,
 * Article 11a) need an automatic acknowledgement with what was sent and when, so the form
 * only reports success once that email has gone out. The shop gets a blind copy.
 */

export type Withdrawal = { name: string; email: string; order: string; items: string };
export type Mail = { to: string; bcc: string; replyTo: string; subject: string; text: string };
export type SendMail = (mail: Mail) => Promise<void>;

const HOUR = 60 * 60_000;
const PER_ADDRESS = 3;
const PER_HOUR = 30;
let recent: { at: number; email: string }[] = [];

export function clearWithdrawLimits(): void {
  recent = [];
}

function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // One line only, no links: these words are repeated in an email.
  return value
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function parseWithdrawal(body: Record<string, unknown>): Withdrawal {
  const name = clean(body.name, 80);
  const email = clean(body.email, 200);
  const order = clean(body.order, 20);
  const items = clean(body.items, 200);
  if (!name) throw new OrderError('invalid', 'Please enter your name.');
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) throw new OrderError('invalid', 'Please enter a valid email address.');
  if (!/^#?[A-Za-z0-9-]*\d[A-Za-z0-9-]*$/.test(order)) throw new OrderError('invalid', 'Please enter your order number, like #1001.');
  if ([name, items].some((text) => /https?:|www\.|\/\//i.test(text))) throw new OrderError('invalid', 'Please remove any links.');
  return { name, email, order, items };
}

export function acknowledgement(input: Withdrawal, at: Date): Mail {
  const when = `${at.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  const shop = site.links.contactEmail;
  return {
    to: input.email,
    bcc: shop,
    replyTo: shop,
    subject: `We've received your withdrawal for order ${input.order}`,
    text: [
      `Hi ${input.name},`,
      '',
      'This confirms we received your request to withdraw from your order. Please keep this email.',
      '',
      'What you sent us:',
      'I want to withdraw from my contract for this order.',
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      `Order: ${input.order}`,
      `Items: ${input.items || 'the whole order'}`,
      `Received: ${when}`,
      '',
      "We'll check your order and email you the return address. Please send your piece back within 14 days of this request.",
      '',
      `Didn't send this? Reply to this email or write to ${shop}.`,
      '',
      'esoterica the label',
    ].join('\n'),
  };
}

export async function withdraw(body: Record<string, unknown>, send: SendMail | null, now: Date): Promise<{ receivedAt: string }> {
  const input = parseWithdrawal(body);
  if (!send) throw new OrderError('payments', 'The form can’t send right now.');
  const time = now.getTime();
  recent = recent.filter((r) => r.at > time - HOUR);
  const email = input.email.toLowerCase();
  if (recent.length >= PER_HOUR || recent.filter((r) => r.email === email).length >= PER_ADDRESS) {
    throw new OrderError('payments', 'The form is busy right now.');
  }
  recent.push({ at: time, email });
  await send(acknowledgement(input, now));
  return { receivedAt: now.toISOString() };
}

/** Sends through Resend, using the same settings as the order emails. Null until they're set. */
export function createMailer(): SendMail | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_FROM_EMAIL;
  if (!apiKey || !from) return null;
  return async (mail) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [mail.to],
        bcc: [mail.bcc],
        reply_to: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
      }),
    });
    if (!response.ok) throw new Error(`Mail provider returned ${response.status}`);
  };
}
