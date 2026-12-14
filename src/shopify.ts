import { site, type Product } from './store.config.ts';
import * as cart from './cart.ts';

/*
 * Shopify Storefront API: finds the Shopify variant for each colour and size,
 * creates a Shopify cart and sends the shopper to Shopify's checkout. Payment,
 * shipping, stock and order emails are all handled by Shopify.
 * Docs: https://shopify.dev/docs/api/storefront
 */

export type ShopifyVariant = {
  id: string;
  availableForSale: boolean;
  options: { name: string; value: string }[];
};

export class CheckoutError extends Error {}

const STORED_CART_KEY = 'esoterica.shopifyCart.v1';

async function storefront<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const { storeDomain, storefrontToken, apiVersion } = site.shopify;
  let response: Response;
  try {
    response = await fetch(`https://${storeDomain}/api/${apiVersion}/graphql.json`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-shopify-storefront-access-token': storefrontToken,
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new CheckoutError('We couldn’t reach checkout. Check your connection and try again.');
  }
  const json = (await response.json().catch(() => null)) as { data?: T; errors?: { message: string }[] } | null;
  if (!response.ok || !json?.data || json.errors?.length) {
    console.error('[esoterica] Shopify Storefront API error', response.status, json?.errors);
    throw new CheckoutError('Checkout isn’t available right now. Please try again in a moment.');
  }
  return json.data;
}

const PRODUCT_QUERY = `query Product($handle: String!) {
  product(handle: $handle) {
    variants(first: 100) {
      nodes { id availableForSale selectedOptions { name value } }
    }
  }
}`;

const variantCache = new Map<string, Promise<ShopifyVariant[] | null>>();

/** The product's Shopify variants, or null if Shopify doesn't show the product (draft or not published to Headless). */
export function loadVariants(product: Product): Promise<ShopifyVariant[] | null> {
  let pending = variantCache.get(product.shopifyHandle);
  if (!pending) {
    pending = storefront<{
      product: { variants: { nodes: { id: string; availableForSale: boolean; selectedOptions: { name: string; value: string }[] }[] } } | null;
    }>(PRODUCT_QUERY, { handle: product.shopifyHandle }).then((data) =>
      data.product
        ? data.product.variants.nodes.map((v) => ({ id: v.id, availableForSale: v.availableForSale, options: v.selectedOptions }))
        : null,
    );
    pending.catch(() => variantCache.delete(product.shopifyHandle));
    variantCache.set(product.shopifyHandle, pending);
  }
  return pending;
}

/** True if a Shopify option value is this size, e.g. "S" or "S (AU 6–8)". */
function sameSize(value: string, size: string): boolean {
  const v = value.trim().toLowerCase();
  const s = size.toLowerCase();
  return v === s || v.startsWith(`${s} `) || v.startsWith(`${s}(`);
}

/**
 * Matches the site's colour and size to a Shopify variant. A colour option is only
 * checked if the Shopify product has one, so a single-colour product works without it.
 */
export function findVariant(product: Product, colourId: string, size: string, variants: ShopifyVariant[]): ShopifyVariant | undefined {
  const colourName = product.colours.find((c) => c.id === colourId)?.name.toLowerCase();
  return variants.find((variant) =>
    variant.options.every((option) => {
      const name = option.name.toLowerCase();
      if (name === 'size') return sameSize(option.value, size);
      if (name === 'colour' || name === 'color') return option.value.trim().toLowerCase() === colourName;
      return true;
    }) && variant.options.some((option) => option.name.toLowerCase() === 'size'),
  );
}

const CART_CREATE = `mutation CartCreate($input: CartInput!) {
  cartCreate(input: $input) {
    cart { id checkoutUrl totalQuantity }
    userErrors { field message }
  }
}`;

/** Creates a Shopify cart from the site cart and returns Shopify's checkout address. */
export async function createCheckout(): Promise<string> {
  const lines = cart.getLines();
  if (!lines.length) throw new CheckoutError('Your cart is empty.');

  const cartLines = [];
  for (const line of lines) {
    const product = cart.findProduct(line.productId);
    if (!product) throw new CheckoutError('One of the pieces in your cart is no longer in the shop. Please remove it and try again.');
    const variants = await loadVariants(product);
    if (!variants) throw new CheckoutError(`${product.name} isn’t available to buy just yet.`);
    const variant = findVariant(product, line.colourId, line.size, variants);
    const label = `${product.name}, size ${sizeLabel(product, line.size)}`;
    if (!variant) throw new CheckoutError(`${label} isn’t available to buy just yet.`);
    if (!variant.availableForSale) throw new CheckoutError(`${label} has sold out. Please remove it or choose another size.`);
    cartLines.push({
      merchandiseId: variant.id,
      quantity: line.quantity,
      attributes: cart.toOrderLine(line).attributes,
    });
  }

  const requested = cartLines.reduce((n, l) => n + l.quantity, 0);
  const data = await storefront<{
    cartCreate: { cart: { id: string; checkoutUrl: string; totalQuantity: number } | null; userErrors: { message: string }[] };
  }>(CART_CREATE, { input: { lines: cartLines } });

  const created = data.cartCreate.cart;
  if (!created || data.cartCreate.userErrors.length) {
    console.error('[esoterica] cartCreate errors', data.cartCreate.userErrors);
    throw new CheckoutError(
      data.cartCreate.userErrors[0]?.message
        ? `Checkout couldn’t start: ${data.cartCreate.userErrors[0].message}`
        : 'Checkout couldn’t start. Please try again.',
    );
  }
  if (created.totalQuantity < requested) {
    throw new CheckoutError('There aren’t enough left of one of your pieces. Please lower the quantity and try again.');
  }
  try {
    localStorage.setItem(STORED_CART_KEY, created.id);
  } catch {}
  return created.checkoutUrl;
}

const CART_QUERY = `query Cart($id: ID!) { cart(id: $id) { id } }`;

/**
 * Shopify stops returning a cart once its order is placed. If the cart we sent to
 * checkout has gone, the order went through, so the site cart is emptied.
 */
export async function clearCartIfOrdered(): Promise<void> {
  let id: string | null = null;
  try {
    id = localStorage.getItem(STORED_CART_KEY);
  } catch {}
  if (!id) return;
  try {
    const data = await storefront<{ cart: { id: string } | null }>(CART_QUERY, { id });
    if (!data.cart) {
      localStorage.removeItem(STORED_CART_KEY);
      cart.clear();
    }
  } catch {
    // Leave the cart as it is if Shopify can't be reached.
  }
}

export function sizeLabel(product: Product, size: string): string {
  return product.sizeLabels?.[size] ?? size;
}
