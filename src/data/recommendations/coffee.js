/**
 * Happy Monk Recommendation Engine — Coffee Category Configuration
 * Pure data module so honey, spices, and ghee can reuse the exact same engine.
 */

export const COFFEE_RECOMMENDATION_CONFIG = {
  category: 'coffee',
  route: '/coffee-finder',
  tieBreakQuestionId: 'Q1',

  intro: {
    eyebrow: 'HAPPY MONK COFFEE FINDER',
    headline: 'Find your coffee in five questions.',
    subtitle:
      "Tell us how you drink it at home. We'll match you to a blend and a chicory level, and show you how to brew it.",
    ctaLabel: 'Start',
  },

  purities: {
    shudh_100: { id: 'shudh_100', label: 'Shudh 100', shortLabel: 'Shudh 100' },
    rasa_90_10: { id: 'rasa_90_10', label: 'Rasa 90:10', shortLabel: 'Rasa 90:10' },
    raga_80_20: { id: 'raga_80_20', label: 'Raga 80:20', shortLabel: 'Raga 80:20' },
    swara_70_30: { id: 'swara_70_30', label: 'Swara 70:30', shortLabel: 'Swara 70:30' },
    shruti_60_40: { id: 'shruti_60_40', label: 'Shruti 60:40', shortLabel: 'Shruti 60:40' },
  },

  formats: {
    powder: { id: 'powder', label: 'Filter powder' },
    beans: { id: 'beans', label: 'Whole beans' },
  },

  packSizes: ['250 g', '500 g', '1 kg'],

  questions: [
    {
      id: 'Q1',
      text: 'How do you take your coffee most days?',
      helper: null,
      options: [
        {
          id: 'Q1_TRAD',
          label: 'Tumbler style: hot milk, sugar, poured until it froths',
          scores: { TRAD: 3 },
          set: {},
        },
        {
          id: 'Q1_KICK',
          label: 'With lots of milk, and it still has to taste strong',
          scores: { KICK: 3 },
          set: {},
        },
        {
          id: 'Q1_PURE',
          label: 'Black, or with a small splash of milk',
          scores: { PURE: 3 },
          set: {},
        },
        {
          id: 'Q1_GENTLE',
          label: 'Mild and smooth. Strong coffee is too much for me',
          scores: { GENTLE: 3 },
          set: {},
        },
      ],
    },
    {
      id: 'Q2',
      text: 'What do you want from your coffee?',
      helper: null,
      options: [
        {
          id: 'Q2_TRAD',
          label: 'The taste of the coffee I had back home',
          scores: { TRAD: 2 },
          set: {},
        },
        {
          id: 'Q2_KICK',
          label: 'Something that properly wakes me up',
          scores: { KICK: 2 },
          set: {},
        },
        {
          id: 'Q2_ORIGIN',
          label: 'To know which hills it was grown in',
          scores: { ORIGIN: 4 },
          set: {},
        },
        {
          id: 'Q2_GENTLE',
          label: 'A cup I can have at 5 p.m. and still sleep',
          scores: { GENTLE: 2 },
          set: {},
        },
      ],
    },
    {
      id: 'Q3',
      text: 'How do you feel about chicory?',
      helper:
        'Chicory is a roasted root added to South Indian filter coffee. It makes the decoction darker and thicker.',
      options: [
        {
          id: 'Q3_SWARA',
          label: 'Strong and dark, canteen style',
          scores: {},
          set: { purity: 'swara_70_30' },
        },
        {
          id: 'Q3_RAGA',
          label: 'The usual home filter coffee taste',
          scores: {},
          set: { purity: 'raga_80_20' },
        },
        {
          id: 'Q3_RASA',
          label: 'Just a little',
          scores: {},
          set: { purity: 'rasa_90_10' },
        },
        {
          id: 'Q3_SHUDH',
          label: 'None. Pure coffee only',
          scores: { PURE: 1 },
          set: { purity: 'shudh_100' },
        },
        {
          id: 'Q3_NOT_SURE',
          label: 'Not sure',
          scores: {},
          set: { purity: null },
        },
      ],
    },
    {
      id: 'Q4',
      text: 'What do you brew with?',
      helper: null,
      options: [
        {
          id: 'Q4_FILTER',
          label: 'A South Indian steel filter',
          scores: {},
          set: { format: 'powder', method: 'filter' },
        },
        {
          id: 'Q4_DRIP',
          label: 'A drip coffee machine',
          scores: {},
          set: { format: 'powder', method: 'drip' },
        },
        {
          id: 'Q4_BEANS',
          label: 'I grind my own beans (French press, espresso, pour-over)',
          scores: {},
          set: { format: 'beans', method: 'press' },
        },
        {
          id: 'Q4_NONE',
          label: 'Nothing yet',
          scores: {},
          set: { format: 'powder', method: 'none' },
        },
      ],
    },
    {
      id: 'Q5',
      text: 'How many people drink coffee at home or at work?',
      helper: null,
      options: [
        {
          id: 'Q5_SOLO',
          label: 'Just me',
          scores: {},
          set: { packSize: '250 g' },
        },
        {
          id: 'Q5_SMALL',
          label: '2 to 3 people',
          scores: {},
          set: { packSize: '500 g' },
        },
        {
          id: 'Q5_FAMILY',
          label: '4 or more',
          scores: {},
          set: { packSize: '1 kg' },
        },
        {
          id: 'Q5_OFFICE',
          label: "It's for an office",
          scores: {},
          set: { packSize: '1 kg' },
        },
      ],
    },
  ],

  profiles: [
    {
      id: 'TRAD',
      name: 'Tumbler Traditionalist',
      title: "You're a Tumbler Traditionalist",
      why: 'You want the cup that was made at home: a thick decoction from the steel filter, hot milk, poured until it froths in the davara. This blend mixes robusta with arabica, and the chicory keeps the decoction strong once milk and sugar go in.',
      defaults: { purity: 'raga_80_20' },
      alsoTryFixed: {
        text: 'The same blend in Swara 70:30, if your family made it darker.',
        targetProfileId: 'TRAD',
        purityId: 'swara_70_30',
      },
      additionalNote: null,
      beansNote: null,
    },
    {
      id: 'KICK',
      name: 'Strong-Kick Morning Drinker',
      title: 'You need a coffee that works',
      why: 'A mild cup at 7 a.m. does nothing for you. This is our robusta coffee. Robusta beans generally carry more caffeine than arabica and taste bolder, so the flavour holds up under a lot of milk.',
      defaults: { purity: 'rasa_90_10' },
      alsoTryFixed: {
        text: 'Shudh, for the same coffee with no chicory.',
        targetProfileId: 'KICK',
        purityId: 'shudh_100',
      },
      additionalNote: null,
      beansNote: null,
    },
    {
      id: 'PURE',
      name: 'No-Chicory Purist',
      title: 'You want coffee and nothing else',
      why: "You drink it black or close to it, so nothing should be blended in. This is 100% arabica, smoother and less bitter than robusta, and it doesn't need chicory to round it off.",
      defaults: { purity: 'shudh_100' },
      alsoTryFixed: {
        text: 'The Peaberry, if you want to taste one region on its own.',
        targetProfileId: 'ORIGIN',
        purityId: 'shudh_100',
      },
      additionalNote:
        'Pure coffee decoction looks lighter than chicory blends. Taste it before you add more powder.',
      beansNote: null,
    },
    {
      id: 'ORIGIN',
      name: 'Origin Explorer',
      title: 'You taste where it was grown',
      why: 'You notice when coffee from two different hills tastes different. Start with our Araku Valley Peaberry, a sorted grade where each coffee cherry holds one round bean instead of two flat ones. Then try the Chikmagalur and Nilgiri coffees next to it.',
      defaults: { purity: 'shudh_100' },
      alsoTryFixed: {
        text: 'The Nilgiri Arabica, brewed the same way in the same week.',
        targetProfileId: 'PURE',
        purityId: 'shudh_100',
      },
      additionalNote: null,
      beansNote: null,
    },
    {
      id: 'GENTLE',
      name: 'Gentle Cup',
      title: 'You like it smooth',
      why: "You enjoy coffee without the jitters, or you want an evening cup that won't keep you up. With 40% chicory there is less coffee in each spoon, so each cup has less caffeine, and the decoction comes out dark and smooth.",
      defaults: { purity: 'shruti_60_40' },
      alsoTryFixed: {
        text: 'Swara 70:30, once you want a little more coffee in the cup.',
        targetProfileId: 'TRAD',
        purityId: 'swara_70_30',
      },
      additionalNote: null,
      beansNote:
        'Whole beans come without chicory, so this cup will be stronger than a Shruti blend. Use a little less coffee per cup.',
    },
  ],

  /**
   * Configurable supplier-to-catalogue mapping table.
   * Supplier names are from Madras Coffee. Happy Monk productSlug and sku remain
   * admin-configurable so no unconfirmed SKUs, prices, or unavailable variants are invented.
   * Only PURE -> powder (100% pure coffee) maps by default to Happy Monk's live 'pure-coffee' product.
   */
  productMappings: {
    TRAD: {
      powder: {
        supplierName: 'House Blend Coffee',
        productSlug: null,
        sku: '',
        supportedPurities: ['raga_80_20', 'swara_70_30', 'rasa_90_10', 'shudh_100', 'shruti_60_40'],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
      beans: {
        supplierName: 'Chickmagalur Special Blend Roasted Coffee Beans',
        productSlug: null,
        sku: '',
        supportedPurities: [],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
    },
    KICK: {
      powder: {
        supplierName: 'Special Robusta',
        productSlug: null,
        sku: '',
        supportedPurities: ['rasa_90_10', 'shudh_100', 'raga_80_20', 'swara_70_30'],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
      beans: {
        supplierName: 'Chickmagalur Special Robusta Roasted Coffee Beans',
        productSlug: null,
        sku: '',
        supportedPurities: [],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
    },
    PURE: {
      powder: {
        supplierName: 'Special Arabica',
        productSlug: 'pure-coffee',
        sku: '',
        supportedPurities: ['shudh_100'],
        supportedPackSizes: ['250 g', '500 g'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
      beans: {
        supplierName: 'Chickmagalur Special Arabica Roasted Coffee Beans',
        productSlug: null,
        sku: '',
        supportedPurities: [],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
    },
    ORIGIN: {
      powder: {
        supplierName: 'Araku Valley Special Peaberry Filter Coffee Powder',
        productSlug: null,
        sku: '',
        supportedPurities: ['shudh_100'],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
      beans: {
        supplierName: 'Chickmagalur Special Peaberry Roasted Coffee Beans',
        productSlug: null,
        sku: '',
        supportedPurities: [],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
    },
    GENTLE: {
      powder: {
        supplierName: 'House Blend Coffee',
        productSlug: null,
        sku: '',
        supportedPurities: ['shruti_60_40', 'swara_70_30', 'raga_80_20'],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
      beans: {
        supplierName: 'Chickmagalur Special Arabica Roasted Coffee Beans',
        productSlug: null,
        sku: '',
        supportedPurities: [],
        supportedPackSizes: ['250 g', '500 g', '1 kg'],
        fallbackImage: '/img/coffee.png',
        fallbackHref: '/products/pure-coffee',
      },
    },
  },

  brewTips: {
    filter: {
      label: 'South Indian filter',
      instructions:
        'Pack 3 heaped teaspoons into the top chamber for two cups, add hot water and let it drip for 15 to 20 minutes. Use the decoction within two hours, and never boil the coffee once milk is in.',
      showFilterGuideLink: false,
    },
    drip: {
      label: 'Drip machine',
      instructions:
        'Use about 2 tablespoons per cup and brew as usual. For a filter-coffee style cup, brew it stronger and mix it with hot milk.',
      showFilterGuideLink: false,
    },
    press: {
      label: 'Press or espresso',
      instructions:
        'Grind coarse for a French press, medium-fine for pour-over and fine for espresso. Grind only what you need for each brew.',
      showFilterGuideLink: false,
    },
    none: {
      label: 'None yet',
      instructions:
        'You can start without a filter: steep 2 teaspoons in a cup of hot water for 5 minutes and strain through a fine cloth. A South Indian steel filter gives the proper thick decoction.',
      showFilterGuideLink: true,
      filterGuideLinkLabel: 'How to use a filter.',
    },
  },

  filterGuide: {
    title: 'How to use a South Indian steel filter',
    steps: [
      {
        step: '01',
        heading: 'Measure the powder',
        body: 'Add 3 heaped teaspoons of filter coffee powder into the perforated upper chamber for two cups. Tap gently so the bed is level, and rest the pressing disc lightly on top without packing it hard.',
      },
      {
        step: '02',
        heading: 'Pour just-boiled water',
        body: 'Bring fresh water to a rolling boil, take it off the heat for 15 seconds, and pour slowly over the pressing disc until the upper chamber is about three-quarters full. Cover with the lid.',
      },
      {
        step: '03',
        heading: 'Wait 15 to 20 minutes',
        body: 'Let gravity pull the water through the powder into the lower tumbler. Resist the urge to stir or rush it — the slow drip builds the thick first decoction.',
      },
      {
        step: '04',
        heading: 'Pour with hot milk & froth',
        body: 'Add 2 to 3 tablespoons of fresh decoction to a steel tumbler with sugar to taste, top with steaming hot milk, and pour back and forth between tumbler and davara until a fine froth forms. Never boil the decoction once milk is added.',
      },
    ],
  },

  storageLine:
    "Keep it in an airtight steel or glass container, away from the stove. Don't refrigerate it.",
};
