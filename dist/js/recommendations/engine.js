/**
 * Happy Monk Reusable Recommendation Engine
 * Category-agnostic scoring, tie-breaking, attribute resolution, and catalogue mapping.
 * Can power coffee, honey, spices, and ghee by supplying each category's config module.
 */

export function normalizePackSize(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

/**
 * Find the matching pack-size string inside a product's configured packSizes array
 * (handles '250 g' <-> '250g', '1 kg' <-> '1kg').
 */
export function findMatchingPackSize(requestedPack, productPackSizes = []) {
  const normReq = normalizePackSize(requestedPack);
  if (!normReq || !Array.isArray(productPackSizes)) return null;
  for (const ps of productPackSizes) {
    if (normalizePackSize(ps) === normReq) {
      return ps;
    }
  }
  return null;
}

/**
 * Resolve a single profile+format slot against config defaults, admin overrides, and live catalogue products.
 */
function resolveSlotMapping(
  config,
  profileId,
  formatId,
  catalogProducts = [],
  mappingOverrides = {}
) {
  const baseMapping =
    (config.productMappings &&
      config.productMappings[profileId] &&
      config.productMappings[profileId][formatId]) ||
    {};
  const overrideKey = `${profileId}:${formatId}`;
  const override =
    (mappingOverrides && mappingOverrides[overrideKey]) ||
    (mappingOverrides &&
      mappingOverrides[profileId] &&
      mappingOverrides[profileId][formatId]) ||
    {};

  const merged = {
    supplierName: override.supplierName || baseMapping.supplierName || '',
    productSlug:
      override.productSlug !== undefined
        ? override.productSlug
        : baseMapping.productSlug ?? null,
    productId:
      override.productId !== undefined ? override.productId : null,
    sku: override.sku !== undefined ? String(override.sku || '').trim() : String(baseMapping.sku || '').trim(),
    supportedPurities: Array.isArray(override.supportedPurities)
      ? override.supportedPurities
      : Array.isArray(baseMapping.supportedPurities)
      ? baseMapping.supportedPurities
      : [],
    supportedPackSizes: Array.isArray(override.supportedPackSizes)
      ? override.supportedPackSizes
      : Array.isArray(baseMapping.supportedPackSizes)
      ? baseMapping.supportedPackSizes
      : [],
    fallbackImage: baseMapping.fallbackImage || '/img/coffee.png',
    fallbackHref: baseMapping.fallbackHref || '/shop',
  };

  let matchedProduct = null;
  if (Array.isArray(catalogProducts) && catalogProducts.length > 0) {
    if (merged.productId) {
      matchedProduct = catalogProducts.find(
        (p) => Number(p.id) === Number(merged.productId)
      );
    }
    if (!matchedProduct && merged.productSlug) {
      matchedProduct = catalogProducts.find(
        (p) => p.slug === merged.productSlug
      );
    }
  }

  return {
    ...merged,
    matchedProduct: matchedProduct || null,
    isMappedToCatalog: Boolean(matchedProduct),
  };
}

/**
 * Evaluate a completed quiz against a category config.
 *
 * @param {object} config - Category config (e.g. COFFEE_RECOMMENDATION_CONFIG)
 * @param {Record<string, string>} answers - Map of questionId -> selected optionId
 * @param {Array<object>} catalogProducts - Live products from /api/products
 * @param {object} mappingOverrides - Optional admin-configured mapping overrides from DB
 */
export function evaluateRecommendation(
  config,
  answers = {},
  catalogProducts = [],
  mappingOverrides = {}
) {
  if (!config || !Array.isArray(config.profiles) || !Array.isArray(config.questions)) {
    throw new Error('Invalid recommendation category configuration.');
  }

  // 1. Initialize profile scores
  const scores = {};
  for (const p of config.profiles) {
    scores[p.id] = 0;
  }

  // 2. Tally scores and extract attributes
  const attributes = {
    purity: null,
    format: 'powder',
    method: 'filter',
    packSize: config.packSizes ? config.packSizes[0] : '250 g',
  };

  const selectedAnswers = {};
  let tieBreakProfileId = null;

  for (const question of config.questions) {
    const selectedOptionId = answers[question.id];
    const option = question.options.find((opt) => opt.id === selectedOptionId);
    if (!option) {
      throw new Error(`Missing answer for ${question.id}.`);
    }

    selectedAnswers[question.id] = {
      questionId: question.id,
      questionText: question.text,
      optionId: option.id,
      optionLabel: option.label,
    };

    if (option.scores && typeof option.scores === 'object') {
      for (const [profileId, pts] of Object.entries(option.scores)) {
        if (profileId in scores) {
          scores[profileId] += Number(pts) || 0;
          if (question.id === config.tieBreakQuestionId && Number(pts) > 0) {
            tieBreakProfileId = profileId;
          }
        }
      }
    }

    if (option.set && typeof option.set === 'object') {
      for (const [attrKey, attrVal] of Object.entries(option.set)) {
        attributes[attrKey] = attrVal;
      }
    }
  }

  // 3. Pick winning profile (highest total; on tie, Q1 profile wins)
  let highestScore = -Infinity;
  for (const p of config.profiles) {
    if (scores[p.id] > highestScore) {
      highestScore = scores[p.id];
    }
  }

  const topTied = config.profiles.filter((p) => scores[p.id] === highestScore);
  let winner = topTied[0];
  if (topTied.length > 1 && tieBreakProfileId) {
    const q1Winner = topTied.find((p) => p.id === tieBreakProfileId);
    if (q1Winner) winner = q1Winner;
  }

  // 4. Determine second-highest scoring profile for "Also Try"
  const otherScorers = config.profiles
    .filter((p) => p.id !== winner.id && scores[p.id] > 0)
    .sort((a, b) => {
      if (scores[b.id] !== scores[a.id]) return scores[b.id] - scores[a.id];
      if (a.id === tieBreakProfileId) return -1;
      if (b.id === tieBreakProfileId) return 1;
      return 0;
    });

  const runnerUpProfile = otherScorers.length > 0 ? otherScorers[0] : null;

  // 5. Resolve format, purity (hidden for whole beans), brew tip, and pack size
  const formatId = attributes.format === 'beans' ? 'beans' : 'powder';
  const formatObj =
    (config.formats && config.formats[formatId]) || {
      id: formatId,
      label: formatId === 'beans' ? 'Whole beans' : 'Filter powder',
    };

  const showPurity = formatId !== 'beans';
  const resolvedPurityId = showPurity
    ? attributes.purity || (winner.defaults && winner.defaults.purity) || null
    : null;
  const purityObj =
    showPurity && resolvedPurityId && config.purities && config.purities[resolvedPurityId]
      ? config.purities[resolvedPurityId]
      : null;

  const packSize = attributes.packSize || '250 g';
  const brewMethodId = attributes.method || 'filter';
  const brewTip =
    (config.brewTips && config.brewTips[brewMethodId]) ||
    (config.brewTips && config.brewTips.filter) || {
      label: 'Standard brew',
      instructions: '',
      showFilterGuideLink: false,
    };

  // 6. Resolve mapped product & verify real-time availability/variant compatibility
  const slot = resolveSlotMapping(
    config,
    winner.id,
    formatId,
    catalogProducts,
    mappingOverrides
  );

  const liveProduct = slot.matchedProduct;
  const availabilityReasons = [];
  let matchedCatalogPackSize = null;

  if (!liveProduct) {
    availabilityReasons.push(
      `Supplier product "${slot.supplierName}" is not yet mapped to an active Happy Monk storefront SKU.`
    );
  } else {
    if (liveProduct.availability !== 'available' || Number(liveProduct.stock) <= 0) {
      availabilityReasons.push(`${liveProduct.name} is currently out of stock.`);
    }
    matchedCatalogPackSize = findMatchingPackSize(packSize, liveProduct.packSizes);
    if (!matchedCatalogPackSize) {
      availabilityReasons.push(
        `Pack size "${packSize}" is not yet configured for ${liveProduct.name} (currently available in: ${(liveProduct.packSizes || []).join(', ')}).`
      );
    }
    if (
      showPurity &&
      purityObj &&
      Array.isArray(slot.supportedPurities) &&
      slot.supportedPurities.length > 0 &&
      !slot.supportedPurities.includes(purityObj.id)
    ) {
      availabilityReasons.push(
        `Purity variant "${purityObj.label}" is not yet configured for ${liveProduct.name}.`
      );
    }
  }

  const isPurchasable = availabilityReasons.length === 0 && Boolean(liveProduct);
  const needsAdminConfig =
    !liveProduct ||
    !matchedCatalogPackSize ||
    (showPurity &&
      purityObj &&
      Array.isArray(slot.supportedPurities) &&
      slot.supportedPurities.length > 0 &&
      !slot.supportedPurities.includes(purityObj.id));

  // Build variant string for existing Happy Monk cart
  const variantParts = [packSize, formatObj.label];
  if (showPurity && purityObj) {
    variantParts.push(purityObj.label);
  }
  const cartVariantLabel = variantParts.join(' · ');

  // 7. Resolve "Also Try" recommendation
  let alsoTry;
  if (runnerUpProfile) {
    const runnerSlot = resolveSlotMapping(
      config,
      runnerUpProfile.id,
      formatId,
      catalogProducts,
      mappingOverrides
    );
    const runnerPurityId =
      showPurity && runnerUpProfile.defaults ? runnerUpProfile.defaults.purity : null;
    const runnerPurity =
      runnerPurityId && config.purities ? config.purities[runnerPurityId] : null;
    const productName = runnerSlot.matchedProduct
      ? runnerSlot.matchedProduct.name
      : runnerSlot.supplierName;
    const href = runnerSlot.matchedProduct
      ? `/products/${runnerSlot.matchedProduct.slug}`
      : '/shop';

    alsoTry = {
      source: 'runner_up',
      profileId: runnerUpProfile.id,
      profileName: runnerUpProfile.name,
      productName,
      purityLabel: runnerPurity ? runnerPurity.label : null,
      text: `${runnerUpProfile.name} — ${productName}${
        runnerPurity ? ` (${runnerPurity.label})` : ''
      }. ${runnerUpProfile.title}.`,
      href,
      isMappedToCatalog: runnerSlot.isMappedToCatalog,
    };
  } else {
    const fixed = winner.alsoTryFixed || {};
    const targetProfileId = fixed.targetProfileId || winner.id;
    const targetSlot = resolveSlotMapping(
      config,
      targetProfileId,
      formatId,
      catalogProducts,
      mappingOverrides
    );
    const href = targetSlot.matchedProduct
      ? `/products/${targetSlot.matchedProduct.slug}`
      : '/shop';

    alsoTry = {
      source: 'fixed',
      profileId: targetProfileId,
      profileName: null,
      productName: targetSlot.matchedProduct
        ? targetSlot.matchedProduct.name
        : targetSlot.supplierName,
      purityLabel:
        fixed.purityId && config.purities && config.purities[fixed.purityId]
          ? config.purities[fixed.purityId].label
          : null,
      text: fixed.text || '',
      href,
      isMappedToCatalog: targetSlot.isMappedToCatalog,
    };
  }

  // 8. Profile-specific notes
  const notes = [];
  if (winner.additionalNote) {
    notes.push({ type: 'profile', text: winner.additionalNote });
  }
  if (formatId === 'beans' && winner.beansNote) {
    notes.push({ type: 'beans', text: winner.beansNote });
  }

  return {
    category: config.category,
    scores,
    answers: selectedAnswers,
    profile: {
      id: winner.id,
      name: winner.name,
      title: winner.title,
      why: winner.why,
    },
    attributes: {
      format: formatObj,
      showPurity,
      purity: purityObj,
      packSize,
      brewMethod: {
        id: brewMethodId,
        ...brewTip,
      },
    },
    recommendation: {
      displayName: liveProduct
        ? liveProduct.name
        : slot.supplierName,
      supplierProductName: slot.supplierName,
      image: liveProduct ? liveProduct.image : slot.fallbackImage,
      imageAlt: liveProduct
        ? liveProduct.imageAlt || liveProduct.name
        : slot.supplierName,
      productId: liveProduct ? liveProduct.id : null,
      productSlug: liveProduct ? liveProduct.slug : null,
      sku: slot.sku || '',
      price: liveProduct ? Number(liveProduct.price) : null,
      stock: liveProduct ? Number(liveProduct.stock) : 0,
      catalogProduct: liveProduct || null,
      isMappedToCatalog: slot.isMappedToCatalog,
      isPurchasable,
      needsAdminConfig,
      availabilityReasons,
      cartVariantLabel,
      matchedCatalogPackSize,
      variantMeta: {
        format: formatObj.label,
        formatId: formatObj.id,
        purity: purityObj ? purityObj.label : null,
        purityId: purityObj ? purityObj.id : null,
        packSize,
        profileId: winner.id,
        sku: slot.sku || '',
        supplierProductName: slot.supplierName,
      },
    },
    notes,
    alsoTry,
    storageLine: config.storageLine,
  };
}
