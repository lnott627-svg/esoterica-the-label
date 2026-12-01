import './signup.css';
import { site } from './store.config.ts';

/*
 * Sign-up page. Sends each sign-up straight from the browser to Klaviyo's
 * client "subscriptions" endpoint, which is built to be called from public web
 * pages with the account's public key (never a private key).
 * Docs: https://developers.klaviyo.com/en/reference/create_client_subscription
 */

const KLAVIYO_REVISION = '2026-10-15';

declare global {
  interface Window {
    /** Meta pixel, once it is installed. */
    fbq?: (...args: unknown[]) => void;
  }
}

const form = document.querySelector<HTMLFormElement>('[data-signup-form]')!;
const errorBox = document.querySelector<HTMLElement>('[data-signup-error]')!;
const submit = document.querySelector<HTMLButtonElement>('[data-signup-submit]')!;
const body = document.querySelector<HTMLElement>('[data-signup-body]')!;
const done = document.querySelector<HTMLElement>('[data-signup-done]')!;
const doneTitle = document.querySelector<HTMLElement>('[data-signup-done-title]')!;
const emailInput = form.elements.namedItem('email') as HTMLInputElement;
const phoneInput = form.elements.namedItem('phone') as HTMLInputElement;
const emailConsent = form.elements.namedItem('emailConsent') as HTMLInputElement;
const smsConsent = form.elements.namedItem('smsConsent') as HTMLInputElement;

renderLinks();

if (!site.signup.klaviyoPublicKey || !site.signup.klaviyoListId) {
  console.warn('[esoterica] Sign-up is not connected yet: add the Klaviyo public key and list ID in src/store.config.ts.');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  const email = emailInput.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return showError('Please enter your email address.', emailInput);
  }
  if (!emailConsent.checked) {
    return showError('Tick "email me" so we can let you know when we launch.', emailConsent);
  }

  const phoneRaw = phoneInput.value.trim();
  let phone: string | null = null;
  if (phoneRaw) {
    phone = toAustralianE164(phoneRaw);
    if (!phone) return showError('That mobile number doesn\'t look right. Try 04xx xxx xxx.', phoneInput);
    if (!smsConsent.checked) {
      return showError('Tick "text me" if you\'d like texts, or leave the mobile number blank.', smsConsent);
    }
  } else if (smsConsent.checked) {
    return showError('Add your mobile number so we can text you.', phoneInput);
  }

  const { klaviyoPublicKey, klaviyoListId, source } = site.signup;
  if (!klaviyoPublicKey || !klaviyoListId) {
    return showError(`Sign-up opens very soon. For now, follow ${site.links.instagramHandle} on Instagram.`);
  }

  submit.disabled = true;
  submit.textContent = 'one moment…';
  try {
    try {
      await subscribe({ email, phone, publicKey: klaviyoPublicKey, listId: klaviyoListId, source });
    } catch (error) {
      // Klaviyo turns down the whole sign-up when it can't take SMS consent for
      // a number (for example before SMS is set up for Australia). Never lose
      // the email because of that: save the email on its own.
      if (!phone) throw error;
      console.warn('[esoterica] Klaviyo did not accept the mobile number, saving the email only', error);
      await subscribe({ email, phone: null, publicKey: klaviyoPublicKey, listId: klaviyoListId, source });
    }
    window.fbq?.('track', 'Lead');
    body.hidden = true;
    done.hidden = false;
    doneTitle.focus();
  } catch (error) {
    console.error('[esoterica] Klaviyo sign-up failed', error);
    showError('Something went wrong on our end. Please try again in a minute.');
  } finally {
    submit.disabled = false;
    submit.textContent = 'enter';
  }
});

async function subscribe(input: {
  email: string;
  phone: string | null;
  publicKey: string;
  listId: string;
  source: string;
}): Promise<void> {
  const subscriptions: Record<string, { marketing: { consent: 'SUBSCRIBED' } }> = {
    email: { marketing: { consent: 'SUBSCRIBED' } },
  };
  const attributes: Record<string, unknown> = { email: input.email, subscriptions };
  if (input.phone) {
    attributes.phone_number = input.phone;
    subscriptions.sms = { marketing: { consent: 'SUBSCRIBED' } };
  }

  const response = await fetch(
    `https://a.klaviyo.com/client/subscriptions?company_id=${encodeURIComponent(input.publicKey)}`,
    {
      method: 'POST',
      headers: {
        revision: KLAVIYO_REVISION,
        'content-type': 'application/vnd.api+json',
        accept: 'application/vnd.api+json',
      },
      body: JSON.stringify({
        data: {
          type: 'subscription',
          attributes: {
            custom_source: input.source,
            profile: { data: { type: 'profile', attributes } },
          },
          relationships: { list: { data: { type: 'list', id: input.listId } } },
        },
      }),
    },
  );
  // Klaviyo answers 202 Accepted with an empty body when the sign-up is queued.
  if (!response.ok) throw new Error(`Klaviyo responded ${response.status}: ${await response.text()}`);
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

function showError(message: string, field?: HTMLInputElement) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  if (field) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
  for (const field of [emailInput, phoneInput, emailConsent, smsConsent]) field.removeAttribute('aria-invalid');
}

function renderLinks() {
  const links: { label: string; extra?: string; href: string | null }[] = [
    { label: 'tiktok', href: site.links.tiktok },
    { label: 'instagram', href: site.links.instagram },
    { label: 'the prima top, on depop', extra: ' until the first drop', href: site.links.depop },
  ];
  const list = document.querySelector<HTMLElement>('[data-signup-links]')!;
  for (const link of links) {
    if (!link.href) continue;
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = link.href;
    anchor.textContent = link.label;
    if (link.extra) {
      const extra = document.createElement('span');
      extra.className = 'signup__links-extra';
      extra.textContent = link.extra;
      anchor.append(extra);
    }
    anchor.rel = 'noopener';
    item.append(anchor);
    list.append(item);
  }
}
