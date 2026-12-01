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
    id: 'relic-top',
    name: 'Prima Top',
    nameConfirmed: true,
    price: { amount: 110, currency: 'AUD' },
    colours: [
      {
        id: 'brown',
        name: 'Brown',
        swatch: '#5a4232', // approximate; adjust to match the fabric
        // Flip back to 'available' once real photographs of the Brown colour are added.
        status: 'planned',
        images: [],
      },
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
      {
        // Planned for later. Shown as "coming soon" only once a real photograph is added.
        id: 'navy',
        name: 'Navy',
        swatch: '#1f2738',
        status: 'planned',
        images: [],
      },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    sizeGuide: {
      columns: null, // e.g. ['Chest, flat (cm)', 'Length from neck (cm)']
      rows: null, // e.g. { XS: { 'Chest, flat (cm)': '38', ... }, ... }
      note: null,
    },
    capacity: {
      brown: { XS: 4, S: 4, M: 4, L: 4, XL: 4 },
      green: { XS: 4, S: 4, M: 4, L: 4, XL: 4 },
    },
    inventory: null,
    details: [
      'Faux suede halter with an open back and long ties.',
      'Hand-cut bodice that contours with a slight flare.',
      'One side is hand-laced so you can adjust the fit.',
      'Main: 95% polyester, 5% elastane faux suede.',
      'Lacing: tan wax cord.',
      'Cut, sewn and laced by hand in Brisbane, Australia.',
      'Made to order just for you.',
    ],
    fit: [
      'Lilli wears size S.',
      'The laced side adjusts, so you can wear it snug or a little looser.',
      'If you’re between sizes, we recommend sizing down.',
    ],
    care: [
      'Spot clean, or gently hand wash cold.',
      'Unlace the cord before washing.',
      'Lay flat to dry. Don’t tumble dry or iron.',
      'The raw edges are meant to be raw — faux suede won’t fray.',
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
    contactEmail: 'lnott627@gmail.com',
    instagram: 'https://www.instagram.com/esotericathelabel?utm_source=ig_web_button_share_sheet&srtk=ZDNlZDc0MzIxNw==' as
      | string
      | null,
    instagramHandle: '@esotericathelabel',
    /** Shown in the sign-up page footer. Set to null to hide a link. */
    tiktok: null as string | null,
    depop: 'https://www.depop.com/esotericathelabel/' as string | null,
  },
  /**
   * The sign-up page (index.html) sends sign-ups straight to Klaviyo.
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
  policies: {
    shipping:
      'Every piece is made to order, so please allow 5–7 business days for your top to be made. It then ships with Australia Post Parcel Post (tracked), which usually takes 2–6 business days. Flat rate shipping is $12 Australia-wide. We don’t ship overseas just yet.' as string | null,
    returns:
      'Because each top is made just for you, we don’t offer refunds or exchanges for change of mind. If the fit isn’t right, message within 14 days of delivery and we’ll work something out. This doesn’t affect your rights under the Australian Consumer Law — if your piece arrives faulty or not as described, you’re entitled to a repair, replacement or refund.' as string | null,
  },
  /**
   * Charged on the server and shown before payment. Provisional until a carrier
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
