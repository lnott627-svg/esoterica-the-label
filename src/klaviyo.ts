/*
 * Sends sign-ups straight from the browser to Klaviyo's client "subscriptions"
 * endpoint, which is built to be called from public web pages with the account's
 * public key (never a private key). Used by the sign-up page and the pop-up.
 * Docs: https://developers.klaviyo.com/en/reference/create_client_subscription
 */

const KLAVIYO_REVISION = '2026-10-15';
const JOINED_KEY = 'esoterica.joinedList';

declare global {
  interface Window {
    /** Meta pixel, once it is installed. */
    fbq?: (...args: unknown[]) => void;
  }
}

export interface SignupInput {
  email: string;
  /** +614xxxxxxxx, only when the person has agreed to texts. */
  phone: string | null;
  publicKey: string;
  listId: string;
  source: string;
}

export function subscriptionBody(input: SignupInput, now = new Date()) {
  const subscriptions: Record<string, { marketing: { consent: 'SUBSCRIBED' } }> = {
    email: { marketing: { consent: 'SUBSCRIBED' } },
  };
  const attributes: Record<string, unknown> = { email: input.email, subscriptions };
  if (input.phone) {
    attributes.phone_number = input.phone;
    subscriptions.sms = { marketing: { consent: 'SUBSCRIBED' } };
    // Klaviyo drops phone numbers until a texting number is set up in the account.
    // Keeping a copy on the profile means those numbers aren't lost.
    attributes.properties = {
      'Mobile for texts': input.phone,
      'Agreed to texts at': now.toISOString(),
    };
  }
  return {
    data: {
      type: 'subscription',
      attributes: {
        custom_source: input.source,
        profile: { data: { type: 'profile', attributes } },
      },
      relationships: { list: { data: { type: 'list', id: input.listId } } },
    },
  };
}

export async function subscribe(input: SignupInput): Promise<void> {
  const response = await fetch(
    `https://a.klaviyo.com/client/subscriptions?company_id=${encodeURIComponent(input.publicKey)}`,
    {
      method: 'POST',
      headers: {
        revision: KLAVIYO_REVISION,
        'content-type': 'application/vnd.api+json',
        accept: 'application/vnd.api+json',
      },
      body: JSON.stringify(subscriptionBody(input)),
    },
  );
  // Klaviyo answers 202 Accepted with an empty body when the sign-up is queued.
  if (!response.ok) throw new Error(`Klaviyo responded ${response.status}: ${await response.text()}`);
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Accepts 04xx xxx xxx, 4xx xxx xxx, 614xx… or +614xx… and returns +614xxxxxxxx. */
export function toAustralianE164(raw: string): string | null {
  const digits = raw.replace(/[\s\-().]/g, '');
  let national: string;
  if (/^\+61\d{9}$/.test(digits)) national = digits.slice(3);
  else if (/^61\d{9}$/.test(digits)) national = digits.slice(2);
  else if (/^0\d{9}$/.test(digits)) national = digits.slice(1);
  else if (/^4\d{8}$/.test(digits)) national = digits;
  else return null;
  return national.startsWith('4') ? `+61${national}` : null;
}

/** Remembers on this device that the person has joined, so the pop-up stays away. */
export function rememberJoined() {
  try {
    localStorage.setItem(JOINED_KEY, '1');
  } catch {
    // Private browsing can block storage. The sign-up itself still worked.
  }
}

export function hasJoined(): boolean {
  try {
    return localStorage.getItem(JOINED_KEY) === '1';
  } catch {
    return false;
  }
}
