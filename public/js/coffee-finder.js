/* ==========================================================================
   HAPPY MONK — COFFEE FINDER PAGE CONTROLLER (/coffee-finder)
   Uses reusable recommendationEngine.js + data/recommendations/coffee.js
   ========================================================================== */

import { HM } from './storefront.js';
import { COFFEE_RECOMMENDATION_CONFIG } from './recommendations/coffee.js';
import { evaluateRecommendation } from './recommendations/engine.js';

const STATE_STORAGE_KEY = 'hm_coffee_finder_state_v1';
const ANON_SESSION_KEY = 'hm_anon_quiz_session_v1';

function getOrCreateAnonSessionKey() {
  try {
    let key = localStorage.getItem(ANON_SESSION_KEY);
    if (!key) {
      key = `anon-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 10)}`;
      localStorage.setItem(ANON_SESSION_KEY, key);
    }
    return key;
  } catch (_) {
    return `anon-${Date.now()}`;
  }
}

function loadSavedState() {
  try {
    const raw = sessionStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (_) {}
  return null;
}

function saveState(state) {
  try {
    sessionStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function clearSavedState() {
  try {
    sessionStorage.removeItem(STATE_STORAGE_KEY);
  } catch (_) {}
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initMobileMenu() {
  const menuBtn = document.getElementById('ed-menu-btn');
  const mobileMenu = document.getElementById('ed-mobile-menu');
  if (!menuBtn || !mobileMenu) return;

  const closeMenu = () => {
    document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    mobileMenu.setAttribute('aria-hidden', 'true');
  };

  menuBtn.addEventListener('click', () => {
    const isOpen = document.body.classList.contains('menu-open');
    if (isOpen) return closeMenu();
    document.body.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Close menu');
    mobileMenu.setAttribute('aria-hidden', 'false');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  document.querySelectorAll('[data-return-home]').forEach((link) => {
    link.addEventListener('click', () => {
      try {
        sessionStorage.setItem('hm-return-home', '1');
      } catch (_) {}
    });
  });
}

function openFilterGuideModal(guide) {
  const existing = document.getElementById('cf-filter-guide-modal');
  if (existing) existing.remove();

  const wrap = document.createElement('div');
  wrap.id = 'cf-filter-guide-modal';
  wrap.className = 'hm-modal-backdrop';
  wrap.innerHTML = `
    <div class="hm-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(guide.title)}" style="max-width:640px;">
      <div class="hm-modal-head">
        <div>
          <span style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.7);">BREWING GUIDE</span>
          <h2 class="hm-modal-title">${escapeHtml(guide.title)}</h2>
        </div>
        <button type="button" class="hm-cart-close" data-close-guide aria-label="Close guide">✕</button>
      </div>
      <div class="hm-modal-body">
        <div style="display:flex;flex-direction:column;gap:20px;">
          ${guide.steps
            .map(
              (s) => `
            <div style="display:grid;grid-template-columns:42px 1fr;gap:14px;padding-bottom:18px;border-bottom:1px solid #e4e4e7;">
              <span style="font-size:12px;font-weight:700;letter-spacing:0.14em;color:#555;padding-top:4px;">${escapeHtml(s.step)}</span>
              <div>
                <h3 style="font-family:var(--hm-serif);font-size:22px;line-height:1.15;margin-bottom:6px;">${escapeHtml(s.heading)}</h3>
                <p style="font-size:15px;line-height:1.6;color:#262626;">${escapeHtml(s.body)}</p>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
        <div style="margin-top:24px;text-align:right;">
          <button type="button" class="hm-btn-primary" data-close-guide style="min-width:140px;height:44px;">Got it</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelectorAll('[data-close-guide]').forEach((b) =>
    b.addEventListener('click', close)
  );
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) close();
  });
}

async function initCoffeeFinder() {
  initMobileMenu();

  const root = document.getElementById('cf-app-root');
  if (!root) return;

  const config = COFFEE_RECOMMENDATION_CONFIG;
  let catalogProducts = [];
  let mappingOverrides = {};
  let loggedSignature = null;

  // Fetch live products + admin-configured recommendation mappings
  try {
    const res = await fetch('/api/recommendations/coffee/config', {
      credentials: 'same-origin',
    });
    if (res.ok) {
      const data = await res.json();
      catalogProducts = Array.isArray(data.products) ? data.products : [];
      mappingOverrides = data.mappings || {};
    }
  } catch (_) {}

  // Fallback to HM.products if already loaded
  if (catalogProducts.length === 0 && Array.isArray(HM.products) && HM.products.length > 0) {
    catalogProducts = HM.products;
  }

  // Restore saved progress from sessionStorage
  const saved = loadSavedState();
  const state = {
    screen: saved && saved.screen ? saved.screen : 'intro', // 'intro' | 'question' | 'loading' | 'result'
    questionIndex:
      saved && typeof saved.questionIndex === 'number'
        ? Math.max(0, Math.min(config.questions.length - 1, saved.questionIndex))
        : 0,
    answers: saved && saved.answers ? { ...saved.answers } : {},
    validationError: '',
  };

  if (state.screen === 'loading') {
    state.screen = 'result';
  }

  function persist() {
    saveState({
      screen: state.screen,
      questionIndex: state.questionIndex,
      answers: state.answers,
    });
  }

  async function logQuizSubmission(result) {
    const signature = JSON.stringify(state.answers);
    if (loggedSignature === signature) return;
    loggedSignature = signature;

    try {
      await HM.api('/api/recommendations/log', {
        method: 'POST',
        body: JSON.stringify({
          category: config.category,
          sessionKey: getOrCreateAnonSessionKey(),
          answers: result.answers,
          scores: result.scores,
          winningProfile: result.profile.id,
          recommendedProductName: result.recommendation.displayName,
          recommendedProductId: result.recommendation.productId,
          recommendedSku: result.recommendation.sku,
          purity: result.attributes.showPurity && result.attributes.purity
            ? result.attributes.purity.label
            : null,
          format: result.attributes.format.label,
          brewMethod: result.attributes.brewMethod.label,
          packSize: result.attributes.packSize,
        }),
      });
    } catch (_) {
      // Non-blocking: logging failure should never block the customer's recommendation
    }
  }

  function renderIntro() {
    root.innerHTML = `
      <section class="cf-screen" aria-labelledby="cf-intro-heading">
        <div style="margin-bottom:20px;">
          <a href="/shop" class="link story-home-link">
            <span class="arrow-left" aria-hidden="true">←</span> Shop the range
          </a>
        </div>

        <div class="cf-intro-grid">
          <div>
            <p class="cf-intro-eyebrow">${escapeHtml(config.intro.eyebrow)}</p>
            <h1 class="cf-intro-title" id="cf-intro-heading">${escapeHtml(config.intro.headline)}</h1>
            <p class="cf-intro-sub">${escapeHtml(config.intro.subtitle)}</p>

            <button type="button" class="cf-start-btn" id="cf-start-btn">
              <span>${escapeHtml(config.intro.ctaLabel)}</span>
              <span aria-hidden="true">→</span>
            </button>

            <div class="cf-intro-meta">
              <span>5 Questions</span>
              <span>Under 1 Minute</span>
              <span>Blend · Chicory · Format · Pack</span>
            </div>
          </div>

          <figure class="cf-intro-media">
            <img
              src="/img/coffee.png"
              alt="South Indian filter coffee being poured into a traditional steel davara"
              width="1024"
              height="1024"
            />
          </figure>
        </div>
      </section>
    `;

    document.getElementById('cf-start-btn').addEventListener('click', () => {
      state.screen = 'question';
      state.questionIndex = 0;
      state.validationError = '';
      persist();
      render();
    });
  }

  function renderQuestion() {
    const total = config.questions.length;
    const idx = state.questionIndex;
    const q = config.questions[idx];
    const selectedOptionId = state.answers[q.id] || null;
    const pct = Math.round(((idx + 1) / total) * 100);
    const isLast = idx === total - 1;

    root.innerHTML = `
      <section class="cf-screen cf-quiz-card" aria-labelledby="cf-q-heading">
        <div class="cf-progress-head">
          <span>Question ${idx + 1} of ${total}</span>
          <span>${pct}%</span>
        </div>
        <div class="cf-progress-track" role="progressbar" aria-valuenow="${idx + 1}" aria-valuemin="1" aria-valuemax="${total}">
          <div class="cf-progress-fill" style="width:${pct}%;"></div>
        </div>

        <h1 class="cf-question-title" id="cf-q-heading">${escapeHtml(q.text)}</h1>

        ${
          q.helper
            ? `<p class="cf-question-helper">${escapeHtml(q.helper)}</p>`
            : ''
        }

        <div class="cf-options-list" role="radiogroup" aria-labelledby="cf-q-heading">
          ${q.options
            .map((opt, i) => {
              const isSelected = selectedOptionId === opt.id;
              return `
                <button
                  type="button"
                  class="cf-option-card ${isSelected ? 'is-selected' : ''}"
                  role="radio"
                  aria-checked="${isSelected ? 'true' : 'false'}"
                  data-option-id="${escapeHtml(opt.id)}"
                >
                  <span class="cf-option-idx">0${i + 1}</span>
                  <span class="cf-option-label">${escapeHtml(opt.label)}</span>
                  <span class="cf-option-check" aria-hidden="true">${isSelected ? '✓' : ''}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          state.validationError
            ? `<div class="cf-validation-msg" role="alert">${escapeHtml(state.validationError)}</div>`
            : ''
        }

        <div class="cf-nav-row">
          <button type="button" class="hm-btn-secondary" id="cf-back-btn">
            ← Back
          </button>
          <button
            type="button"
            class="hm-btn-primary"
            id="cf-continue-btn"
            style="flex:0 0 auto;min-width:210px;"
            ${!selectedOptionId ? 'aria-disabled="true"' : ''}
          >
            ${isLast ? 'See my recommendation →' : 'Continue →'}
          </button>
        </div>
      </section>
    `;

    root.querySelectorAll('[data-option-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const optId = btn.getAttribute('data-option-id');
        state.answers[q.id] = optId;
        state.validationError = '';
        persist();
        renderQuestion();
      });
    });

    document.getElementById('cf-back-btn').addEventListener('click', () => {
      state.validationError = '';
      if (idx === 0) {
        state.screen = 'intro';
      } else {
        state.questionIndex = idx - 1;
      }
      persist();
      render();
    });

    document.getElementById('cf-continue-btn').addEventListener('click', () => {
      if (!state.answers[q.id]) {
        state.validationError = 'Please select an answer before continuing.';
        renderQuestion();
        return;
      }

      if (isLast) {
        state.screen = 'loading';
        persist();
        render();
        setTimeout(() => {
          state.screen = 'result';
          persist();
          render();
        }, 680);
      } else {
        state.questionIndex = idx + 1;
        state.validationError = '';
        persist();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  function renderLoading() {
    root.innerHTML = `
      <section class="cf-screen cf-loading-card" aria-busy="true">
        <p class="cf-intro-eyebrow">HAPPY MONK COFFEE FINDER</p>
        <h2 style="font-family:var(--hm-serif);font-size:32px;line-height:1.1;">
          Matching your blend…
        </h2>
        <div class="cf-loading-bar"></div>
        <p style="font-size:14.5px;color:#555;">
          Scoring your taste profile, chicory level, format, and brewing method.
        </p>
      </section>
    `;
  }

  function renderResult() {
    let result;
    try {
      result = evaluateRecommendation(
        config,
        state.answers,
        catalogProducts,
        mappingOverrides
      );
    } catch (_) {
      state.screen = 'question';
      state.questionIndex = 0;
      persist();
      render();
      return;
    }

    logQuizSubmission(result);

    const rec = result.recommendation;
    const attr = result.attributes;
    const also = result.alsoTry;

    // 1. Result title
    // 2. Recommended product name
    // 3. Product image from existing Happy Monk catalogue
    // 4. Purity chip (hidden for whole beans)
    // 5. Pack-size chip
    // 6. Why this blend explanation
    // 7. How to brew it
    // 8. Also Try recommendation with link
    // 9. Add to Cart button
    // 10. Retake the Quiz button
    // 11. Storage instructions

    root.innerHTML = `
      <section class="cf-screen cf-result-wrap" aria-labelledby="cf-result-title">
        <!-- 1. Result title & 2. Recommended product name -->
        <header class="cf-result-header">
          <p class="cf-result-eyebrow">YOUR HAPPY MONK MATCH · ${escapeHtml(result.profile.name)}</p>
          <h1 class="cf-result-title" id="cf-result-title">${escapeHtml(result.profile.title)}</h1>
          <p class="cf-result-product-name" id="cf-result-product-name">${escapeHtml(rec.displayName)}</p>
        </header>

        <div class="cf-result-grid">
          <!-- LEFT COLUMN: 3. Product image + 4. Purity chip (hidden for beans) + 5. Pack-size chip -->
          <div>
            <figure class="cf-result-media-frame">
              <img
                src="${escapeHtml(rec.image)}"
                alt="${escapeHtml(rec.imageAlt)}"
                width="1024"
                height="1024"
              />
            </figure>

            <div class="cf-chips-row" id="cf-attribute-chips">
              ${
                attr.showPurity && attr.purity
                  ? `<span class="cf-chip is-solid" data-chip="purity">
                       <span class="cf-chip-k" style="color:rgba(255,255,255,0.72);">Purity</span>
                       <span>${escapeHtml(attr.purity.label)}</span>
                     </span>`
                  : ''
              }
              <span class="cf-chip" data-chip="pack-size">
                <span class="cf-chip-k">Pack</span>
                <span>${escapeHtml(attr.packSize)}</span>
              </span>
              <span class="cf-chip" data-chip="format">
                <span class="cf-chip-k">Format</span>
                <span>${escapeHtml(attr.format.label)}</span>
              </span>
            </div>

            ${
              rec.isMappedToCatalog && rec.price !== null
                ? `<div class="cf-price-availability-bar">
                     <div>
                       <span style="font-family:var(--hm-serif);font-size:32px;line-height:1;">$${rec.price.toFixed(2)}</span>
                       <span style="font-size:12px;font-weight:700;letter-spacing:0.1em;color:#555;margin-left:4px;">CAD</span>
                     </div>
                     <span class="hm-stock-pill ${
                       rec.isPurchasable ? 'in-stock' : 'out-of-stock'
                     }">${rec.isPurchasable ? 'Ready to Add' : 'Variant Unavailable'}</span>
                   </div>`
                : ''
            }
          </div>

          <!-- RIGHT COLUMN: 6. Why this blend · 7. How to brew · 8. Also Try · 9. Add to Cart · 10. Retake -->
          <div>
            <!-- 6. Why this blend -->
            <div class="cf-section-block">
              <h2 class="cf-block-label">Why this blend</h2>
              <p class="cf-block-copy">${escapeHtml(result.profile.why)}</p>
              ${result.notes
                .map(
                  (n) => `
                  <div class="cf-note-box" data-note-type="${escapeHtml(n.type)}">
                    <strong>Note:</strong> ${escapeHtml(n.text)}
                  </div>
                `
                )
                .join('')}
            </div>

            <!-- 7. How to brew it -->
            <div class="cf-section-block">
              <h2 class="cf-block-label">How to brew it · ${escapeHtml(attr.brewMethod.label)}</h2>
              <p class="cf-block-copy">${escapeHtml(attr.brewMethod.instructions)}</p>
              ${
                attr.brewMethod.showFilterGuideLink
                  ? `<div style="margin-top:12px;">
                       <button type="button" class="link" id="cf-filter-guide-btn" style="font-weight:600;color:#000;">
                         ${escapeHtml(attr.brewMethod.filterGuideLinkLabel || 'How to use a filter.')} <span class="arrow" aria-hidden="true">↗</span>
                       </button>
                     </div>`
                  : ''
              }
            </div>

            <!-- 8. Also Try -->
            <div class="cf-section-block">
              <h2 class="cf-block-label">Also try</h2>
              <div class="cf-also-try-card">
                <p style="font-size:15px;line-height:1.55;color:#1a1a1a;">
                  ${escapeHtml(also.text)}
                </p>
                <a href="${escapeHtml(also.href)}" class="link" style="white-space:nowrap;font-weight:600;">
                  Explore <span class="arrow" aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <!-- 9. Add to Cart & 10. Retake the Quiz -->
            <div class="cf-section-block">
              ${
                !rec.isPurchasable
                  ? `<div class="cf-config-notice" role="status">
                       <strong>Catalogue Configuration Pending:</strong>
                       ${escapeHtml(rec.availabilityReasons.join(' '))}
                       <div style="margin-top:8px;">
                         We do not list unconfirmed variants for checkout. You can explore our currently available Happy Monk coffee and pantry range below.
                       </div>
                     </div>`
                  : ''
              }

              <div class="cf-result-actions">
                ${
                  rec.isPurchasable
                    ? `<button type="button" class="hm-btn-primary" id="cf-add-to-cart-btn">
                         Add to Cart — $${rec.price.toFixed(2)} CAD
                       </button>`
                    : `<a href="/products/pure-coffee" class="hm-btn-primary">
                         Explore Available Pure Coffee ↗
                       </a>
                       <a href="/shop" class="hm-btn-secondary">
                         Browse Shop
                       </a>`
                }

                <button type="button" class="hm-btn-secondary" id="cf-retake-btn">
                  Retake the Quiz
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 11. Storage instructions -->
        <div class="cf-storage-bar">
          <strong style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#000;">Storage</strong>
          <span>${escapeHtml(result.storageLine)}</span>
        </div>
      </section>
    `;

    // Bind filter guide modal if Q4 = Nothing yet
    const guideBtn = document.getElementById('cf-filter-guide-btn');
    if (guideBtn) {
      guideBtn.addEventListener('click', () =>
        openFilterGuideModal(config.filterGuide)
      );
    }

    // Bind Add to Cart
    const addBtn = document.getElementById('cf-add-to-cart-btn');
    if (addBtn && rec.isPurchasable) {
      addBtn.addEventListener('click', async () => {
        addBtn.disabled = true;
        addBtn.textContent = 'Adding to Cart...';
        try {
          // Ensure HM has products loaded before adding
          if (!HM.products || HM.products.length === 0) {
            HM.products = catalogProducts;
          }
          await HM.addToCart({
            productId: rec.productId,
            slug: rec.productSlug,
            packSize: rec.cartVariantLabel,
            quantity: 1,
            variantMeta: rec.variantMeta,
          });
          addBtn.textContent = 'Added to Cart ✓';
          setTimeout(() => {
            window.location.href = '/cart';
          }, 550);
        } catch (err) {
          HM.showToast({
            title: 'Cannot Add to Cart',
            message: err.message,
          });
          addBtn.disabled = false;
          addBtn.textContent = `Add to Cart — $${rec.price.toFixed(2)} CAD`;
        }
      });
    }

    // Bind Retake the Quiz
    document.getElementById('cf-retake-btn').addEventListener('click', () => {
      clearSavedState();
      loggedSignature = null;
      state.screen = 'question';
      state.questionIndex = 0;
      state.answers = {};
      state.validationError = '';
      persist();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function render() {
    if (state.screen === 'intro') renderIntro();
    else if (state.screen === 'question') renderQuestion();
    else if (state.screen === 'loading') renderLoading();
    else if (state.screen === 'result') renderResult();
  }

  render();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCoffeeFinder);
} else {
  initCoffeeFinder();
}
