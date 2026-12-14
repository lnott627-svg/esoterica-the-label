import { initSite } from './site.ts';
import * as cart from './cart.ts';
import { CheckoutError, createCheckout } from './shopify.ts';

/*
 * Old checkout address. Checkout now happens on Shopify, so this page sends the
 * cart there straight away, or explains what went wrong.
 */

initSite();

const root = document.querySelector<HTMLElement>('[data-checkout]')!;

async function start(): Promise<void> {
  if (!cart.count()) {
    root.innerHTML = `<h1 class="section-label">Checkout</h1>
      <p>Your cart is empty.</p>
      <p><a class="button" href="./#shop">Back to the shop</a></p>`;
    return;
  }
  root.innerHTML = `<h1 class="section-label">Checkout</h1><p>Opening checkout…</p>`;
  try {
    window.location.replace(await createCheckout());
  } catch (e) {
    const message = e instanceof CheckoutError ? e.message : 'Checkout couldn’t start. Please try again.';
    root.innerHTML = `<h1 class="section-label">Checkout</h1>
      <p class="field-error" role="alert"></p>
      <p><a class="button" href="./#shop">Back to the shop</a></p>`;
    root.querySelector('.field-error')!.textContent = message;
  }
}

void start();
