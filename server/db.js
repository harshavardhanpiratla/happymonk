import { DatabaseSync } from 'node:sqlite';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const DEFAULT_PRODUCTS = [
  {
    slug: 'pure-coffee',
    number: '01',
    category: 'Coffee',
    name: 'Pure Coffee',
    description:
      'Single-origin South Indian filter coffee roasted in small batches for a rich, aromatic decoction.',
    card_summary: 'The first pour into a steel davara.',
    kitchen_heading: 'From Happy Monk’s kitchen',
    kitchen_copy:
      'Let the decoction drip at its own pace. The kitchen can wait a few minutes.',
    recipe_heading: 'South Indian filter coffee',
    recipe_copy:
      'Brew a strong decoction in a filter. Pour it into hot milk and sweeten to taste.',
    price: 18.0,
    image: '/img/coffee.png',
    image_alt:
      'South Indian filter coffee being poured into a traditional steel filter coffee tumbler',
    pack_sizes: ['250g', '500g'],
    stock: 45,
    low_stock_threshold: 10,
    availability: 'available',
    supplier: 'Chikmagalur Estate Growers Co-op',
    certificate_type: 'Single-Origin Purity & Roast Grade',
    issuing_body: 'Coffee Board of India / CFIA Import Lot',
    certificate_number: 'HM-CF-2026-0104',
  },
  {
    slug: 'honey',
    number: '02',
    category: 'Honey',
    name: 'Honey',
    description:
      'Raw, unblended multifloral forest honey harvested ethically and tested for zero added syrups.',
    card_summary: 'A thin drizzle over warm breakfast toast.',
    kitchen_heading: 'From Happy Monk’s kitchen',
    kitchen_copy: 'A little on warm toast goes a long way.',
    recipe_heading: 'Honey toast',
    recipe_copy:
      'Toast the bread first. Add butter while it’s warm, then drizzle a thin line of honey.',
    price: 22.0,
    image: '/img/honey.png',
    image_alt:
      'Golden honey dripping from a wooden honey dipper into a glass jar',
    pack_sizes: ['350g', '700g'],
    stock: 32,
    low_stock_threshold: 8,
    availability: 'available',
    supplier: 'Nilgiri Apiary Collective',
    certificate_type: 'NMR Authenticity & C3/C4 Sugar-Free Test',
    issuing_body: 'Eurofins Food Integrity Lab',
    certificate_number: 'HM-HN-2026-0219',
  },
  {
    slug: 'chilli-powder',
    number: '03',
    category: 'Spices',
    name: 'Chilli Powder',
    description:
      'Sun-dried Guntur and Byadgi chillies stone-ground in small lots for deep colour and clean heat.',
    card_summary: 'A spoon of chilli powder for the Avakaya jar.',
    kitchen_heading: 'From Happy Monk’s kitchen',
    kitchen_copy: 'Went into this year’s Avakaya.',
    recipe_heading: 'Avakaya',
    recipe_copy:
      'Toss raw mango with mustard powder, chilli powder, salt and oil using your usual pickle recipe.',
    price: 14.5,
    image: '/img/spices.png',
    image_alt:
      'Traditional red chilli powder with dried red chillies in a wooden spoon',
    pack_sizes: ['200g', '500g'],
    stock: 60,
    low_stock_threshold: 12,
    availability: 'available',
    supplier: 'Guntur Spice Farmers Union',
    certificate_type: 'Sudan-Dye Free & Aflatoxin Screen',
    issuing_body: 'Spices Board Quality Evaluation Lab',
    certificate_number: 'HM-SP-2026-0308',
  },
  {
    slug: 'cooking-ghee',
    number: '04',
    category: 'Ghee',
    name: 'Cooking Ghee',
    description:
      'Slow-simmered cultured butter ghee with a granular texture and nutty aroma built for everyday Indian cooking.',
    card_summary: 'Ghee folded into the Mysorepak, a little at a time.',
    kitchen_heading: 'From Happy Monk’s kitchen',
    kitchen_copy:
      'A spoonful over warm Mysorepak dough is a good reminder to take your time.',
    recipe_heading: 'Mysorepak',
    recipe_copy:
      'Roast the besan gently, then add it to the sugar syrup and work in the warm ghee in stages.',
    price: 28.0,
    image: '/img/ghee.png',
    image_alt:
      'Golden melted ghee being poured from a spoon into a glass jar',
    pack_sizes: ['500ml', '1L'],
    stock: 28,
    low_stock_threshold: 8,
    availability: 'available',
    supplier: 'Anand Dairy Heritage Creamery',
    certificate_type: 'RM Value & Milk Fat Purity Assay',
    issuing_body: 'AGMARK / Accredited Dairy Lab',
    certificate_number: 'HM-GH-2026-0412',
  },
  {
    slug: 'puja-ghee',
    number: '05',
    category: 'Ghee',
    name: 'Puja Ghee',
    description:
      'Clarified cow ghee prepared specifically for steady, clean-burning cotton wicks in daily lamps.',
    card_summary: 'Made for lighting the lamp.',
    kitchen_heading: 'From Happy Monk’s kitchen',
    kitchen_copy: 'For lighting the lamp.',
    recipe_heading: 'Lighting a diya',
    recipe_copy:
      'Set the cotton wick in the diya and add a small amount of puja ghee.',
    price: 19.5,
    image: '/img/puja-ghee.png',
    image_alt: 'A traditional brass diya with a glowing flame',
    pack_sizes: ['250ml', '500ml'],
    stock: 38,
    low_stock_threshold: 8,
    availability: 'available',
    supplier: 'Kumbakonam Cow Ghee Cooperative',
    certificate_type: 'Pure Cow Milk Fat & Clean Burn Test',
    issuing_body: 'NABL Accredited Testing Lab',
    certificate_number: 'HM-PG-2026-0507',
  },
];

export const HONEY_COLLECTION_SEED = [
  {
    slug: 'bitter-honey',
    number: '06',
    category: 'Honey',
    sub_category: 'Taste & Treat',
    name: 'Happy Monk Bitter Honey',
    description:
      'Raw, unheated and unfiltered honey from hives near mango and soapnut blossoms during their short bloom. Darker and denser than usual, with a distinctive bitter finish.',
    card_summary:
      'Darker, denser raw honey from mango and soapnut blossoms with a distinctive bitter finish.',
    kitchen_heading: 'From the Forests of Kodagu',
    kitchen_copy:
      'Raw, unheated and unfiltered honey from hives near mango and soapnut blossoms during their short bloom. Darker and denser than usual, with a distinctive bitter finish.',
    recipe_heading: 'Taste & Treat',
    recipe_copy:
      'Collected during the brief flowering window of mango and soapnut trees in Kodagu. Best tasted slowly off a spoon or paired with warm breakfast staples.',
    price: 4.56,
    currency: 'CAD',
    image: '/img/honey/happy-monk-bitter-honey-250g.svg',
    image_alt: 'Happy Monk Bitter Honey glass jar with black lid — packaging concept',
    images: [
      '/img/honey/happy-monk-bitter-honey-250g.svg',
      '/img/honey/happy-monk-bitter-honey-100g.svg',
    ],
    pack_sizes: ['100 g', '250 g'],
    stock: 65,
    low_stock_threshold: 10,
    availability: 'available',
    is_visible: 1,
    supplier: 'Kodagu Forest Apiary Partner (Pending final verification)',
    certificate_type: 'Lot Verification (Pending final publication approval)',
    issuing_body: 'Pending final verification',
    certificate_number: 'HM-HN-BH-CONCEPT',
    story: {
      origin: 'Kodagu, Western Ghats',
      harvestWindow: 'Short seasonal bloom of mango and soapnut blossoms',
      profileHeading: 'What makes this honey distinctive',
      profilePoints: [
        'Harvested from hives placed near mango and soapnut blossoms during their short bloom.',
        'Naturally darker and denser in body than everyday multiflora honey.',
        'Raw, unheated and unfiltered, leaving its distinctive bitter finish intact.',
      ],
      storyText:
        'Each harvest in Kodagu reflects the trees blooming around the hives. When mango and soapnut blossoms open briefly across the forest edge, bees gather a darker, denser nectar with a memorable bitter finish.',
      packagingNotice:
        'Packaging concepts only. Product claims, artwork and colours require final verification before publication.',
    },
    variants: [
      {
        sku: 'HM-BITTER-HONEY-100G',
        weight_g: 100,
        label: '100 g',
        price: 4.56,
        currency: 'CAD',
        stock: 35,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-bitter-honey-100g.svg',
        image_status: 'Standalone generated concept (pending final packaging approval)',
      },
      {
        sku: 'HM-BITTER-HONEY-250G',
        weight_g: 250,
        label: '250 g',
        price: 9.14,
        currency: 'CAD',
        stock: 30,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-bitter-honey-250g.svg',
        image_status: 'Standalone generated concept (pending final packaging approval)',
      },
    ],
  },
  {
    slug: 'coffee-honey',
    number: '07',
    category: 'Honey',
    sub_category: 'Taste & Treat',
    name: 'Happy Monk Coffee Honey',
    description:
      'Single-blossom honey from Kodagu coffee estates, collected during the brief Arabica and Robusta flowering season. Light golden, mildly floral with a faint coffee note. Raw, unheated and unfiltered.',
    card_summary:
      'Single-blossom honey from Kodagu coffee estates — light golden, mildly floral with a faint coffee note.',
    kitchen_heading: 'From the Forests of Kodagu',
    kitchen_copy:
      'Single-blossom honey from Kodagu coffee estates, collected during the brief Arabica and Robusta flowering season. Light golden, mildly floral with a faint coffee note. Raw, unheated and unfiltered.',
    recipe_heading: 'Taste & Treat',
    recipe_copy:
      'Collected during the brief white-blossom season across Kodagu Arabica and Robusta estates.',
    price: 3.64,
    currency: 'CAD',
    image: '/img/honey/happy-monk-coffee-honey-250g.svg',
    image_alt: 'Happy Monk Coffee Honey glass jar with black lid — packaging concept',
    images: [
      '/img/honey/happy-monk-coffee-honey-250g.svg',
      '/img/honey/happy-monk-coffee-honey-100g.svg',
    ],
    pack_sizes: ['100 g', '250 g'],
    stock: 72,
    low_stock_threshold: 10,
    availability: 'available',
    is_visible: 1,
    supplier: 'Kodagu Coffee Estate Apiaries (Pending final verification)',
    certificate_type: 'Lot Verification (Pending final publication approval)',
    issuing_body: 'Pending final verification',
    certificate_number: 'HM-HN-CH-CONCEPT',
    story: {
      origin: 'Kodagu Coffee Estates, Western Ghats',
      harvestWindow: 'Brief Arabica and Robusta flowering season',
      profileHeading: 'What makes this honey distinctive',
      profilePoints: [
        'Single-blossom harvest from Kodagu coffee estates during the brief Arabica and Robusta bloom.',
        'Light golden hue with a mildly floral character and a faint coffee note.',
        'Kept raw, unheated and unfiltered from comb to jar.',
      ],
      storyText:
        'For a few days each year, Kodagu’s shade-grown Arabica and Robusta bushes burst into fragrant white blossoms. Hives tended inside the estates capture that fleeting flowering season in a light golden honey with a gentle floral finish.',
      packagingNotice:
        'Packaging concepts only. Product claims, artwork and colours require final verification before publication.',
    },
    variants: [
      {
        sku: 'HM-COFFEE-HONEY-100G',
        weight_g: 100,
        label: '100 g',
        price: 3.64,
        currency: 'CAD',
        stock: 40,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-coffee-honey-100g.svg',
        image_status:
          'Cropped collection preview in CSV; replace with high-resolution standalone image',
      },
      {
        sku: 'HM-COFFEE-HONEY-250G',
        weight_g: 250,
        label: '250 g',
        price: 7.86,
        currency: 'CAD',
        stock: 32,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-coffee-honey-250g.svg',
        image_status:
          'Cropped collection preview in CSV; replace with high-resolution standalone image',
      },
    ],
  },
  {
    slug: 'divine-abhishekam-honey',
    number: '08',
    category: 'Honey',
    sub_category: 'Abhishekam',
    name: 'Happy Monk Divine Abhishekam Honey',
    description:
      'Raw, unfiltered wild multiflora honey from forest hives in Kodagu, in the Western Ghats. Intended for Panchamrit Abhishekam offerings.',
    card_summary:
      'Wild multiflora honey from forest hives in Kodagu, intended for Panchamrit Abhishekam offerings.',
    kitchen_heading: 'For Panchamrit Abhishekam',
    kitchen_copy:
      'Raw, unfiltered wild multiflora honey from forest hives in Kodagu, in the Western Ghats. Intended for Panchamrit Abhishekam offerings.',
    recipe_heading: 'Abhishekam',
    recipe_copy:
      'Prepared in a dedicated 250 g jar for Panchamrit Abhishekam offerings at home.',
    price: 6.39,
    currency: 'CAD',
    image: '/img/honey/happy-monk-divine-abhishekam-honey-250g.svg',
    image_alt:
      'Happy Monk Divine Abhishekam Honey 250 g glass jar with black lid — packaging concept',
    images: ['/img/honey/happy-monk-divine-abhishekam-honey-250g.svg'],
    pack_sizes: ['250 g'],
    stock: 36,
    low_stock_threshold: 8,
    availability: 'available',
    is_visible: 1,
    supplier: 'Kodagu Forest Apiary Partner (Pending final verification)',
    certificate_type: 'Lot Verification (Pending final publication approval)',
    issuing_body: 'Pending final verification',
    certificate_number: 'HM-HN-DA-CONCEPT',
    story: {
      origin: 'Forest Hives in Kodagu, Western Ghats',
      harvestWindow: 'Wild multiflora forest harvest',
      profileHeading: 'What makes this honey distinctive',
      profilePoints: [
        'Raw, unfiltered wild multiflora honey sourced from forest hives in Kodagu, in the Western Ghats.',
        'Packaged specifically for Panchamrit Abhishekam offerings.',
        'Available in a single dedicated 250 g glass jar.',
      ],
      storyText:
        'Just as our Puja Ghee is set aside for the lamp, Divine Abhishekam Honey is kept in its own jar for sacred offerings. Drawn from wild multiflora forest hives in Kodagu in the Western Ghats, it remains raw and unfiltered.',
      packagingNotice:
        'Packaging concepts only. Product claims, artwork and colours require final verification before publication.',
    },
    variants: [
      {
        sku: 'HM-DIVINE-ABHISHEKAM-HONEY-250G',
        weight_g: 250,
        label: '250 g',
        price: 6.39,
        currency: 'CAD',
        stock: 36,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-divine-abhishekam-honey-250g.svg',
        image_status: 'Standalone generated concept (pending final packaging approval)',
      },
    ],
  },
  {
    slug: 'jamun-honey',
    number: '09',
    category: 'Honey',
    sub_category: 'Remedy and Health',
    name: 'Happy Monk Jamun Honey',
    description:
      'Honey from hives near jamun groves during their short flowering window. Deep amber to dark, thick and mildly tangy. Raw, unheated and unfiltered.',
    card_summary:
      'Deep amber to dark honey from jamun groves — thick, mildly tangy, raw and unfiltered.',
    kitchen_heading: 'From the Forests of Kodagu',
    kitchen_copy:
      'Honey from hives near jamun groves during their short flowering window. Deep amber to dark, thick and mildly tangy. Raw, unheated and unfiltered.',
    recipe_heading: 'Remedy and Health',
    recipe_copy:
      'Harvested during the brief jamun flowering window for a deep amber, mildly tangy pour.',
    price: 3.28,
    currency: 'CAD',
    image: '/img/honey/happy-monk-jamun-honey-250g.svg',
    image_alt: 'Happy Monk Jamun Honey glass jar with black lid — packaging concept',
    images: [
      '/img/honey/happy-monk-jamun-honey-250g.svg',
      '/img/honey/happy-monk-jamun-honey-100g.svg',
    ],
    pack_sizes: ['100 g', '250 g'],
    stock: 62,
    low_stock_threshold: 10,
    availability: 'available',
    is_visible: 1,
    supplier: 'Kodagu Forest Apiary Partner (Pending final verification)',
    certificate_type: 'Lot Verification (Pending final publication approval)',
    issuing_body: 'Pending final verification',
    certificate_number: 'HM-HN-JH-CONCEPT',
    story: {
      origin: 'Jamun Groves, Kodagu',
      harvestWindow: 'Short seasonal jamun flowering window',
      profileHeading: 'What makes this honey distinctive',
      profilePoints: [
        'Gathered from hives situated near jamun groves during their short flowering window.',
        'Deep amber to dark in colour with a thick, slow-pouring consistency.',
        'Mildly tangy finish; raw, unheated and unfiltered.',
      ],
      storyText:
        'When jamun trees flower across Kodagu’s groves, the resulting honey stands apart in both colour and palate — deep amber to dark, noticeably thick, and carrying a gentle tang without heating or heavy filtration.',
      packagingNotice:
        'Packaging concepts only. Product claims, artwork and colours require final verification before publication.',
    },
    variants: [
      {
        sku: 'HM-JAMUN-HONEY-100G',
        weight_g: 100,
        label: '100 g',
        price: 3.28,
        currency: 'CAD',
        stock: 34,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-jamun-honey-100g.svg',
        image_status:
          'Cropped collection preview in CSV; replace with high-resolution standalone image',
      },
      {
        sku: 'HM-JAMUN-HONEY-250G',
        weight_g: 250,
        label: '250 g',
        price: 7.31,
        currency: 'CAD',
        stock: 28,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-jamun-honey-250g.svg',
        image_status:
          'Cropped collection preview in CSV; replace with high-resolution standalone image',
      },
    ],
  },
  {
    slug: 'kodagu-multiflora-honey',
    number: '10',
    category: 'Honey',
    sub_category: 'Daily Wellness',
    name: 'Happy Monk Kodagu Honey (Multi Flora)',
    description:
      'Raw multiflora honey from wild forest hives across Kodagu, where bees forage coffee estates, spice gardens and forest canopy.',
    card_summary:
      'Raw multiflora honey from wild forest hives across Kodagu’s coffee estates, spice gardens and canopy.',
    kitchen_heading: 'From the Forests of Kodagu',
    kitchen_copy:
      'Raw multiflora honey from wild forest hives across Kodagu, where bees forage coffee estates, spice gardens and forest canopy.',
    recipe_heading: 'Daily Wellness',
    recipe_copy:
      'An everyday multiflora table honey shaped by Kodagu’s coffee estates, spice gardens and forest canopy.',
    price: 2.73,
    currency: 'CAD',
    image: '/img/honey/happy-monk-kodagu-honey-multi-flora-250g.svg',
    image_alt:
      'Happy Monk Kodagu Honey (Multi Flora) glass jar with black lid — packaging concept',
    images: [
      '/img/honey/happy-monk-kodagu-honey-multi-flora-250g.svg',
      '/img/honey/happy-monk-kodagu-honey-multi-flora-100g.svg',
    ],
    pack_sizes: ['100 g', '250 g'],
    stock: 78,
    low_stock_threshold: 10,
    availability: 'available',
    is_visible: 1,
    supplier: 'Kodagu Forest Apiary Partner (Pending final verification)',
    certificate_type: 'Lot Verification (Pending final publication approval)',
    issuing_body: 'Pending final verification',
    certificate_number: 'HM-HN-KM-CONCEPT',
    story: {
      origin: 'Wild Forest Hives across Kodagu',
      harvestWindow: 'Multi-blossom seasonal forest forage',
      profileHeading: 'What makes this honey distinctive',
      profilePoints: [
        'Raw multiflora honey collected from wild forest hives across Kodagu.',
        'Foraged across coffee estates, spice gardens and forest canopy.',
        'Balanced everyday character available in 100 g and 250 g jars.',
      ],
      storyText:
        'Kodagu’s hills weave together wild forest canopy, pepper and cardamom gardens, and shaded coffee estates. This raw multiflora honey captures the full breadth of that landscape in one jar.',
      packagingNotice:
        'Packaging concepts only. Product claims, artwork and colours require final verification before publication.',
    },
    variants: [
      {
        sku: 'HM-KODAGU-HONEY-MULTI-FLORA-100G',
        weight_g: 100,
        label: '100 g',
        price: 2.73,
        currency: 'CAD',
        stock: 42,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-kodagu-honey-multi-flora-100g.svg',
        image_status:
          'Cropped collection preview in CSV; replace with high-resolution standalone image',
      },
      {
        sku: 'HM-KODAGU-HONEY-MULTI-FLORA-250G',
        weight_g: 250,
        label: '250 g',
        price: 6.39,
        currency: 'CAD',
        stock: 36,
        low_stock_threshold: 8,
        is_enabled: 1,
        image: '/img/honey/happy-monk-kodagu-honey-multi-flora-250g.svg',
        image_status:
          'Cropped collection preview in CSV; replace with high-resolution standalone image',
      },
    ],
  },
];

const DEFAULT_SETTINGS = {
  shipping_fee: 8.0,
  free_shipping_threshold: 75.0,
  tax_rate_percent: 13.0,
  currency: 'CAD',
  cancellable_statuses: ['Order Placed', 'Order Confirmed'],
  inventory_deduction_stage: 'Order Placed',
  allow_cod: true,
  allow_etransfer: true,
  etransfer_instructions:
    'Send Interac e-Transfer to orders@happymonk.ca with your Order Number in the message.',
};

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const derived = scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

let dbInstance = null;

function resolveDbPath() {
  if (process.env.SQLITE_DB_PATH) {
    return resolve(process.env.SQLITE_DB_PATH);
  }
  if (process.env.VERCEL) {
    return '/tmp/happy-monk.sqlite';
  }
  return resolve(process.cwd(), 'data', 'happy-monk.sqlite');
}

export function getDb() {
  if (dbInstance) return dbInstance;

  const dbPath = resolveDbPath();
  const dir = dirname(dbPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  try {
    db.exec('PRAGMA journal_mode = WAL;');
  } catch (_) {}

  initSchema(db);
  seedInitialData(db);
  dbInstance = db;
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      remember_me INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      number TEXT NOT NULL DEFAULT '01',
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      card_summary TEXT NOT NULL DEFAULT '',
      kitchen_heading TEXT NOT NULL DEFAULT 'From Happy Monk’s kitchen',
      kitchen_copy TEXT NOT NULL DEFAULT '',
      recipe_heading TEXT NOT NULL DEFAULT '',
      recipe_copy TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL CHECK (price >= 0),
      image TEXT NOT NULL DEFAULT '/img/coffee.png',
      image_alt TEXT NOT NULL DEFAULT '',
      pack_sizes_json TEXT NOT NULL DEFAULT '["250g"]',
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      low_stock_threshold INTEGER NOT NULL DEFAULT 8,
      availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'out_of_stock', 'archived')),
      supplier TEXT NOT NULL DEFAULT '[supplier]',
      certificate_type TEXT NOT NULL DEFAULT '[certificate type]',
      issuing_body TEXT NOT NULL DEFAULT '[issuing body]',
      certificate_number TEXT NOT NULL DEFAULT '[number]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

    CREATE TABLE IF NOT EXISTS carts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      pack_size TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(customer_id, product_id, pack_size),
      FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_carts_customer ON carts(customer_id);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      idempotency_key TEXT UNIQUE,
      order_date TEXT NOT NULL DEFAULT (datetime('now')),
      subtotal REAL NOT NULL CHECK (subtotal >= 0),
      shipping REAL NOT NULL CHECK (shipping >= 0),
      taxes REAL NOT NULL CHECK (taxes >= 0),
      total REAL NOT NULL CHECK (total >= 0),
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Refunded', 'Failed')),
      order_status TEXT NOT NULL DEFAULT 'Order Placed' CHECK (
        order_status IN (
          'Order Placed',
          'Order Confirmed',
          'Processing',
          'Shipped',
          'Out for Delivery',
          'Delivered',
          'Cancelled',
          'Refunded'
        )
      ),
      stock_deducted INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
    CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_slug TEXT NOT NULL DEFAULT '',
      product_name_snapshot TEXT NOT NULL,
      product_image_snapshot TEXT NOT NULL,
      pack_size_snapshot TEXT NOT NULL DEFAULT '',
      unit_price_snapshot REAL NOT NULL CHECK (unit_price_snapshot >= 0),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      subtotal REAL NOT NULL CHECK (subtotal >= 0),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

    CREATE TABLE IF NOT EXISTS shipping_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      order_id INTEGER NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      state_province TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'Canada',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES users(id),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_shipping_order ON shipping_addresses(order_id);

    CREATE TABLE IF NOT EXISTS order_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      updated_by_id INTEGER,
      updated_by_name TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_history_order ON order_status_history(order_id);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recommendation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL DEFAULT 'coffee',
      customer_id INTEGER,
      session_key TEXT NOT NULL DEFAULT '',
      answers_json TEXT NOT NULL DEFAULT '{}',
      scores_json TEXT NOT NULL DEFAULT '{}',
      winning_profile TEXT NOT NULL,
      recommended_product_name TEXT NOT NULL DEFAULT '',
      recommended_product_id INTEGER,
      recommended_sku TEXT NOT NULL DEFAULT '',
      purity TEXT,
      format TEXT NOT NULL DEFAULT '',
      brew_method TEXT NOT NULL DEFAULT '',
      pack_size TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rec_logs_category ON recommendation_logs(category);
    CREATE INDEX IF NOT EXISTS idx_rec_logs_customer ON recommendation_logs(customer_id);
    CREATE INDEX IF NOT EXISTS idx_rec_logs_created ON recommendation_logs(created_at);

    CREATE TABLE IF NOT EXISTS product_variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      weight_g INTEGER NOT NULL DEFAULT 0,
      label TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      currency TEXT NOT NULL DEFAULT 'CAD',
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      low_stock_threshold INTEGER NOT NULL DEFAULT 8,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      image TEXT NOT NULL DEFAULT '',
      image_status TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
    CREATE INDEX IF NOT EXISTS idx_variants_sku ON product_variants(sku);
  `);

  // Safe schema migrations for existing SQLite databases
  const ensureColumn = (table, col, def) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
    }
  };
  ensureColumn('products', 'sub_category', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('products', 'currency', "TEXT NOT NULL DEFAULT 'CAD'");
  ensureColumn('products', 'is_visible', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('products', 'story_json', "TEXT NOT NULL DEFAULT '{}'");
  ensureColumn('products', 'images_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn('carts', 'variant_meta_json', "TEXT NOT NULL DEFAULT '{}'");
  ensureColumn('carts', 'variant_id', 'INTEGER');
  ensureColumn('order_items', 'variant_meta_json', "TEXT NOT NULL DEFAULT '{}'");
  ensureColumn('order_items', 'variant_id', 'INTEGER');
  ensureColumn('order_items', 'sku_snapshot', "TEXT NOT NULL DEFAULT ''");
}

function seedInitialData(db) {
  // 1. Seed default products if none exist
  const countRow = db.prepare('SELECT COUNT(*) as c FROM products').get();
  if (!countRow || Number(countRow.c) === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, number, category, name, description, card_summary,
        kitchen_heading, kitchen_copy, recipe_heading, recipe_copy,
        price, image, image_alt, pack_sizes_json, stock, low_stock_threshold,
        availability, supplier, certificate_type, issuing_body, certificate_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of DEFAULT_PRODUCTS) {
      insertProduct.run(
        p.slug,
        p.number,
        p.category,
        p.name,
        p.description,
        p.card_summary,
        p.kitchen_heading,
        p.kitchen_copy,
        p.recipe_heading,
        p.recipe_copy,
        p.price,
        p.image,
        p.image_alt,
        JSON.stringify(p.pack_sizes),
        p.stock,
        p.low_stock_threshold,
        p.availability,
        p.supplier,
        p.certificate_type,
        p.issuing_body,
        p.certificate_number
      );
    }
  }

  // 1b. Seed the 5 Kodagu Honey Collection products & 9 CAD variants idempotently
  const insertHoneyProduct = db.prepare(`
    INSERT INTO products (
      slug, number, category, sub_category, name, description, card_summary,
      kitchen_heading, kitchen_copy, recipe_heading, recipe_copy,
      price, currency, image, image_alt, images_json, pack_sizes_json,
      stock, low_stock_threshold, availability, is_visible, story_json,
      supplier, certificate_type, issuing_body, certificate_number
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertVariant = db.prepare(`
    INSERT INTO product_variants (
      product_id, sku, weight_g, label, price, currency, stock,
      low_stock_threshold, is_enabled, image, image_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const hp of HONEY_COLLECTION_SEED) {
    let prodRow = db
      .prepare('SELECT id FROM products WHERE slug = ?')
      .get(hp.slug);
    let prodId;
    if (!prodRow) {
      const info = insertHoneyProduct.run(
        hp.slug,
        hp.number,
        hp.category,
        hp.sub_category,
        hp.name,
        hp.description,
        hp.card_summary,
        hp.kitchen_heading,
        hp.kitchen_copy,
        hp.recipe_heading,
        hp.recipe_copy,
        hp.price,
        hp.currency || 'CAD',
        hp.image,
        hp.image_alt,
        JSON.stringify(hp.images || [hp.image]),
        JSON.stringify(hp.pack_sizes),
        hp.stock,
        hp.low_stock_threshold,
        hp.availability,
        hp.is_visible ?? 1,
        JSON.stringify(hp.story || {}),
        hp.supplier,
        hp.certificate_type,
        hp.issuing_body,
        hp.certificate_number
      );
      prodId = Number(info.lastInsertRowid);
    } else {
      prodId = Number(prodRow.id);
    }

    for (const v of hp.variants) {
      const existingVar = db
        .prepare('SELECT id FROM product_variants WHERE sku = ?')
        .get(v.sku);
      if (!existingVar) {
        insertVariant.run(
          prodId,
          v.sku,
          v.weight_g,
          v.label,
          v.price,
          v.currency || 'CAD',
          v.stock,
          v.low_stock_threshold ?? 8,
          v.is_enabled ?? 1,
          v.image || hp.image,
          v.image_status || ''
        );
      }
    }
    syncProductFromVariants(db, prodId);
  }

  // Hide legacy placeholder generic 'honey' from /shop/honey collection visibility
  // while keeping it available for backward-compatible direct lookups & existing order FKs
  const legacyHoney = db
    .prepare("SELECT id, sub_category FROM products WHERE slug = 'honey'")
    .get();
  if (legacyHoney && legacyHoney.sub_category === '') {
    db.prepare(
      "UPDATE products SET is_visible = 0, sub_category = 'Legacy Collection Entry' WHERE id = ?"
    ).run(legacyHoney.id);
  }

  // 2. Seed store settings if none exist
  const settingCheck = db
    .prepare('SELECT key FROM store_settings WHERE key = ?')
    .get('config');
  if (!settingCheck) {
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?)'
    ).run('config', JSON.stringify(DEFAULT_SETTINGS));
  }

  // 3. Provision initial administrator account from environment variables or default setup config
  const adminEmail = (
    process.env.ADMIN_EMAIL || 'admin@happymonk.ca'
  ).trim().toLowerCase();
  const adminPassword =
    process.env.ADMIN_PASSWORD || 'HappyMonk@Admin2026!';
  const adminName = process.env.ADMIN_NAME || 'Happy Monk Administrator';

  const existingAdmin = db
    .prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    .get();
  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'admin')`
    ).run(adminName, adminEmail, '+1 (416) 555-0100', hashPassword(adminPassword));
  } else if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    // Keep env-configured admin synchronized if explicitly set in environment
    const byEmail = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(adminEmail);
    if (!byEmail) {
      db.prepare(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES (?, ?, ?, ?, 'admin')`
      ).run(adminName, adminEmail, '+1 (416) 555-0100', hashPassword(adminPassword));
    }
  }
}

export function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch (_) {}
    throw err;
  }
}

export function getStoreSettings(db) {
  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('config');
  if (!row) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.value_json) };
  } catch (_) {
    return { ...DEFAULT_SETTINGS };
  }
}

export function updateStoreSettings(db, patch) {
  const current = getStoreSettings(db);
  const updated = { ...current, ...patch };
  db.prepare(
    `INSERT INTO store_settings (key, value_json, updated_at)
     VALUES ('config', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
  ).run(JSON.stringify(updated));
  return updated;
}

export function getRecommendationMappings(db, category = 'coffee') {
  const key = `recommendation_mappings_${category}`;
  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get(key);
  if (!row) return {};
  try {
    return JSON.parse(row.value_json) || {};
  } catch (_) {
    return {};
  }
}

export function updateRecommendationMappings(db, category = 'coffee', mappings = {}) {
  const key = `recommendation_mappings_${category}`;
  db.prepare(
    `INSERT INTO store_settings (key, value_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
  ).run(key, JSON.stringify(mappings));
  return mappings;
}

export function formatVariantRow(v) {
  if (!v) return null;
  const stock = Number(v.stock || 0);
  const isEnabled = Number(v.is_enabled) !== 0;
  return {
    id: Number(v.id),
    productId: Number(v.product_id),
    sku: v.sku,
    weightG: Number(v.weight_g || 0),
    label: v.label,
    weight: v.label,
    price: Number(v.price),
    currency: v.currency || 'CAD',
    stock,
    lowStockThreshold: Number(v.low_stock_threshold || 8),
    isEnabled,
    availability:
      !isEnabled || stock <= 0 ? 'out_of_stock' : 'available',
    image: v.image || '',
    imageStatus: v.image_status || '',
    createdAt: v.created_at,
    updatedAt: v.updated_at,
  };
}

export function getProductVariants(db, productId, { enabledOnly = false } = {}) {
  const sql = enabledOnly
    ? 'SELECT * FROM product_variants WHERE product_id = ? AND is_enabled = 1 ORDER BY weight_g ASC, price ASC, id ASC'
    : 'SELECT * FROM product_variants WHERE product_id = ? ORDER BY weight_g ASC, price ASC, id ASC';
  return db.prepare(sql).all(Number(productId)).map(formatVariantRow);
}

export function syncProductFromVariants(db, productId) {
  const variants = db
    .prepare(
      'SELECT * FROM product_variants WHERE product_id = ? ORDER BY weight_g ASC, price ASC, id ASC'
    )
    .all(Number(productId));
  if (!variants || variants.length === 0) return;

  const enabled = variants.filter((v) => Number(v.is_enabled) !== 0);
  const activePool = enabled.length > 0 ? enabled : variants;
  const totalStock = enabled.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0);
  const minPrice = Math.min(...activePool.map((v) => Number(v.price)));
  const labels = activePool.map((v) => v.label);

  const prod = db
    .prepare('SELECT availability FROM products WHERE id = ?')
    .get(Number(productId));
  if (!prod || prod.availability === 'archived') return;

  const nextAvailability = totalStock <= 0 ? 'out_of_stock' : 'available';
  db.prepare(
    `UPDATE products
     SET price = ?,
         stock = ?,
         pack_sizes_json = ?,
         availability = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(minPrice, totalStock, JSON.stringify(labels), nextAvailability, Number(productId));
}

export function formatProductRow(row, dbOrVariants = null) {
  if (!row) return null;
  let packSizes = ['250g'];
  try {
    const parsed = JSON.parse(row.pack_sizes_json || '["250g"]');
    if (Array.isArray(parsed) && parsed.length > 0) packSizes = parsed;
  } catch (_) {}

  let images = [];
  try {
    const parsedImg = JSON.parse(row.images_json || '[]');
    if (Array.isArray(parsedImg)) images = parsedImg.filter(Boolean);
  } catch (_) {}
  if (images.length === 0 && row.image) images = [row.image];

  let story = {};
  try {
    story = JSON.parse(row.story_json || '{}') || {};
  } catch (_) {}

  let variants = [];
  if (Array.isArray(dbOrVariants)) {
    variants = dbOrVariants;
  } else if (dbOrVariants && typeof dbOrVariants.prepare === 'function') {
    variants = getProductVariants(dbOrVariants, row.id);
  }

  const enabledVariants = variants.filter((v) => v.isEnabled);
  const hasVariants = variants.length > 0;
  const computedStock = hasVariants
    ? enabledVariants.reduce((sum, v) => sum + Math.max(0, v.stock), 0)
    : Number(row.stock);
  const startingPrice = hasVariants && enabledVariants.length > 0
    ? Math.min(...enabledVariants.map((v) => v.price))
    : Number(row.price);
  const effectivePackSizes = hasVariants && enabledVariants.length > 0
    ? enabledVariants.map((v) => v.label)
    : packSizes;

  const effectiveAvailability =
    row.availability === 'archived'
      ? 'archived'
      : computedStock <= 0 || row.availability === 'out_of_stock'
      ? 'out_of_stock'
      : 'available';

  return {
    id: Number(row.id),
    slug: row.slug,
    number: row.number,
    name: row.name,
    category: row.category,
    subCategory: row.sub_category || '',
    description: row.description,
    cardSummary: row.card_summary,
    kitchenHeading: row.kitchen_heading,
    kitchenCopy: row.kitchen_copy,
    recipeHeading: row.recipe_heading,
    recipeCopy: row.recipe_copy,
    price: startingPrice,
    startingPrice,
    currency: row.currency || 'CAD',
    image: row.image,
    imageAlt: row.image_alt,
    images,
    packSizes: effectivePackSizes,
    variants,
    hasVariants,
    stock: computedStock,
    lowStockThreshold: Number(row.low_stock_threshold),
    availability: effectiveAvailability,
    rawAvailability: row.availability,
    isVisible: row.is_visible === undefined ? true : Number(row.is_visible) !== 0,
    story,
    supplier: row.supplier,
    certificateType: row.certificate_type,
    issuingBody: row.issuing_body,
    certificateNumber: row.certificate_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
