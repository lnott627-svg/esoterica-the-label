import './signup.css';
import { isEmail, rememberJoined, subscribe, toAustralianE164 } from './klaviyo.ts';
import { site } from './store.config.ts';

/* Sign-up page. The Klaviyo connection lives in klaviyo.ts. */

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
  if (!isEmail(email)) {
    return showError('Please enter your email address.', emailInput);
  }
  if (!emailConsent.checked) {
    return showError('Tick "email me" so we can let you know about new drops.', emailConsent);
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
    await subscribe({ email, phone, publicKey: klaviyoPublicKey, listId: klaviyoListId, source });
    rememberJoined();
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
    { label: 'shop the prima top', href: './' },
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
