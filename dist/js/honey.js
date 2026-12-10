/* ==========================================================================
   HAPPY MONK — HONEY COLLECTION & INDIVIDUAL PRODUCT DETAIL CONTROLLER
   Hydrates live CAD variants, inventory, and cart integration from /api/products.
   ========================================================================== */

import { HM } from './storefront.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCad(amount) {
  return `$${Number(amount || 0).toFixed(2)} CAD`;
}

function setupMobileMenu() {
  const btn = document.getElementById('ed-menu-btn');
  const menu = document.getElementById('ed-mobile-menu');
  if (!btn || !menu || btn.dataset.boundMenu) return;
  btn.dataset.boundMenu = '1';
  btn.addEventListener('click', () => {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!isOpen));
    menu.setAttribute('aria-hidden', String(isOpen));
    menu.classList.toggle('is-open', !isOpen);
    document.body.classList.toggle('menu-open', !isOpen);
  });
}

function variantStockBadge(variant, productAvailability) {
  if (productAvailability !== 'available' || !variant || !variant.isEnabled || variant.stock <= 0) {
    return `<span class="hm-stock-pill out-of-stock">Out of Stock</span>`;
  }
  if (variant.stock <= (variant.lowStockThreshold || 8)) {
    return `<span class="hm-stock-pill low-stock">Low Stock · ${variant.stock} left</span>`;
  }
  return `<span class="hm-stock-pill in-stock">In Stock · ${variant.stock} available</span>`;
}

function renderHoneyCard(product) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const enabledVariants = variants.filter((v) => v.isEnabled !== false);
  const sizes = enabledVariants.length > 0
    ? enabledVariants.map((v) => v.label)
    : product.packSizes || [];
  const startingPrice = enabledVariants.length > 0
    ? Math.min(...enabledVariants.map((v) => Number(v.price)))
    : Number(product.price);
  const multiSize = enabledVariants.length > 1;
  const href = `/shop/honey/${encodeURIComponent(product.slug)}`;

  return `
    <a href="${href}" class="hn-card" id="honey-card-${escapeHtml(product.slug)}">
      <div class="hn-card-media">
        ${
          product.subCategory
            ? `<span class="hn-card-badge">${escapeHtml(product.subCategory)}</span>`
            : ''
        }
        <img
          src="${escapeHtml(product.image)}"
          alt="${escapeHtml(product.imageAlt || product.name)}"
          loading="lazy"
        />
      </div>
      <div class="hn-card-body">
        <h2 class="hn-card-name">${escapeHtml(product.name)}</h2>
        <p class="hn-card-desc">${escapeHtml(product.description)}</p>
        <div class="hn-card-specs">
          <span class="hn-card-sizes">
            ${sizes.length === 1 ? 'Size: ' : 'Sizes: '}
            <strong>${escapeHtml(sizes.join(' · ') || 'Unavailable')}</strong>
          </span>
          <span class="hn-card-price">
            ${multiSize ? '<span>From</span>' : ''}${formatCad(startingPrice)}
          </span>
        </div>
        <span class="hn-card-cta">
          <span>View Product</span>
          <span aria-hidden="true">↗</span>
        </span>
      </div>
    </a>
  `;
}

async function initHoneyCollectionPage() {
  const grid = document.getElementById('hn-collection-grid');
  const countEl = document.getElementById('hn-collection-count');
  if (!grid) return;

  try {
    const data = await HM.api('/api/products?category=Honey');
    const honeys = Array.isArray(data.products) ? data.products : [];

    if (countEl) {
      countEl.textContent = `${honeys.length} ${
        honeys.length === 1 ? 'Harvest Variety' : 'Harvest Varieties'
      }`;
    }

    if (honeys.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1;border:1px solid #000;padding:48px 24px;text-align:center;">
          <h2 style="font-family:var(--hn-serif);font-size:28px;margin-bottom:10px;">
            Honey harvests are currently being updated
          </h2>
          <p style="color:#555;margin-bottom:20px;">
            Please check back shortly or explore the rest of our pantry.
          </p>
          <a href="/shop" class="hm-btn-primary" style="display:inline-flex;min-width:200px;">
            Shop the range ↗
          </a>
        </div>
      `;
      return;
    }

    grid.innerHTML = honeys.map(renderHoneyCard).join('');
  } catch (err) {
    grid.innerHTML = `
      <div class="hm-alert is-error" style="grid-column:1/-1;">
        Could not load the Honey Collection: ${escapeHtml(err.message)}
      </div>
    `;
  }
}

function resolveHoneySlugFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('product') || params.get('slug');
  if (querySlug) return querySlug.trim().toLowerCase();

  const parts = window.location.pathname
    .replace(/\/index\.html$/i, '')
    .replace(/\.html$/i, '')
    .replace(/\/+$/, '')
    .split('/')
    .filter(Boolean);
  const honeyIdx = parts.lastIndexOf('honey');
  if (honeyIdx !== -1 && parts[honeyIdx + 1]) {
    return decodeURIComponent(parts[honeyIdx + 1]).toLowerCase();
  }
  return parts[parts.length - 1] || 'bitter-honey';
}

async function initHoneyProductPage() {
  const root = document.getElementById('hn-product-root');
  if (!root) return;

  const slug = resolveHoneySlugFromUrl();

  try {
    const [prodRes, listRes] = await Promise.all([
      HM.api(`/api/products/${encodeURIComponent(slug)}`),
      HM.api('/api/products?category=Honey'),
    ]);

    const product = prodRes.product;
    const settings = prodRes.settings || HM.settings || {};
    const allHoneys = Array.isArray(listRes.products) ? listRes.products : [];
    const related = allHoneys.filter((h) => h.slug !== product.slug);

    if (!product) {
      throw new Error('Honey product not found.');
    }

    // Ensure HM.products includes this product for guest cart calculations
    if (!HM.products.some((p) => p.id === product.id)) {
      HM.products.push(product);
    }

    document.title = `${product.name} — Happy Monk Honey Collection`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && product.description) {
      metaDesc.setAttribute('content', product.description);
    }

    const variants = Array.isArray(product.variants)
      ? product.variants.filter((v) => v.isEnabled !== false)
      : [];

    // Default to first available variant (or first variant)
    let activeVariant =
      variants.find((v) => v.stock > 0) || variants[0] || null;

    // Build deduplicated image gallery from variants & product images
    const galleryItems = [];
    const seenImgs = new Set();
    for (const v of variants) {
      if (v.image && !seenImgs.has(v.image)) {
        seenImgs.add(v.image);
        galleryItems.push({
          src: v.image,
          caption: v.label,
          variantId: v.id,
        });
      }
    }
    for (const img of product.images || [product.image]) {
      if (img && !seenImgs.has(img)) {
        seenImgs.add(img);
        galleryItems.push({ src: img, caption: '', variantId: null });
      }
    }

    const story = product.story || {};
    const distinctivePoints = Array.isArray(story.profilePoints)
      ? story.profilePoints
      : [];
    const showSizeSelector = variants.length > 1;
    const freeThresh = Number(settings.free_shipping_threshold ?? 75);
    const shipFee = Number(settings.shipping_fee ?? 8);

    const activeImage =
      (activeVariant && activeVariant.image) ||
      (galleryItems[0] && galleryItems[0].src) ||
      product.image;

    const isPurchasable =
      product.availability === 'available' &&
      activeVariant &&
      activeVariant.isEnabled !== false &&
      activeVariant.stock > 0;

    root.innerHTML = `
      <nav class="hn-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span class="hn-breadcrumb-sep">/</span>
        <a href="/shop">Shop the range</a>
        <span class="hn-breadcrumb-sep">/</span>
        <a href="/shop/honey">Honey</a>
        <span class="hn-breadcrumb-sep">/</span>
        <span>${escapeHtml(product.name)}</span>
      </nav>

      <section class="hn-pdp-grid" aria-labelledby="hn-pdp-title">
        <!-- LEFT SIDE: Large Product Image & Gallery -->
        <div>
          <div class="hn-gallery-stage">
            <img
              src="${escapeHtml(activeImage)}"
              alt="${escapeHtml(product.imageAlt || product.name)}"
              class="hn-gallery-main-img"
              id="hn-gallery-main-img"
            />
          </div>
          ${
            galleryItems.length > 1
              ? `
                <div class="hn-gallery-thumbs" id="hn-gallery-thumbs">
                  ${galleryItems
                    .map(
                      (g, idx) => `
                    <button
                      type="button"
                      class="hn-thumb-btn ${g.src === activeImage ? 'is-active' : ''}"
                      data-gallery-idx="${idx}"
                      data-gallery-src="${escapeHtml(g.src)}"
                      data-gallery-variant="${g.variantId || ''}"
                      aria-label="View ${escapeHtml(g.caption || `image ${idx + 1}`)}"
                    >
                      <img src="${escapeHtml(g.src)}" alt="${escapeHtml(product.name)} ${escapeHtml(g.caption)}" />
                      ${
                        g.caption
                          ? `<span class="hn-thumb-caption">${escapeHtml(g.caption)}</span>`
                          : ''
                      }
                    </button>
                  `
                    )
                    .join('')}
                </div>
              `
              : ''
          }
          <p class="hn-concept-caption">
            Visual reference: Packaging concept only. Product claims, artwork and colours require final verification before publication.
          </p>
        </div>

        <!-- RIGHT SIDE: Product Info, Live Variant Pricing, Quantity & Cart -->
        <div>
          <p class="hn-eyebrow">${escapeHtml(
            product.subCategory || 'KODAGU HONEY'
          )}</p>
          <h1 class="hn-pdp-title" id="hn-pdp-title">${escapeHtml(product.name)}</h1>
          <p class="hn-pdp-desc">${escapeHtml(product.description)}</p>

          <div class="hn-pdp-price-row">
            <div>
              <div>
                <span class="hn-pdp-price" id="hn-pdp-price">
                  $${Number(activeVariant ? activeVariant.price : product.price).toFixed(2)}
                </span>
                <span class="hn-pdp-currency">CAD</span>
              </div>
              <div class="hn-pdp-sku" id="hn-pdp-sku">
                ${activeVariant ? `SKU: ${escapeHtml(activeVariant.sku)}` : ''}
              </div>
            </div>
            <div id="hn-pdp-availability">
              ${variantStockBadge(activeVariant, product.availability)}
            </div>
          </div>

          ${
            showSizeSelector
              ? `
                <div class="hn-field-block">
                  <div class="hn-field-label">
                    <span>Select Jar Size</span>
                    <span id="hn-selected-size-label" style="color:var(--hn-amber-deep);">${escapeHtml(
                      activeVariant ? activeVariant.label : ''
                    )}</span>
                  </div>
                  <div class="hn-size-grid" id="hn-size-selector" role="radiogroup" aria-label="Select jar weight">
                    ${variants
                      .map((v) => {
                        const isSelected = activeVariant && v.id === activeVariant.id;
                        const disabled = v.stock <= 0 || product.availability !== 'available';
                        return `
                          <button
                            type="button"
                            class="hn-size-btn ${isSelected ? 'is-selected' : ''}"
                            data-variant-id="${v.id}"
                            role="radio"
                            aria-checked="${isSelected ? 'true' : 'false'}"
                            ${disabled ? 'disabled' : ''}
                          >
                            <span class="hn-size-weight">${escapeHtml(v.label)}</span>
                            <span class="hn-size-price">
                              ${formatCad(v.price)}${disabled ? ' · Out of stock' : ''}
                            </span>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                </div>
              `
              : activeVariant
              ? `
                <div class="hn-field-block">
                  <div class="hn-single-weight-line">
                    <span style="text-transform:uppercase;letter-spacing:0.12em;font-size:11px;font-weight:600;color:#555;">
                      Net Weight
                    </span>
                    <strong>${escapeHtml(activeVariant.label)}</strong>
                  </div>
                </div>
              `
              : ''
          }

          <div class="hn-field-block">
            <div class="hn-field-label">
              <span>Quantity</span>
            </div>
            <div class="hn-purchase-row">
              <div class="hm-qty-control">
                <button
                  type="button"
                  class="hm-qty-btn"
                  id="hn-qty-dec"
                  aria-label="Decrease quantity"
                  ${!isPurchasable ? 'disabled' : ''}
                >−</button>
                <input
                  type="number"
                  class="hm-qty-input"
                  id="hn-qty-input"
                  value="1"
                  min="1"
                  max="${Math.max(1, activeVariant ? activeVariant.stock : 1)}"
                  ${!isPurchasable ? 'disabled' : ''}
                />
                <button
                  type="button"
                  class="hm-qty-btn"
                  id="hn-qty-inc"
                  aria-label="Increase quantity"
                  ${!isPurchasable ? 'disabled' : ''}
                >+</button>
              </div>

              <button
                type="button"
                class="hm-btn-primary"
                id="hn-add-to-cart"
                ${!isPurchasable ? 'disabled' : ''}
              >
                ${isPurchasable ? 'Add to Cart' : 'Currently Unavailable'}
              </button>

              ${
                isPurchasable
                  ? `<button type="button" class="hm-btn-secondary" id="hn-buy-now">Buy Now ↗</button>`
                  : ''
              }
            </div>
          </div>

          <div class="hn-delivery-box">
            <div class="hn-delivery-box-title">Delivery &amp; Order Information</div>
            <ul class="hn-delivery-list">
              <li>Standard Canadian shipping: <strong>${formatCad(shipFee)}</strong> (Free on orders over <strong>${formatCad(freeThresh)}</strong>).</li>
              <li>Payment options at checkout: Cash on Delivery or Interac e-Transfer.</li>
              <li>Packed in glass jars with protective transit cushioning.</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- BELOW MAIN SECTION: STORY & DISTINCTIVE CHARACTER -->
      <section class="hn-story-band">
        <div>
          <p class="hn-eyebrow">PRODUCT STORY</p>
          <h2 class="hn-section-heading">${escapeHtml(
            product.kitchenHeading || 'From the Forests of Kodagu'
          )}</h2>
          <p class="hn-story-copy">
            ${escapeHtml(story.storyText || product.description)}
          </p>
        </div>
        <div>
          <p class="hn-eyebrow">CHARACTER &amp; HARVEST</p>
          <h2 class="hn-section-heading">${escapeHtml(
            story.profileHeading || 'What makes this honey distinctive'
          )}</h2>
          <ul class="hn-distinctive-list">
            ${
              distinctivePoints.length > 0
                ? distinctivePoints
                    .map((pt) => `<li>${escapeHtml(pt)}</li>`)
                    .join('')
                : `<li>${escapeHtml(product.description)}</li>`
            }
          </ul>
        </div>
      </section>

      <!-- PRODUCT DETAILS TABLE -->
      <section class="hn-details-band" aria-labelledby="hn-details-heading">
        <p class="hn-eyebrow">SPECIFICATIONS</p>
        <h2 class="hn-section-heading" id="hn-details-heading">Product Details</h2>
        <dl class="hn-spec-grid">
          <div class="hn-spec-row">
            <dt>Category</dt>
            <dd>${escapeHtml(product.category)}${
              product.subCategory ? ` · ${escapeHtml(product.subCategory)}` : ''
            }</dd>
          </div>
          <div class="hn-spec-row">
            <dt>Origin</dt>
            <dd>${escapeHtml(story.origin || 'Kodagu, Western Ghats')}</dd>
          </div>
          <div class="hn-spec-row">
            <dt>Available Sizes</dt>
            <dd>${escapeHtml(
              variants.map((v) => `${v.label} (${formatCad(v.price)})`).join(' · ')
            )}</dd>
          </div>
          <div class="hn-spec-row">
            <dt>Selected SKU</dt>
            <dd id="hn-detail-sku">${escapeHtml(
              activeVariant ? activeVariant.sku : '—'
            )}</dd>
          </div>
          <div class="hn-spec-row">
            <dt>Currency</dt>
            <dd>CAD (Canadian Dollar)</dd>
          </div>
          <div class="hn-spec-row">
            <dt>Packaging Status</dt>
            <dd>Concept reference — pending final approval</dd>
          </div>
        </dl>
      </section>

      <!-- RELATED HONEY PRODUCTS -->
      ${
        related.length > 0
          ? `
            <section class="hn-related-section" aria-labelledby="hn-related-heading">
              <div class="hn-related-head">
                <div>
                  <p class="hn-eyebrow">MORE FROM KODAGU</p>
                  <h2 class="hn-section-heading" id="hn-related-heading" style="margin-bottom:0;">
                    Related Honey Products
                  </h2>
                </div>
                <a href="/shop/honey" class="link">View all honey varieties <span class="arrow" aria-hidden="true">↗</span></a>
              </div>
              <div class="hn-related-grid">
                ${related.slice(0, 4).map(renderHoneyCard).join('')}
              </div>
            </section>
          `
          : ''
      }

      <div class="hn-verification-notice" role="note">
        <div>
          <strong>Verification Notice</strong>
          ${escapeHtml(
            story.packagingNotice ||
              'Packaging concepts only. Product claims, artwork and colours require final verification before publication.'
          )}
        </div>
      </div>

      <div class="hn-continue-bar">
        <a href="/shop/honey" class="link">← Back to Honey Collection</a>
        <a href="/shop" class="link">Continue Shopping <span class="arrow" aria-hidden="true">↗</span></a>
      </div>
    `;

    // Interactive Image Switcher
    const mainImg = document.getElementById('hn-gallery-main-img');
    const setGalleryImage = (src) => {
      if (!mainImg || !src || mainImg.getAttribute('src') === src) return;
      mainImg.classList.add('is-fading');
      setTimeout(() => {
        mainImg.src = src;
        mainImg.classList.remove('is-fading');
      }, 140);
      root.querySelectorAll('.hn-thumb-btn').forEach((btn) => {
        btn.classList.toggle(
          'is-active',
          btn.getAttribute('data-gallery-src') === src
        );
      });
    };

    // Interactive Variant Selection
    const priceEl = document.getElementById('hn-pdp-price');
    const skuEl = document.getElementById('hn-pdp-sku');
    const detailSkuEl = document.getElementById('hn-detail-sku');
    const availEl = document.getElementById('hn-pdp-availability');
    const sizeLabelEl = document.getElementById('hn-selected-size-label');
    const qtyInput = document.getElementById('hn-qty-input');
    const decBtn = document.getElementById('hn-qty-dec');
    const incBtn = document.getElementById('hn-qty-inc');
    const addBtn = document.getElementById('hn-add-to-cart');
    const buyNowBtn = document.getElementById('hn-buy-now');

    const selectVariant = (variantId) => {
      const next = variants.find((v) => v.id === Number(variantId));
      if (!next) return;
      activeVariant = next;

      if (priceEl) priceEl.textContent = `$${Number(next.price).toFixed(2)}`;
      if (skuEl) skuEl.textContent = `SKU: ${next.sku}`;
      if (detailSkuEl) detailSkuEl.textContent = next.sku;
      if (sizeLabelEl) sizeLabelEl.textContent = next.label;
      if (availEl) {
        availEl.innerHTML = variantStockBadge(next, product.availability);
      }
      if (next.image) setGalleryImage(next.image);

      const canBuy =
        product.availability === 'available' && next.isEnabled !== false && next.stock > 0;
      if (qtyInput) {
        qtyInput.max = String(Math.max(1, next.stock));
        const currentQty = parseInt(qtyInput.value, 10) || 1;
        qtyInput.value = String(Math.min(Math.max(1, currentQty), Math.max(1, next.stock)));
        qtyInput.disabled = !canBuy;
      }
      if (decBtn) decBtn.disabled = !canBuy;
      if (incBtn) incBtn.disabled = !canBuy;
      if (addBtn) {
        addBtn.disabled = !canBuy;
        addBtn.textContent = canBuy ? 'Add to Cart' : 'Out of Stock';
      }
      if (buyNowBtn) buyNowBtn.disabled = !canBuy;

      root.querySelectorAll('[data-variant-id]').forEach((btn) => {
        const match = Number(btn.getAttribute('data-variant-id')) === next.id;
        btn.classList.toggle('is-selected', match);
        btn.setAttribute('aria-checked', match ? 'true' : 'false');
      });
    };

    root.querySelectorAll('[data-variant-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectVariant(Number(btn.getAttribute('data-variant-id')));
      });
    });

    root.querySelectorAll('.hn-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-gallery-src');
        const vId = btn.getAttribute('data-gallery-variant');
        setGalleryImage(src);
        if (vId && showSizeSelector) {
          const targetVar = variants.find((v) => v.id === Number(vId));
          if (targetVar && targetVar.stock > 0) {
            selectVariant(targetVar.id);
          }
        }
      });
    });

    if (decBtn && qtyInput) {
      decBtn.addEventListener('click', () => {
        const cur = parseInt(qtyInput.value, 10) || 1;
        qtyInput.value = String(Math.max(1, cur - 1));
      });
    }
    if (incBtn && qtyInput) {
      incBtn.addEventListener('click', () => {
        const cur = parseInt(qtyInput.value, 10) || 1;
        const max = activeVariant ? activeVariant.stock : product.stock;
        qtyInput.value = String(Math.min(Math.max(1, max), cur + 1));
      });
    }

    const buildCartPayload = () => {
      const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10) || 1);
      return {
        productId: product.id,
        slug: product.slug,
        variantId: activeVariant ? activeVariant.id : null,
        packSize: activeVariant ? activeVariant.label : product.packSizes[0],
        quantity: qty,
        variantMeta: activeVariant
          ? {
              variantId: activeVariant.id,
              sku: activeVariant.sku,
              weightG: activeVariant.weightG,
              currency: activeVariant.currency || 'CAD',
            }
          : null,
      };
    };

    if (addBtn) {
      addBtn.addEventListener('click', async () => {
        if (!activeVariant) return;
        addBtn.disabled = true;
        const prev = addBtn.textContent;
        addBtn.textContent = 'Adding…';
        try {
          await HM.addToCart(buildCartPayload());
          addBtn.textContent = 'Added ✓';
          setTimeout(() => {
            addBtn.textContent = prev;
            addBtn.disabled = false;
          }, 900);
        } catch (err) {
          HM.showToast({ title: 'Cannot Add to Cart', message: err.message });
          addBtn.textContent = prev;
          addBtn.disabled = false;
        }
      });
    }

    if (buyNowBtn) {
      buyNowBtn.addEventListener('click', async () => {
        if (!activeVariant) return;
        buyNowBtn.disabled = true;
        try {
          await HM.addToCart(buildCartPayload());
          HM.proceedToCheckout();
        } catch (err) {
          HM.showToast({ title: 'Cannot Proceed', message: err.message });
          buyNowBtn.disabled = false;
        }
      });
    }
  } catch (err) {
    root.innerHTML = `
      <div style="border:1px solid #000;padding:56px 24px;text-align:center;">
        <p class="hn-eyebrow" style="justify-content:center;">KODAGU HONEY COLLECTION</p>
        <h1 style="font-family:var(--hn-serif);font-size:34px;margin-bottom:12px;">
          Honey variety not found
        </h1>
        <p style="color:#555;margin-bottom:24px;">${escapeHtml(err.message)}</p>
        <a href="/shop/honey" class="hm-btn-primary" style="display:inline-flex;min-width:220px;">
          Browse Honey Collection ↗
        </a>
      </div>
    `;
  }
}

function boot() {
  setupMobileMenu();
  if (document.body.classList.contains('honey-collection-page')) {
    initHoneyCollectionPage();
  } else if (document.body.classList.contains('honey-product-page')) {
    initHoneyProductPage();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
