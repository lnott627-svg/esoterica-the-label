import './popup.css';
import { escapeHtml } from './format.ts';
import { hasJoined, isEmail, rememberJoined, subscribe, toAustralianE164 } from './klaviyo.ts';
import { site } from './store.config.ts';

/* Email and mobile sign-up pop-up. Shows once per visit until the person joins. */

const SEEN_KEY = 'esoterica.popupSeen';

function seenThisVisit(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage blocked: it may show again on the next page.
  }
}

export function initPopup() {
  const { popup, klaviyoPublicKey, klaviyoListId } = site.signup;
  if (!popup.enabled || !klaviyoPublicKey || !klaviyoListId) return;
  if (hasJoined() || seenThisVisit()) return;
  setTimeout(tryOpen, popup.delaySeconds * 1000);
}

function tryOpen() {
  // Never interrupt someone who has the cart open or is typing.
  const typing = document.activeElement?.matches('input:not([type="radio"]):not([type="checkbox"]), textarea');
  if (document.querySelector('dialog[open]') || typing) {
    setTimeout(tryOpen, 3000);
    return;
  }
  open(site.signup.klaviyoPublicKey!, site.signup.klaviyoListId!);
}

function open(publicKey: string, listId: string) {
  const { popup } = site.signup;
  const dialog = document.createElement('dialog');
  dialog.className = 'popup';
  dialog.tabIndex = -1;
  dialog.setAttribute('aria-labelledby', 'popup-title');
  dialog.innerHTML = `
    <div class="popup__panel">
      <button type="button" class="popup__close" data-popup-close aria-label="Close">×</button>
      <span class="brand-mark popup__mark" aria-hidden="true"></span>
      <div data-popup-body>
        <h2 class="popup__title" id="popup-title">${escapeHtml(popup.title)}</h2>
        <p class="popup__text">${escapeHtml(popup.text)}</p>
        <form class="popup__form" novalidate>
          <label class="popup__field">email
            <input class="popup__input" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@email.com" required aria-describedby="popup-error">
          </label>
          <label class="popup__field">mobile (optional)
            <input class="popup__input" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="04xx xxx xxx" aria-describedby="popup-error">
          </label>
          <label class="popup__consent">
            <input type="checkbox" name="smsConsent">
            <span>yes, text me news and new drops</span>
          </label>
          <p class="popup__error" id="popup-error" role="alert" hidden></p>
          <button class="popup__button" type="submit">${escapeHtml(popup.button)}</button>
          <p class="popup__fine">by joining, you agree to get marketing emails from esoterica. unsubscribe any time.</p>
        </form>
      </div>
      <div data-popup-done hidden>
        <h2 class="popup__title" tabindex="-1" data-popup-done-title>${escapeHtml(popup.doneTitle)}</h2>
        <p class="popup__text">${escapeHtml(popup.doneText)}</p>
      </div>
    </div>`;
  document.body.append(dialog);

  const form = dialog.querySelector('form')!;
  const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const email = input('email');
  const phone = input('phone');
  const smsConsent = input('smsConsent');
  const errorBox = dialog.querySelector<HTMLElement>('.popup__error')!;
  const submit = dialog.querySelector<HTMLButtonElement>('.popup__button')!;

  const showError = (message: string, field?: HTMLInputElement) => {
    errorBox.textContent = message;
    errorBox.hidden = false;
    field?.setAttribute('aria-invalid', 'true');
    field?.focus();
  };

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || (e.target as HTMLElement).closest('[data-popup-close]')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('has-modal');
    dialog.remove();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    errorBox.hidden = true;
    for (const field of [email, phone, smsConsent]) field.removeAttribute('aria-invalid');

    const address = email.value.trim();
    if (!isEmail(address)) return showError('please enter your email address.', email);

    let mobile: string | null = null;
    if (phone.value.trim()) {
      mobile = toAustralianE164(phone.value);
      if (!mobile) {
        return showError('that doesn’t look like an australian mobile. try 04xx xxx xxx, or leave it blank.', phone);
      }
      if (!smsConsent.checked) return showError('tick the box if you’d like texts, or leave your mobile blank.', smsConsent);
    } else if (smsConsent.checked) {
      return showError('add your mobile so we can text you.', phone);
    }

    submit.disabled = true;
    submit.textContent = 'one moment…';
    try {
      await subscribe({ email: address, phone: mobile, publicKey, listId, source: popup.source });
      rememberJoined();
      window.fbq?.('track', 'Lead');
      dialog.querySelector<HTMLElement>('[data-popup-body]')!.hidden = true;
      dialog.querySelector<HTMLElement>('[data-popup-done]')!.hidden = false;
      dialog.querySelector<HTMLElement>('[data-popup-done-title]')!.focus();
    } catch (error) {
      console.error('[esoterica] Klaviyo sign-up failed', error);
      showError('something went wrong on our end. please try again in a minute.');
      submit.disabled = false;
      submit.textContent = popup.button;
    }
  });

  markSeen();
  dialog.showModal();
  // Focus the pop-up itself, so phones don't throw the keyboard open.
  dialog.focus();
  document.documentElement.classList.add('has-modal');
}
