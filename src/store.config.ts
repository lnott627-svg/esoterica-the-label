/*
 * esoterica — store configuration.
 *
 * This is the one file to edit for product, policy and link information.
 * Anything set to `null` is treated as "not yet supplied": the site shows a
 * visible "To supply" marker in its place and lists it in the browser console
 * (see `listMissingInfo` at the bottom of this file).
 *
 * Image `src` values are filenames inside `esoterica top photos/` or
 * `brand assets - web photos/`. After changing images, run `npm run images`.
 */

export type Money = { amount: number; currency: 'AUD' };

export type ImageRef = {
  /** Path relative to the project root. */
  src: string;
  alt: string;
  /** CSS object-position for crops, e.g. '50% 30%'. */
  focus?: string;
  /** Optional crop in fractions of the original (applied before resizing). */
  crop?: { left: number; top: number; width: number; height: number };
};

export type ColourStatus = 'available' | 'planned';

export type Colour = {
  id: string;
  name: string;
  /** Swatch fill shown next to the colour name. */
  swatch: string;
  status: ColourStatus;
  /** Empty array = no real photograph supplied yet. Never substitute another colour's photos. */
  images: ImageRef[];
};

export type SizeMeasurements = Record<string, string | null>;

export type Product = {
  id: string;
  name: string;
  /** Mark `true` once the name is final. */
  nameConfirmed: boolean;
  price: Money | null;
  colours: Colour[];
  sizes: string[] | null;
  /** How each size is shown to shoppers, e.g. { S: 'S (AU 6–8)' }. Falls back to the size code. */
  sizeLabels?: Record<string, string>;
  /**
   * The product's handle in Shopify (the end of its Shopify URL). Checkout uses it to
   * find the matching Shopify variant for each colour and size.
   */
  shopifyHandle: string;
  /**
   * Size guide. Columns are measurement names (e.g. 'Chest, flat (cm)');
   * rows are sizes. `null` values render as "To supply".
   */
  sizeGuide: {
    columns: string[] | null;
    rows: Record<string, SizeMeasurements> | null;
    note: string | null;
  };
  /**
   * How many of each colour and size can be in progress at once
   * (open checkouts, plus paid orders that are not yet fulfilled).
   * This is making capacity for a one-person studio, not warehouse stock.
   */
  capacity: Record<string, Record<string, number>> | null;
  /** Warehouse stock. Leave null while garments are made to order. */
  inventory: Record<string, Record<string, number>> | null;
  details: string[] | null;
  fit: string[] | null;
  care: string[] | null;
};

const ROCK = 'esoterica top photos';

export const products: Product[] = [
  {
    id: 'prima-top',
    name: 'Prima Top',
    nameConfirmed: true,
    price: { amount: 110, currency: 'AUD' },
    shopifyHandle: 'prima-top',
    colours: [
      {
        id: 'green',
        name: 'Green',
        swatch: '#5b5e45', // approximate; adjust to match the fabric
        status: 'available',
        // Provisional rock-face portraits; to be replaced with white-background footage.
        images: [
          { src: `${ROCK}/DSC05261 2.JPG`, alt: 'Prima Top in Green, worn with jeans, front view against a rock face', focus: '50% 30%' },
          { src: `${ROCK}/DSC05274.JPG`, alt: 'Prima Top in Green, front view with the halter neck tied', focus: '50% 30%' },
          { src: `${ROCK}/DSC05277.JPG`, alt: 'Prima Top in Green, side view showing the laced side', focus: '50% 40%' },
          { src: `${ROCK}/DSC05283.JPG`, alt: 'Prima Top in Green, back view showing the open back', focus: '50% 40%' },
          { src: `${ROCK}/DSC05284.JPG`, alt: 'Prima Top in Green, back view while climbing', focus: '50% 40%' },
          { src: `${ROCK}/DSC05296.JPG`, alt: 'Prima Top in Green, three-quarter back view', focus: '50% 40%' },
          { src: `${ROCK}/DSC05363.JPG`, alt: 'Prima Top in Green, close view of the neckline', focus: '50% 30%' },
        ],
      },
    ],
    sizes: ['S', 'M', 'L'],
    sizeLabels: { S: 'S (AU 6–8)', M: 'M (AU 10–12)', L: 'L (AU 14–16)' },
    sizeGuide: {
      columns: null, // e.g. ['Chest, flat (cm)', 'Length from neck (cm)']
      rows: null, // e.g. { S: { 'Chest, flat (cm)': '38', ... }, ... }
      note: 'S fits AU 6–8, M fits AU 10–12 and L fits AU 14–16. The side lacing adjusts, so each size covers two.',
    },
    // Only used by the old Stripe checkout. Stock now lives in Shopify.
    capacity: {
      green: { S: 4, M: 4, L: 4 },
    },
    inventory: null,
    details: [
      'Faux suede halter with an open back and long ties.',
      'Gathered bust, knotted halter straps and a long neck tie.',
      'One side is hand-laced so you can adjust the fit.',
      'Every edge is folded over and finished clean.',
      'Main: 95% polyester, 5% elastane stretch faux suede.',
      'Lacing: tan wax cord.',
      'Cut, sewn and laced by hand in Brisbane, Australia.',
    ],
    fit: [
      'S fits AU 6–8, M fits AU 10–12 and L fits AU 14–16.',
      'The laced side adjusts, so you can wear it snug or a little looser.',
      'Lilli wears size S.',
    ],
    care: [
      'Hand wash cold, separately.',
      'Unlace the cord before washing.',
      'Dry flat in the shade.',
      'Don’t bleach, tumble dry, iron or dry clean.',
    ],
  },
];

export const site = {
  name: 'esoterica',
  hero: {
    desktop: {
      src: `${ROCK}/DSC05265 2.JPG`,
      alt: 'Model climbing a rock face in the Prima Top, seen from behind, with the coast below',
      focus: '55% 50%',
    } satisfies ImageRef,
    mobile: {
      src: `${ROCK}/aperol-side.jpg`,
      alt: 'Side view of the Prima Top in Green on a balcony, laced detail along the torso, with jeans and an Aperol spritz on the table',
      focus: '50% 45%',
      crop: { left: 0.18, top: 0, width: 0.5, height: 1 },
    } satisfies ImageRef,
  },
  about: {
    image: {
      src: 'brand assets - web photos/f4535fa6-b9e0-49a2-938c-e67fd8241075.png',
      alt: 'The word esoterica tattooed inside a lower lip',
      focus: '50% 50%',
    } satisfies ImageRef,
    definition: {
      word: 'esoteric',
      pronunciation: '/ˌiːsə(ʊ)ˈtɛrɪk/',
      meaning:
        'something intended for or understood by only a small, specialised group of people who have special knowledge',
    },
    body: null as string | null,
  },
  links: {
    contact: 'contact.html' as string | null,
    /** Enquiries from the contact page are addressed here. */
    contactEmail: 'hello@esotericathelabel.com.au',
    instagram: 'https://www.instagram.com/esotericathelabel?utm_source=ig_web_button_share_sheet&srtk=ZDNlZDc0MzIxNw==' as
      | string
      | null,
    instagramHandle: '@esotericathelabel',
    /** Shown in the sign-up page footer. Set to null to hide a link. */
    tiktok: null as string | null,
    depop: 'https://www.depop.com/esotericathelabel/' as string | null,
  },
  /**
   * The sign-up page (signup.html) sends sign-ups straight to Klaviyo.
   * Both values come from your Klaviyo account and are safe to publish:
   *  - publicKey: Settings → Account → API keys → "Public API key / Site ID" (6 characters).
   *  - listId: Audience → Lists & segments → open your list → the ID in the address bar (6 characters).
   * Until both are filled in, the form explains that sign-up isn't open yet and saves nothing.
   */
  signup: {
    klaviyoPublicKey: 'WpGQPL' as string | null,
    klaviyoListId: 'RZSwhv' as string | null,
    /** Shown in Klaviyo as where each person signed up. */
    source: 'esoterica website sign-up page',
  },
  /**
   * Shopify handles checkout, payment and orders. The Storefront access token is the
   * PUBLIC one from Shopify's Headless channel: it's made to sit in a website.
   * Never put the private token here.
   */
  shopify: {
    storeDomain: 'x2ebij-n0.myshopify.com',
    storefrontToken: 'e1d1252364178f32c1b9cabb632c56d0',
    apiVersion: '2026-10',
  },
  policies: {
    shipping: [
      'Every esoterica piece is handmade by me in Brisbane. Ready-to-ship pieces are posted within 5 business days.',
      'Australia: flat $12, sent with Australia Post with tracking. Most orders arrive 2–8 business days after they’re posted.',
      'International: flat rates by region, shown at checkout, sent with Australia Post International Standard with tracking. Most orders arrive 5–10 business days after they’re posted, plus time in customs. We don’t currently ship to the United States.',
      'Duties and taxes: your country may charge import duties, taxes or handling fees when your order arrives. These are paid by you and aren’t included in our prices.',
      'You’ll get a tracking link by email as soon as your order is posted. Questions? Email hello@esotericathelabel.com.au',
    ].join('\n\n') as string | null,
    returns: [
      'Please choose carefully. We don’t offer refunds or exchanges if you change your mind, including if you order the wrong size. Check the fit notes or email us before ordering, and we’ll help you find your fit. The side lacing adjusts, so each size has some give.',
      'Your rights under the Australian Consumer Law: our products come with guarantees that can’t be excluded under the Australian Consumer Law. If your item is faulty, isn’t as described, or has a major problem, you’re entitled to a refund or replacement. For a minor problem, we’ll repair or replace it within a reasonable time.',
      'Each piece is handmade, so small variations in lacing and finish are part of the design.',
      'To make a claim, email hello@esotericathelabel.com.au with your order number and photos of the problem. If your item is faulty, we’ll cover the return postage.',
    ].join('\n\n') as string | null,
  },
  /**
   * Charged on the server (old Stripe checkout only) and shown before payment. Provisional until a carrier
   * is chosen — change the amount here, not in the browser.
   */
  shippingRate: {
    displayName: 'Shipping within Australia',
    amount: 12,
    currency: 'AUD' as const,
    countries: ['AU'] as const,
    note: 'Allow 5–7 business days to make, then 2–6 business days via Australia Post Parcel Post (tracked). Australia only.',
  },
  /** How long an unpaid Stripe Checkout holds making capacity. Stripe requires at least 30 minutes. */
  checkoutHoldMinutes: 60,
};

export type MissingItem = { area: string; item: string };

export function listMissingInfo(): MissingItem[] {
  const missing: MissingItem[] = [];
  for (const p of products) {
    const area = p.name;
    if (!p.nameConfirmed) missing.push({ area, item: 'Final product name (currently provisional)' });
    if (!p.price) missing.push({ area, item: 'Price' });
    if (!p.sizes?.length) missing.push({ area, item: 'Sizes' });
    if (!p.sizeGuide.columns || !p.sizeGuide.rows) missing.push({ area, item: 'Size guide garment measurements' });
    if (!p.capacity) missing.push({ area, item: 'Order capacity per colour and size' });
    if (!p.details) missing.push({ area, item: 'Details (fabric composition, construction)' });
    if (!p.fit) missing.push({ area, item: 'Fit notes' });
    if (!p.care) missing.push({ area, item: 'Care instructions' });
    for (const c of p.colours) {
      if (c.status === 'available' && c.images.length === 0) {
        missing.push({ area, item: `${c.name} photographs` });
      }
    }
  }
  if (!site.links.contact) missing.push({ area: 'Footer', item: 'Contact destination' });
  if (!site.links.instagram) missing.push({ area: 'Footer', item: 'Instagram URL' });
  if (!site.signup.klaviyoPublicKey || !site.signup.klaviyoListId) {
    missing.push({ area: 'Sign-up page', item: 'Klaviyo public key and list ID' });
  }
  if (!site.policies.shipping) missing.push({ area: 'Policies', item: 'Shipping policy and delivery times' });
  if (!site.policies.returns) missing.push({ area: 'Policies', item: 'Returns policy' });
  if (!site.about.body) missing.push({ area: 'About', item: 'About copy (optional)' });
  return missing;
}
