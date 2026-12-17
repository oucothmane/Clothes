(function () {
  'use strict';

  const P = window.ClothesPalette;
  const S = window.ClothesStorage;
  const $ = (id) => document.getElementById(id);

  const TABS = ['composer', 'dressing', 'parfums', 'shopping'];
  const TAB_TITLES = {
    composer: 'Composer',
    dressing: 'Mon Dressing',
    parfums: 'Parfums',
    shopping: 'Shopping',
  };

  const THEME_KEY = 'atelier_tenues_apparence';
  const LEGACY_THEME_KEY = 'atelier_tenues_theme';

  // =========================================================================
  // Application State
  // =========================================================================

  let state = S.loadState();
  let currentTheme = 'auto';

  const ui = {
    view: 'composer',
    composerContext: 'date', // 'date' | 'boulot' | 'quotidien' | 'maison' | 'sport' | 'all'
    composerMode: 'top',
    composerType: null,
    selectedSourceId: null,
    previewMatchId: null,
    selectedShoesId: null, // null = smart default
    selectedOuterwearId: null, // null = smart default, 'none' = sans veste

    dressingContextFilter: 'all',
    dressingCategoryFilter: 'all',
    dressingColorFilter: 'all',
    dressingColorOpen: false,
    openDressingGroups: new Set(),
    dressingInitialized: false,

    parfumSeason: 'all', // 'all' | 'ete' | 'hiver'

    shoppingContext: 'date', // 'date' | 'boulot' | 'quotidien' | 'all'
    shoppingCategoryFilter: 'all', // 'all' | 'top' | 'bottom'

    modal: {
      open: false,
      editId: null,
      category: 'top',
      type: 'tshirt',
      colorId: 'blanc-casse',
      contexts: ['date'],
      showSecondaryColors: false,
      returnFocusEl: null,
    },

    parfumModal: {
      open: false,
      editId: null,
      occasion: 'daily',
      owned: false,
      returnFocusEl: null,
    },

    lastDeleted: null,
    toastTimer: null,
    toastHideTimer: null,
  };

  // =========================================================================
  // Minimalist SVG Icons for Contexts
  // =========================================================================

  function renderContextIcon(ctxId) {
    switch (ctxId) {
      case 'date':
        return '<svg class="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 22h8"/><path d="M12 15v7"/><path d="M7 3h10l-1 7a4 4 0 0 1-8 0L7 3z"/></svg>';
      case 'boulot':
        return '<svg class="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/></svg>';
      case 'quotidien':
        return '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
      case 'maison':
        return '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>';
      case 'sport':
        return '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>';
      default:
        return '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
    }
  }

  // =========================================================================
  // Confirm Sheet Helper (Native iOS sheet instead of window.confirm)
  // =========================================================================

  let confirmResolver = null;

  function askConfirm({ title, message, confirmLabel = 'Confirmer', danger = false }) {
    const wrap = $('confirmSheet');
    if (!wrap) return Promise.resolve(window.confirm(message || title));
    $('confirmTitle').textContent = title || 'Confirmer';
    $('confirmMsg').textContent = message || '';
    const okBtn = $('confirmOkBtn');
    okBtn.textContent = confirmLabel;
    okBtn.className = 'btn' + (danger ? ' is-danger' : '');
    wrap.hidden = false;
    okBtn.focus();
    return new Promise((resolve) => {
      confirmResolver = resolve;
    });
  }

  function resolveConfirm(answer) {
    const wrap = $('confirmSheet');
    if (wrap) wrap.hidden = true;
    if (confirmResolver) {
      const fn = confirmResolver;
      confirmResolver = null;
      fn(!!answer);
    }
  }

  // =========================================================================
  // Helpers
  // =========================================================================

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function itemMatchesContext(item, ctxId) {
    if (!ctxId || ctxId === 'all') return true;
    return Array.isArray(item.contexts) && item.contexts.includes(ctxId);
  }

  function getItems(category, ctxId) {
    return state.wardrobe.filter((item) => {
      if (category && category !== 'all' && item.category !== category) return false;
      if (ctxId && ctxId !== 'all' && !itemMatchesContext(item, ctxId)) return false;
      return true;
    });
  }

  function getItemById(id) {
    return state.wardrobe.find((item) => item.id === id) || null;
  }

  function formatPieceDisplay(item) {
    const c = P.getColor(item.colorId);
    const typeLabel = P.getTypeLabel(item.category, item.type);
    const isGeneric = !item.name || item.name.trim().toLowerCase() === typeLabel.toLowerCase();
    return isGeneric ? `${typeLabel} · ${c.shortLabel}` : `${item.name} · ${c.shortLabel}`;
  }

  function seasonsConflict(a, b) {
    return Boolean(a && b && a.season && b.season && a.season !== b.season);
  }

  function getCompatibleItems(sourceItem, ctxId) {
    if (!sourceItem) return { matches: [], missingRules: [], allRules: [] };

    const targetCategory = sourceItem.category === 'top' ? 'bottom' : 'top';
    const rules = sourceItem.category === 'top'
      ? P.getMatchingBottomRules(sourceItem.colorId)
      : P.getMatchingTopRules(sourceItem.colorId);

    const targetItems = getItems(targetCategory, ctxId);
    const matches = [];
    const missingRules = [];

    for (const rule of rules) {
      const itemsForColor = targetItems.filter((item) => item.colorId === rule.colorId);
      if (itemsForColor.length > 0) {
        for (const item of itemsForColor) {
          matches.push({
            item,
            note: rule.note || null,
            seasonMismatch: seasonsConflict(sourceItem, item),
          });
        }
      } else if (rule.isPrimary !== false) {
        missingRules.push(rule);
      }
    }

    // Prioriser la même saison (ex. Hoodie hiver avec Jogging hiver, T-shirt été avec Short été)
    matches.sort((a, b) => Number(a.seasonMismatch) - Number(b.seasonMismatch));

    return { matches, missingRules, allRules: rules };
  }

  function getAllValidPairs(ctxId) {
    const tops = getItems('top', ctxId);
    const bottoms = getItems('bottom', ctxId);
    const pairs = [];
    for (const top of tops) {
      for (const bottom of bottoms) {
        if (seasonsConflict(top, bottom)) continue;
        const rule = P.getPairingRule(top.colorId, bottom.colorId);
        if (rule) {
          pairs.push({ top, bottom, note: rule.note });
        }
      }
    }
    // Repli sans filtre de saison si aucun couple de même saison n'existe
    if (pairs.length === 0) {
      for (const top of tops) {
        for (const bottom of bottoms) {
          const rule = P.getPairingRule(top.colorId, bottom.colorId);
          if (rule) pairs.push({ top, bottom, note: rule.note });
        }
      }
    }
    return pairs;
  }

  function getRecommendedShoes(topItem, bottomItem, ctxId, forceIncludeId) {
    const ctxObj = P.getContext(ctxId);
    if (ctxObj && !ctxObj.hasShoes) return [];

    const shoes = getItems('shoes', ctxId);
    if (shoes.length === 0) return [];

    const scored = shoes.map((shoe, idx) => {
      const evalRes = P.evaluateShoeForOutfit(shoe, topItem, bottomItem, ctxId);
      return {
        shoe,
        score: evalRes.score,
        tier: evalRes.tier,
        reason: evalRes.reason,
        idx,
      };
    });

    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));

    const compatible = scored.filter((entry) => entry.tier !== 'avoid');
    if (compatible.length === 0) return scored;

    if (forceIncludeId && !compatible.some((entry) => entry.shoe.id === forceIncludeId)) {
      const forced = scored.find((entry) => entry.shoe.id === forceIncludeId);
      if (forced) return [...compatible, forced];
    }

    return compatible;
  }

  function getRecommendedOuterwear(topItem, bottomItem, ctxId) {
    const ctxObj = P.getContext(ctxId);
    if (ctxObj && !ctxObj.hasOuterwear) return { items: [], defaultNone: true };

    const items = getItems('outerwear', ctxId);
    if (items.length === 0) return { items: [], defaultNone: true };

    const isSummer =
      (topItem && topItem.season === 'ete') ||
      (bottomItem && (bottomItem.season === 'ete' || bottomItem.type === 'short'));
    const isChicTop = topItem && (topItem.type === 'chemise' || topItem.type === 'pull');

    const tc = topItem ? P.normalizeColorId(topItem.colorId) : null;
    const bc = bottomItem ? P.normalizeColorId(bottomItem.colorId) : null;
    const hasNoir = tc === 'noir' || bc === 'noir';
    const hasMarine = tc === 'bleu-marine' || bc === 'bleu-marine';

    const scored = items.map((item, idx) => {
      const oc = P.normalizeColorId(item.colorId);
      let score = 0;
      if (ctxId === 'boulot' && item.type === 'veste' && oc === 'bleu-marine') score += 25;
      if (ctxId === 'date' && isChicTop && oc === 'bleu-marine') score += 20;
      if (ctxId === 'date' && !isChicTop && oc === 'marron-chocolat') score += 20;
      if (ctxId === 'quotidien' && item.type === 'doudoune') score += 15;

      // Harmonie couleurs veste <-> tenue
      if (hasNoir) {
        if (oc === 'bleu-marine') score -= 30;
        if (oc === 'marron-chocolat') score -= 25;
        if (oc === 'noir' || oc === 'kaki') score += 18;
      }
      if (hasMarine && oc === 'noir') score -= 12;
      if (tc === 'bordeaux' && oc === 'kaki') score -= 25;
      if (tc === 'bordeaux' && oc === 'marron-chocolat') score -= 15;
      if (bc === 'marron-chocolat' && oc === 'noir') score -= 20;
      if (tc === 'camel' && (oc === 'bleu-marine' || oc === 'marron-chocolat')) score += 10;
      return { item, score, idx };
    });

    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    return { items: scored.map((s) => s.item), defaultNone: isSummer };
  }

  function persistAndRender() {
    S.saveState(state);
    render();
  }

  // =========================================================================
  // Toast
  // =========================================================================

  function hideToast() {
    const el = $('toast');
    if (!el) return;
    el.classList.remove('is-show');
    if (ui.toastHideTimer) clearTimeout(ui.toastHideTimer);
    ui.toastHideTimer = setTimeout(() => {
      el.hidden = true;
      el.innerHTML = '';
    }, 240);
  }

  function showToast(message, actionLabel, onAction) {
    const el = $('toast');
    if (!el || !message) return;

    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    if (ui.toastHideTimer) clearTimeout(ui.toastHideTimer);

    el.innerHTML = `<span>${escapeHTML(message)}</span>`;
    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        hideToast();
      });
      el.appendChild(btn);
    }

    el.hidden = false;
    requestAnimationFrame(() => {
      el.classList.add('is-show');
    });

    ui.toastTimer = setTimeout(hideToast, actionLabel ? 5200 : 2600);
  }

  // =========================================================================
  // Theme & Header Scroll
  // =========================================================================

  function setTheme(mode) {
    if (mode === 'light' || mode === 'dark') {
      document.documentElement.setAttribute('data-theme', mode);
    } else {
      mode = 'auto';
      document.documentElement.removeAttribute('data-theme');
    }
    currentTheme = mode;

    try {
      window.localStorage.setItem(THEME_KEY, mode);
      window.localStorage.removeItem(LEGACY_THEME_KEY);
    } catch (_) {}

    document.querySelectorAll('[data-look]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.look === mode));
    });

    const isDark =
      mode === 'dark' ||
      (mode === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      const color =
        mode === 'auto'
          ? /dark/.test(meta.media)
            ? '#121110'
            : '#F6F3ED'
          : isDark
          ? '#121110'
          : '#F6F3ED';
      meta.setAttribute('content', color);
    });
  }

  function initTheme() {
    let saved = null;
    try {
      saved = window.localStorage.getItem(THEME_KEY) || window.localStorage.getItem(LEGACY_THEME_KEY);
    } catch (_) {}

    setTheme(saved === 'light' || saved === 'dark' ? saved : 'auto');

    if (window.matchMedia) {
      const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
      const onSchemeChange = () => {
        if (currentTheme === 'auto') setTheme('auto');
      };
      if (darkMq.addEventListener) darkMq.addEventListener('change', onSchemeChange);
      else if (darkMq.addListener) darkMq.addListener(onSchemeChange);
    }
  }

  function syncHeaderScroll() {
    const hdr = $('topHeader');
    if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 14);
  }
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });

  // =========================================================================
  // Navigation & Side Menu
  // =========================================================================

  function setMenuOpen(open) {
    const m = $('appMenu');
    const b = $('menuBtn');
    if (m) m.hidden = !open;
    if (b) b.setAttribute('aria-expanded', String(!!open));
  }

  function goToTab(tabName) {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    setMenuOpen(false);
    ui.view = TABS.includes(tabName) ? tabName : 'composer';
    renderNavigation();
    window.scrollTo(0, 0);
    syncHeaderScroll();
  }

  function renderNavigation() {
    TABS.forEach((t) => {
      const sec = $('view-' + t);
      if (sec) sec.hidden = t !== ui.view;
    });

    document.querySelectorAll('.tab').forEach((btn) => {
      if (btn.dataset.tab === ui.view) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    const shopMenuBtn = $('menuShoppingBtn');
    if (shopMenuBtn) {
      const isShop = ui.view === 'shopping';
      shopMenuBtn.classList.toggle('is-active', isShop);
      if (isShop) shopMenuBtn.setAttribute('aria-current', 'page');
      else shopMenuBtn.removeAttribute('aria-current');
    }

    const titleEl = $('screenTitle');
    if (titleEl) titleEl.textContent = TAB_TITLES[ui.view] || 'Atelier Tenues';

    const subEl = $('headerSub');
    if (subEl) {
      const total = state.wardrobe.length;
      subEl.textContent = `Atelier Tenues · ${total} pièces`;
    }

    const fabBtn = $('fabAddBtn');
    if (fabBtn) {
      const fabLabel = ui.view === 'parfums' ? 'Ajouter un parfum' : 'Ajouter une pièce';
      fabBtn.setAttribute('aria-label', fabLabel);
      fabBtn.setAttribute('title', fabLabel);
    }
  }

  // =========================================================================
  // Render Orchestration
  // =========================================================================

  function render() {
    renderNavigation();
    renderComposer();
    renderDressing();
    renderParfums();
    renderShopping();
  }

  // =========================================================================
  // View 1: Composer (Context Selector + Complete Lookbook Stage + Matches)
  // =========================================================================

  function renderContextPicker() {
    const pickerEl = $('composer-context-picker');
    const subEl = $('composer-context-sub');
    const activeCtx = P.getContext(ui.composerContext);

    if (subEl) {
      subEl.textContent = activeCtx ? activeCtx.subtitle : 'Tout le dressing mélangé';
    }

    const allIds = ['date', 'boulot', 'quotidien', 'maison', 'sport', 'all'];
    pickerEl.innerHTML = allIds.map((ctxId) => {
      const active = ui.composerContext === ctxId;
      const label = ctxId === 'all' ? 'Tout' : P.getContextLabel(ctxId, true);
      const count = getItems('top', ctxId).length + getItems('bottom', ctxId).length;
      const badge = ctxId !== 'all' && count > 0 ? `<span class="ctx-pill-count">${count}</span>` : '';
      return `<button type="button" class="ctx-pill ${active ? 'is-selected' : ''}" data-composer-context="${ctxId}" aria-pressed="${active}">
        ${renderContextIcon(ctxId)}
        <span>${escapeHTML(label)}</span>
        ${badge}
      </button>`;
    }).join('');
  }

  function renderTargetRows(ctxId, categoryFilter) {
    const targets = P.getContextTargets(ctxId).filter(
      (slot) => !categoryFilter || categoryFilter === 'all' || slot.category === categoryFilter
    );
    if (targets.length === 0) return '';

    return `<div class="target-list">${targets.map((slot) => {
      const ownedItems = getItems(slot.category, ctxId).filter((i) => i.type === slot.type);
      const ownedCount = ownedItems.length;
      const isComplete = ownedCount >= slot.target;
      const previewColor = ownedItems.length > 0
        ? ownedItems[0].colorId
        : (slot.category === 'bottom' ? 'beige-sable' : 'blanc-casse');
      const dots = ownedItems.map((item) => {
        const c = P.getColor(item.colorId);
        return `<span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}" title="${escapeHTML(c.shortLabel)}"></span>`;
      }).join('');

      return `<div class="target-row">
        <div class="shopping-garment-visual is-sm">
          ${P.renderGarmentSVG(slot.category, slot.type, previewColor)}
        </div>
        <div class="target-body">
          <div class="target-title-row">
            <span class="target-name">${escapeHTML(slot.label)}</span>
            <span class="target-progress ${isComplete ? 'is-ok' : ''}">${ownedCount} / ${slot.target}</span>
          </div>
          ${dots
            ? `<div class="target-dots">${dots}</div>`
            : `<div class="target-sub">À ajouter · ${slot.target} prévus</div>`
          }
        </div>
        <button
          type="button"
          class="rule-badge missing"
          data-open-add="${slot.category}"
          data-prefill-type="${escapeHTML(slot.type)}"
          data-prefill-name="${escapeHTML(slot.defaultName)}"
          data-prefill-context="${escapeHTML(ctxId)}"
        >+ Ajouter</button>
      </div>`;
    }).join('')}</div>`;
  }

  function revealOutfitStage(mode) {
    const stageEl = $('composer-outfit-stage');
    if (!stageEl || !stageEl.firstElementChild) return;
    const rect = stageEl.getBoundingClientRect();
    const headerEl = $('topHeader');
    const headerH = (headerEl && headerEl.offsetHeight) || 76;
    const dockH = 92;

    if (mode === 'always') {
      const targetY = Math.max(0, rect.top + window.scrollY - headerH - 12);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }
    if (mode === 'if-above') {
      if (rect.top < headerH + 8) {
        const targetY = Math.max(0, rect.top + window.scrollY - headerH - 12);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      return;
    }
    if (mode === 'peek') {
      const visiblePx = (window.innerHeight - dockH) - rect.top;
      if (visiblePx < 220) {
        const sourceEl = $('composer-source-list');
        const sourceTop = sourceEl
          ? sourceEl.getBoundingClientRect().top + window.scrollY
          : rect.top + window.scrollY;
        const targetY = Math.max(
          0,
          Math.min(rect.top + window.scrollY - headerH - 12, sourceTop - headerH - 10)
        );
        if (targetY > window.scrollY + 12) {
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
      }
    }
  }

  function renderComposer(opts) {
    const scrollSelectedIntoView = typeof opts === 'boolean' ? opts : Boolean(opts && opts.scrollCard);
    const animateStage = typeof opts === 'object' && opts !== null && Boolean(opts.animateStage);

    renderContextPicker();

    const ctxId = ui.composerContext;
    const ctxLabel = ctxId === 'all' ? 'Tout le dressing' : P.getContextLabel(ctxId, false);
    const mode = ui.composerMode;
    const isTopMode = mode === 'top';
    const sourceItems = getItems(mode, ctxId);
    const targetCategory = isTopMode ? 'bottom' : 'top';

    $('mode-top-btn').setAttribute('aria-pressed', String(isTopMode));
    $('mode-bottom-btn').setAttribute('aria-pressed', String(!isTopMode));

    const sourceHeadEl = $('composer-source-head');
    $('composer-source-title').textContent = isTopMode ? 'Pièce de départ · Haut' : 'Pièce de départ · Bas';
    $('composer-source-sub').textContent = sourceItems.length > 0
      ? `${ctxLabel} · choisis le type puis la couleur`
      : `Ajoute tes ${isTopMode ? 'hauts' : 'bas'} pour ${ctxLabel}`;
    $('composer-matches-title').textContent = isTopMode ? 'Bas compatibles' : 'Hauts compatibles';
    $('composer-matches-sub').textContent = `Prêts à porter · ${ctxLabel}`;

    const byType = new Map();
    for (const item of sourceItems) {
      if (!byType.has(item.type)) byType.set(item.type, []);
      byType.get(item.type).push(item);
    }

    const orderedTypes = (P.GARMENT_TYPES[mode] || []).map((t) => t.id);
    const extraTypes = [...byType.keys()].filter((t) => !orderedTypes.includes(t));
    const availableTypes = [...orderedTypes, ...extraTypes].filter((t) => byType.has(t));

    const typePickerEl = $('composer-type-picker');
    const sourceListEl = $('composer-source-list');
    const modeTargetsHtml = renderTargetRows(ctxId, mode);

    if (availableTypes.length === 0) {
      ui.composerType = null;
      ui.selectedSourceId = null;
      ui.previewMatchId = null;
      if (sourceHeadEl) sourceHeadEl.hidden = false;
      typePickerEl.hidden = true;
      typePickerEl.innerHTML = '';
      if (modeTargetsHtml) {
        sourceListEl.innerHTML = modeTargetsHtml;
      } else {
        sourceListEl.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-title">Aucun ${isTopMode ? 'haut' : 'bas'} pour ${escapeHTML(ctxLabel)}</div>
            <p class="empty-state-text">Ajoute une pièce ou choisis un autre contexte.</p>
            <button type="button" class="btn" data-open-add="${mode}" data-prefill-context="${ctxId === 'all' ? 'date' : ctxId}">
              Ajouter un ${isTopMode ? 'haut' : 'bas'}
            </button>
          </div>
        `;
      }
    } else {
      if (sourceHeadEl) sourceHeadEl.hidden = true;
      if (!ui.composerType || !byType.has(ui.composerType)) {
        const currentSelected = getItemById(ui.selectedSourceId);
        if (
          currentSelected &&
          currentSelected.category === mode &&
          itemMatchesContext(currentSelected, ctxId) &&
          byType.has(currentSelected.type)
        ) {
          ui.composerType = currentSelected.type;
        } else {
          ui.composerType = availableTypes[0];
        }
      }

      typePickerEl.hidden = false;
      typePickerEl.innerHTML = `
        <div class="step-head">
          <span class="step-label">Type</span>
          <span class="step-hint">${sourceItems.length} ${isTopMode ? (sourceItems.length > 1 ? 'hauts' : 'haut') : 'bas'}</span>
        </div>
        <div class="composer-type-strip" role="group" aria-label="Type de pièce">
          ${availableTypes.map((typeId) => {
            const count = byType.get(typeId).length;
            const active = ui.composerType === typeId;
            return `<button type="button" class="composer-type-btn ${active ? 'is-selected' : ''}" data-composer-type="${escapeHTML(typeId)}" aria-pressed="${active}">
              <span>${escapeHTML(P.getTypeLabel(mode, typeId))}</span>
              <span class="composer-type-count">${count}</span>
            </button>`;
          }).join('')}
        </div>
      `;

      const filteredSources = byType.get(ui.composerType) || [];
      if (!filteredSources.some((i) => i.id === ui.selectedSourceId)) {
        ui.selectedSourceId = filteredSources.length > 0 ? filteredSources[0].id : null;
        ui.previewMatchId = null;
      }

      const activeTypeLabel = P.getTypeLabel(mode, ui.composerType);
      sourceListEl.innerHTML = `
        <div class="step-head">
          <span class="step-label">Couleur</span>
          <span class="step-hint">${escapeHTML(activeTypeLabel)} · ${filteredSources.length}</span>
        </div>
        <div class="composer-color-rail">
          ${filteredSources.map((item) => {
            const c = P.getColor(item.colorId);
            const { matches } = getCompatibleItems(item, ctxId);
            const selected = item.id === ui.selectedSourceId;
            const hasCustomName = item.name && item.name.trim().toLowerCase() !== activeTypeLabel.toLowerCase();
            const matchLabel = matches.length === 0
              ? '0 match'
              : `${matches.length} ${targetCategory === 'bottom' ? 'bas' : (matches.length > 1 ? 'hauts' : 'haut')}`;

            return `<button type="button" class="composer-color-card ${selected ? 'is-selected' : ''}" data-select-source="${escapeHTML(item.id)}" aria-pressed="${selected}">
              <div class="composer-color-visual">
                ${P.renderGarmentSVG(item.category, item.type, item.colorId)}
              </div>
              <div class="composer-color-info">
                <div class="composer-color-name">${escapeHTML(c.shortLabel)}</div>
                <div class="composer-color-meta">
                  ${item.note ? `<span class="note-pill">${escapeHTML(item.note)}</span>` : (hasCustomName ? `<span class="composer-custom-name">${escapeHTML(item.name)}</span>` : '')}
                  <span class="composer-match-count">${matchLabel}</span>
                </div>
              </div>
            </button>`;
          }).join('')}
        </div>
      `;

      if (scrollSelectedIntoView) {
        const activeCard = sourceListEl.querySelector('.composer-color-card.is-selected');
        if (activeCard && typeof activeCard.scrollIntoView === 'function') {
          activeCard.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
        }
      }
    }

    // Studio Lookbook Stage (Résultat) & Matches
    const selectedSource = getItemById(ui.selectedSourceId);
    const stageEl = $('composer-outfit-stage');
    const matchesListEl = $('composer-matches-list');
    const missingEl = $('composer-missing-colors');
    const countBadgeEl = $('composer-matches-count');

    if (!selectedSource) {
      countBadgeEl.textContent = '';
      countBadgeEl.hidden = true;
      stageEl.innerHTML = '';
      const oppositeTargetsHtml = renderTargetRows(ctxId, targetCategory);
      if (oppositeTargetsHtml) {
        matchesListEl.innerHTML = oppositeTargetsHtml;
      } else {
        matchesListEl.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-title">En attente d’une pièce</div>
            <p class="empty-state-text">Choisis ou ajoute un vêtement pour composer ta tenue.</p>
          </div>
        `;
      }
      missingEl.innerHTML = '';
      return;
    }

    const { matches, missingRules } = getCompatibleItems(selectedSource, ctxId);
    countBadgeEl.hidden = false;
    countBadgeEl.className = matches.length > 0 ? 'pill is-ok' : 'pill is-muted';
    countBadgeEl.textContent = matches.length > 0
      ? `${matches.length} prêt${matches.length > 1 ? 's' : ''}`
      : 'Aucun dispo';

    if (matches.length > 0) {
      let matchIdx = matches.findIndex((m) => m.item.id === ui.previewMatchId);
      if (matchIdx < 0) {
        matchIdx = 0;
        ui.previewMatchId = matches[0].item.id;
      }
      const previewEntry = matches[matchIdx];
      const topItem = isTopMode ? selectedSource : previewEntry.item;
      const bottomItem = isTopMode ? previewEntry.item : selectedSource;
      const topColor = P.getColor(topItem.colorId);
      const bottomColor = P.getColor(bottomItem.colorId);
      const canCycle = matches.length > 1;

      // Chaussures & Vestes recommandées pour ce contexte
      const recShoes = getRecommendedShoes(topItem, bottomItem, ctxId, ui.selectedShoesId);
      let activeShoeEntry = null;
      let shoeIdx = -1;
      if (recShoes.length > 0) {
        shoeIdx = recShoes.findIndex((entry) => entry.shoe.id === ui.selectedShoesId);
        if (shoeIdx < 0) {
          shoeIdx = 0;
          ui.selectedShoesId = null;
        }
        activeShoeEntry = recShoes[shoeIdx];
      }

      const { items: recOuter, defaultNone } = getRecommendedOuterwear(topItem, bottomItem, ctxId);
      let activeOuter = null;
      let outerIdx = -1;
      if (recOuter.length > 0) {
        if (ui.selectedOuterwearId === 'none') {
          activeOuter = null;
        } else if (ui.selectedOuterwearId) {
          outerIdx = recOuter.findIndex((o) => o.id === ui.selectedOuterwearId);
          if (outerIdx >= 0) {
            activeOuter = recOuter[outerIdx];
          } else {
            ui.selectedOuterwearId = null;
            activeOuter = defaultNone ? null : recOuter[0];
            outerIdx = activeOuter ? 0 : -1;
          }
        } else {
          activeOuter = defaultNone ? null : recOuter[0];
          outerIdx = activeOuter ? 0 : -1;
        }
      }

      const renderExtrasHtml = () => {
        if (recShoes.length === 0 && recOuter.length === 0) return '';
        const cards = [];

        if (recShoes.length > 0 && activeShoeEntry) {
          const activeShoe = activeShoeEntry.shoe;
          const sc = P.getColor(activeShoe.colorId);
          const canSwitchShoe = recShoes.length > 1;
          const tierLabel = activeShoeEntry.tier === 'ideal'
            ? 'Idéal'
            : (activeShoeEntry.tier === 'avoid' ? 'À éviter' : 'Compatible');
          cards.push(`
            <button type="button" class="stage-extra-card" data-cycle-shoes="1" ${canSwitchShoe ? '' : 'disabled'} title="${canSwitchShoe ? 'Changer de paire' : ''}">
              <span class="stage-extra-visual">${P.renderGarmentSVG('shoes', activeShoe.type, activeShoe.colorId)}</span>
              <span class="stage-extra-meta">
                <span class="stage-extra-role">
                  Chaussures
                  ${canSwitchShoe ? `<span class="stage-extra-count">${shoeIdx + 1}/${recShoes.length}</span>` : ''}
                  <span class="stage-match-pill is-${activeShoeEntry.tier}">${tierLabel}</span>
                </span>
                <strong class="stage-extra-name">${escapeHTML(activeShoe.name)} · ${escapeHTML(sc.shortLabel)}</strong>
                <span class="stage-extra-sub">${escapeHTML(activeShoeEntry.reason)}</span>
                ${activeShoe.note ? `<span class="stage-extra-note">${escapeHTML(activeShoe.note)}</span>` : ''}
              </span>
              ${canSwitchShoe ? '<span class="stage-extra-cycle" aria-hidden="true"><svg class="ic" width="14" height="14" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/></svg></span>' : ''}
            </button>
          `);
        }

        if (recOuter.length > 0) {
          const totalChoices = recOuter.length + 1; // +1 pour "Sans veste"
          const currentPos = activeOuter ? outerIdx + 1 : totalChoices;
          const oc = activeOuter ? P.getColor(activeOuter.colorId) : null;
          cards.push(`
            <button type="button" class="stage-extra-card ${activeOuter ? '' : 'is-empty-layer'}" data-cycle-outerwear="1" title="Changer de veste ou retirer">
              <span class="stage-extra-visual">
                ${activeOuter
                  ? P.renderGarmentSVG('outerwear', activeOuter.type, activeOuter.colorId)
                  : '<svg class="ic stage-no-outer-ic" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/></svg>'
                }
              </span>
              <span class="stage-extra-meta">
                <span class="stage-extra-role">
                  Veste / Doudoune
                  <span class="stage-extra-count">${currentPos}/${totalChoices}</span>
                </span>
                <strong class="stage-extra-name">${activeOuter ? escapeHTML(activeOuter.name) : 'Sans veste'}</strong>
                <span class="stage-extra-sub">${activeOuter ? `${escapeHTML(oc.shortLabel)}${activeOuter.note ? ` · ${escapeHTML(activeOuter.note)}` : ''}` : 'Touche pour ajouter une veste'}</span>
              </span>
              <span class="stage-extra-cycle" aria-hidden="true"><svg class="ic" width="14" height="14" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/></svg></span>
            </button>
          `);
        }

        return `<div class="stage-extras">${cards.join('')}</div>`;
      };

      const renderPairItem = (item, color, roleLabel, categoryKey, isSource) => {
        const interactive = !isSource && canCycle;
        const tag = interactive ? 'button' : 'div';
        const attrs = interactive
          ? `type="button" class="outfit-pair-item is-interactive" data-step-match="1" title="Changer de ${roleLabel.toLowerCase()}"`
          : `class="outfit-pair-item ${isSource ? 'is-source' : ''}"`;

        return `<${tag} ${attrs}>
          <span class="outfit-swatch-lg ${color.needsBorder ? 'needs-border' : ''}" style="background:${color.hex}"></span>
          <span class="outfit-item-meta">
            <span class="outfit-item-role">${roleLabel}${isSource ? ' · Sélection' : ''}</span>
            <span class="outfit-item-name">
              <span>${escapeHTML(item.name)}</span>
              ${item.note ? `<span class="note-pill">${escapeHTML(item.note)}</span>` : ''}
            </span>
            <span class="outfit-item-color">${escapeHTML(P.getColorLabel(item.colorId, categoryKey))}</span>
          </span>
          ${interactive ? '<span class="outfit-pair-cycle" aria-hidden="true"><svg class="ic" width="13" height="13" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/></svg></span>' : ''}
        </${tag}>`;
      };

      stageEl.innerHTML = `
        <section class="outfit-stage${animateStage ? ' is-updated' : ''}" aria-label="Résultat : aperçu de la tenue">
          <div class="stage-top">
            <span class="stage-badge"><span class="stage-badge-dot" aria-hidden="true"></span>Ta tenue · ${escapeHTML(ctxId === 'all' ? 'Mix libre' : P.getContextLabel(ctxId, false))}</span>
            <div class="stage-nav">
              <button type="button" class="stage-nav-btn" data-step-match="-1" aria-label="Association précédente"${canCycle ? '' : ' disabled'}>
                <svg class="ic" width="16" height="16" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
              </button>
              <span class="stage-counter">${matchIdx + 1} / ${matches.length}</span>
              <button type="button" class="stage-nav-btn" data-step-match="1" aria-label="Association suivante"${canCycle ? '' : ' disabled'}>
                <svg class="ic" width="16" height="16" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
              </button>
            </div>
          </div>

          <div class="stage-body">
            <div class="mannequin-stack" aria-label="Aperçu visuel de la tenue">
              <div class="mannequin-piece top-piece">
                ${P.renderGarmentSVG('top', topItem.type, topItem.colorId)}
              </div>
              <div class="mannequin-piece bottom-piece">
                ${P.renderGarmentSVG('bottom', bottomItem.type, bottomItem.colorId)}
              </div>
            </div>

            <div class="outfit-summary">
              ${renderPairItem(topItem, topColor, 'Haut', 'top', isTopMode)}
              ${renderPairItem(bottomItem, bottomColor, 'Bas', 'bottom', !isTopMode)}
            </div>
          </div>

          ${renderExtrasHtml()}
          ${previewEntry.note ? `<div class="rule-tip">${escapeHTML(previewEntry.note)}</div>` : ''}
        </section>
      `;

      matchesListEl.innerHTML = `<div class="matches-list">${matches.map(({ item, note }) => {
        const c = P.getColor(item.colorId);
        const isPrev = item.id === previewEntry.item.id;
        return `<button type="button" class="match-card ${isPrev ? 'is-previewed' : ''}" data-preview-match="${escapeHTML(item.id)}">
          <span class="match-swatch-bar" style="background:${c.hex}"></span>
          <div class="match-visual">${P.renderGarmentSVG(item.category, item.type, item.colorId)}</div>
          <div class="match-info">
            <div class="match-title-row">
              <span class="match-name">${escapeHTML(formatPieceDisplay(item))}</span>
              ${item.note ? `<span class="note-pill">${escapeHTML(item.note)}</span>` : ''}
            </div>
            <div class="match-sub">
              <span>${escapeHTML(P.getColorLabel(item.colorId, item.category))}</span>
            </div>
            ${note ? `<div class="match-tip">${escapeHTML(note)}</div>` : ''}
          </div>
          ${isPrev ? `<span class="match-check" aria-hidden="true"><svg class="ic" width="13" height="13" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>` : ''}
        </button>`;
      }).join('')}</div>`;
    } else {
      stageEl.innerHTML = '';
      matchesListEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">Aucun ${targetCategory === 'bottom' ? 'bas' : 'haut'} compatible</div>
          <p class="empty-state-text">
            Ajoute une des couleurs recommandées ci-dessous pour associer avec
            <strong>${escapeHTML(P.getColorLabel(selectedSource.colorId, selectedSource.category))}</strong>.
          </p>
        </div>
      `;
    }

    if (missingRules.length > 0) {
      const prefillCtx = ctxId === 'all' ? 'date' : ctxId;
      missingEl.innerHTML = `
        <div class="missing-colors-box">
          <div class="missing-colors-title">
            Compléter ${escapeHTML(ctxLabel)} (couleurs compatibles)
          </div>
          <div class="missing-chips">
            ${missingRules.map((rule) => {
              const c = P.getColor(rule.colorId);
              const shortLabel = c.shortLabel || P.getColorLabel(rule.colorId, targetCategory);
              const titleAttr = rule.note ? ` title="${escapeHTML(rule.note)}"` : '';
              return `<button type="button" class="missing-chip" data-open-add="${targetCategory}" data-prefill-color="${rule.colorId}" data-prefill-context="${prefillCtx}"${titleAttr}>
                <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
                <span>${escapeHTML(shortLabel)}</span>
                <span class="missing-chip-plus">+</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      `;
    } else {
      missingEl.innerHTML = '';
    }
  }

  // =========================================================================
  // View 2: Mon Dressing
  // =========================================================================

  function renderDressing() {
    const ctxFilter = ui.dressingContextFilter;
    const catFilter = ui.dressingCategoryFilter;

    // 1. Sélecteur de contexte (sobre, sans chiffres)
    const ctxSelect = $('dressing-context-select');
    if (ctxSelect) {
      const ctxOptions = [
        { id: 'all', label: 'Tous les contextes' },
        ...P.CONTEXTS.map((c) => ({ id: c.id, label: c.label })),
      ];
      ctxSelect.innerHTML = ctxOptions
        .map((opt) => `<option value="${opt.id}"${opt.id === ctxFilter ? ' selected' : ''}>${escapeHTML(opt.label)}</option>`)
        .join('');
      ctxSelect.closest('.select-pill').classList.toggle('is-filtered', ctxFilter !== 'all');
    }

    // 2. Sélecteur de catégorie (sobre, sans chiffres)
    const contextScoped = getItems(null, ctxFilter);
    const catSelect = $('dressing-category-select');
    if (catSelect) {
      const catOptions = [
        { id: 'all', label: 'Toutes catégories' },
        { id: 'top', label: 'Hauts' },
        { id: 'bottom', label: 'Bas' },
        { id: 'outerwear', label: 'Vestes & Doudounes' },
        { id: 'shoes', label: 'Chaussures' },
      ];
      catSelect.innerHTML = catOptions
        .map((opt) => `<option value="${opt.id}"${opt.id === catFilter ? ' selected' : ''}>${escapeHTML(opt.label)}</option>`)
        .join('');
      catSelect.closest('.select-pill').classList.toggle('is-filtered', catFilter !== 'all');
    }

    const categoryFiltered = catFilter === 'all'
      ? contextScoped
      : contextScoped.filter((i) => i.category === catFilter);

    // 3. Filtre couleur (replié par défaut, dépliable au clic sur l'icône palette)
    const presentColors = [];
    const seen = new Set();
    for (const item of categoryFiltered) {
      if (!seen.has(item.colorId)) {
        seen.add(item.colorId);
        presentColors.push(item.colorId);
      }
    }
    if (ui.dressingColorFilter !== 'all' && !seen.has(ui.dressingColorFilter)) {
      ui.dressingColorFilter = 'all';
    }
    if (presentColors.length <= 1) {
      ui.dressingColorOpen = false;
    }

    const colorToggleBtn = $('dressing-color-toggle');
    const colorDotEl = $('dressing-color-dot');
    const colorSvgEl = $('dressing-color-svg');
    if (colorToggleBtn) {
      const hasActiveColor = ui.dressingColorFilter !== 'all';
      colorToggleBtn.disabled = presentColors.length <= 1;
      colorToggleBtn.classList.toggle('is-active', ui.dressingColorOpen || hasActiveColor);
      colorToggleBtn.setAttribute('aria-expanded', String(ui.dressingColorOpen));
      if (hasActiveColor && colorDotEl && colorSvgEl) {
        const activeColor = P.getColor(ui.dressingColorFilter);
        colorDotEl.style.background = activeColor.hex;
        colorDotEl.classList.toggle('needs-border', Boolean(activeColor.needsBorder));
        colorDotEl.hidden = false;
        colorSvgEl.hidden = true;
      } else if (colorDotEl && colorSvgEl) {
        colorDotEl.hidden = true;
        colorSvgEl.hidden = false;
      }
    }

    const colorStripEl = $('dressing-color-filters');
    if (ui.dressingColorOpen && presentColors.length > 1) {
      colorStripEl.hidden = false;
      colorStripEl.innerHTML = [
        `<button type="button" class="color-pill ${ui.dressingColorFilter === 'all' ? 'is-active' : ''}" data-dressing-color="all">Toutes</button>`,
        ...presentColors.map((cid) => {
          const c = P.getColor(cid);
          return `<button type="button" class="color-pill ${ui.dressingColorFilter === cid ? 'is-active' : ''}" data-dressing-color="${cid}">
            <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
            <span>${escapeHTML(c.shortLabel)}</span>
          </button>`;
        }),
      ].join('');
    } else {
      colorStripEl.hidden = true;
      colorStripEl.innerHTML = '';
    }

    const displayed = ui.dressingColorFilter === 'all'
      ? categoryFiltered
      : categoryFiltered.filter((i) => i.colorId === ui.dressingColorFilter);

    const listEl = $('wardrobe-list');
    if (displayed.length === 0) {
      const addCat = catFilter === 'all' ? 'top' : catFilter;
      const addCtx = ctxFilter === 'all' ? 'date' : ctxFilter;
      listEl.innerHTML = `
        <div class="dress-groups">
          <section class="card panel">
            <div class="empty-state">
              <div class="empty-state-title">Aucune pièce ici</div>
              <p class="empty-state-text">Touche le bouton + en bas pour ajouter une pièce dans ce filtre.</p>
              <button type="button" class="btn" data-open-add="${addCat}" data-prefill-context="${addCtx}">
                Ajouter une pièce
              </button>
            </div>
          </section>
        </div>
      `;
      return;
    }

    const renderRow = (item) => {
      const c = P.getColor(item.colorId);
      const typeLabel = P.getTypeLabel(item.category, item.type);
      const primaryTitle = (item.name && item.name.trim()) ? item.name.trim() : typeLabel;
      const secondarySub = P.getColorLabel(item.colorId, item.category);
      const ctxBadges = (item.contexts || [])
        .map((cid) => `<span class="ctx-mini-pill">${escapeHTML(P.getContextLabel(cid, true))}</span>`)
        .join('');

      return `<article class="wardrobe-row">
        <div class="wardrobe-visual">
          ${P.renderGarmentSVG(item.category, item.type, item.colorId)}
        </div>
        <div class="wardrobe-body">
          <div class="wardrobe-title-row">
            <span class="wardrobe-name">${escapeHTML(primaryTitle)}</span>
          </div>
          <div class="wardrobe-meta">
            <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
            <span class="wardrobe-meta-text">${escapeHTML(secondarySub)}</span>
          </div>
          ${item.note ? `<div class="wardrobe-note">${escapeHTML(item.note)}</div>` : ''}
          ${ctxFilter === 'all' || (item.contexts && item.contexts.length > 1)
            ? `<div class="wardrobe-ctx-row">${ctxBadges}</div>`
            : ''
          }
        </div>
        <div class="wardrobe-actions">
          <button type="button" class="row-btn is-accent" data-compose-with="${escapeHTML(item.id)}" title="Composer avec cette pièce" aria-label="Composer avec ${escapeHTML(primaryTitle)}">
            <svg class="ic" width="15" height="15" viewBox="0 0 24 24">
              <path d="M12 3l2.2 4.5 5 .7-3.6 3.5.8 5L12 14.3 7.6 16.7l.8-5L4.8 8.2l5-.7L12 3z"/>
            </svg>
          </button>
          <button type="button" class="row-btn" data-edit-item="${escapeHTML(item.id)}" title="Modifier" aria-label="Modifier ${escapeHTML(primaryTitle)}">
            <svg class="ic" width="15" height="15" viewBox="0 0 24 24">
              <path d="M12 20h9"/>
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
          </button>
          <button type="button" class="row-btn is-danger" data-delete-item="${escapeHTML(item.id)}" title="Supprimer" aria-label="Supprimer ${escapeHTML(primaryTitle)}">
            <svg class="ic" width="15" height="15" viewBox="0 0 24 24">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
            </svg>
          </button>
        </div>
      </article>`;
    };

    const buildGroups = (items, category) => {
      const byType = new Map();
      for (const item of items) {
        if (!byType.has(item.type)) byType.set(item.type, []);
        byType.get(item.type).push(item);
      }

      const orderedTypes = (P.GARMENT_TYPES[category] || []).map((t) => t.id);
      const extraTypes = [...byType.keys()].filter((t) => !orderedTypes.includes(t));
      const allTypes = [...orderedTypes, ...extraTypes];

      const groups = [];
      for (const typeId of allTypes) {
        const list = byType.get(typeId);
        if (list && list.length > 0) {
          groups.push({
            key: `${category}:${typeId}`,
            category,
            type: typeId,
            label: P.getTypePluralLabel(category, typeId),
            items: list,
          });
        }
      }
      return groups;
    };

    const sections = P.CATEGORIES.map((cat) => ({
      cat,
      groups: buildGroups(displayed.filter((i) => i.category === cat.id), cat.id),
    })).filter((s) => s.groups.length > 0);

    // Ouvrir automatiquement le premier groupe non vide à la première visite
    if (!ui.dressingInitialized && sections.length > 0) {
      ui.openDressingGroups.add(sections[0].groups[0].key);
      ui.dressingInitialized = true;
    }

    const forceOpen = ui.dressingColorFilter !== 'all';

    const renderGroupCard = (g) => {
      const isOpen = forceOpen || ui.openDressingGroups.has(g.key);
      const preview = g.items[0];
      const dots = g.items.map((item) => {
        const c = P.getColor(item.colorId);
        return `<span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}" title="${escapeHTML(c.shortLabel)}"></span>`;
      }).join('');

      return `<section class="card dress-group ${isOpen ? 'is-open' : ''}">
        <button type="button" class="dress-group-head" data-toggle-group="${escapeHTML(g.key)}" aria-expanded="${isOpen}">
          <span class="dress-group-left">
            <span class="dress-group-visual">${P.renderGarmentSVG(g.category, g.type, preview.colorId)}</span>
            <span class="dress-group-txt">
              <strong class="dress-group-title">${escapeHTML(g.label)}</strong>
              <span class="dress-group-dots">${dots}</span>
            </span>
          </span>
          <span class="dress-group-right">
            <span class="dress-group-count">${g.items.length}</span>
            <svg class="ic dress-group-chev" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </span>
        </button>
        <div class="dress-group-body" ${isOpen ? '' : 'hidden'}>
          ${g.items.map(renderRow).join('')}
        </div>
      </section>`;
    };

    const showCategoryLabels = catFilter === 'all' && sections.length > 1;

    let html = '<div class="dress-groups">';
    if (forceOpen) {
      const activeC = P.getColor(ui.dressingColorFilter);
      html += `
        <div class="filter-banner">
          <span>Filtre actif : ${escapeHTML(activeC.shortLabel)} (${displayed.length})</span>
          <button type="button" class="link-btn" data-dressing-color="all">Effacer</button>
        </div>
      `;
    }
    for (const sec of sections) {
      if (showCategoryLabels) html += `<p class="sec-label">${escapeHTML(sec.cat.plural)}</p>`;
      html += sec.groups.map(renderGroupCard).join('');
    }
    html += '</div>';

    listEl.innerHTML = html;
  }

  // =========================================================================
  // View 3: Shopping (Pièces manquantes classées par impact)
  // =========================================================================

  function renderShopping() {
    const pickerEl = $('shopping-context-picker');
    const contentEl = $('shopping-content');
    if (!contentEl) return;

    const ctxId = ui.shoppingContext;
    const catFilter = ui.shoppingCategoryFilter;
    const prefillCtx = ctxId === 'all' ? 'date' : ctxId;

    const ICON_BUY = '<svg class="ic" width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
    const ICON_OWNED = '<svg class="ic" width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    const ICON_SWAP = '<svg class="ic" width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';

    if (pickerEl) {
      const ctxChoices = [
        ...P.SHOPPING_CONTEXT_IDS.map((id) => ({ id, label: P.getContextLabel(id, true) })),
        { id: 'all', label: 'Tout' },
      ];
      pickerEl.innerHTML = ctxChoices.map((choice) => {
        const active = ctxId === choice.id;
        return `<button type="button" class="ctx-chip ${active ? 'is-selected' : ''}" data-shopping-context="${choice.id}" aria-pressed="${active}">
          ${renderContextIcon(choice.id)}
          <span>${escapeHTML(choice.label)}</span>
        </button>`;
      }).join('');
    }

    document.querySelectorAll('[data-shopping-cat]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.shoppingCat === catFilter));
    });

    const data = P.computeShoppingRecommendations(state.wardrobe, ctxId);
    const filterByCat = (list) => (catFilter === 'all' ? list : list.filter((e) => e.category === catFilter));

    const essential = filterByCat(data.essential);
    const accessories = catFilter === 'all' ? data.missingAccessories : [];
    const ctxLabel = ctxId === 'all' ? 'Date · Boulot · Quotidien' : P.getContextLabel(ctxId, false);
    const missingCount = essential.length;

    const topSwap = data.topRanking.find((e) => e.isSwapCandidate) || null;
    const bottomSwap = data.bottomRanking.find((e) => e.isSwapCandidate) || null;
    const primaryBuy = catFilter === 'top'
      ? (data.topRanking.find((e) => e.isTopBuy) || null)
      : (catFilter === 'bottom'
        ? (data.bottomRanking.find((e) => e.isTopBuy) || null)
        : (data.bottomRanking.find((e) => e.isTopBuy) || data.topRanking.find((e) => e.isTopBuy) || null));
    const primaryKeep = catFilter === 'top'
      ? (data.topRanking.find((e) => e.isOwned && !e.isSwapCandidate) || null)
      : (catFilter === 'bottom'
        ? (data.bottomRanking.find((e) => e.isOwned && !e.isSwapCandidate) || null)
        : (data.bottomRanking.find((e) => e.isOwned && !e.isSwapCandidate) || data.topRanking.find((e) => e.isOwned && !e.isSwapCandidate) || null));

    const formatInsightScore = (entry) => {
      const oppPlural = entry.category === 'top' ? 'bas' : 'hauts';
      if (entry.totalOpposite > 0) {
        return `${entry.matchesCount}/${entry.totalOpposite} ${oppPlural}`;
      }
      return `${entry.paletteMatchesCount}/${entry.paletteTotal} ${oppPlural}`;
    };

    const renderRankedCard = (entry, idx) => {
      const colorLabel = P.getColorLabel(entry.colorId, entry.category);
      const isTop = entry.category === 'top';
      const oppositeSingular = isTop ? 'bas' : 'haut';
      const oppositePlural = isTop ? 'bas' : 'hauts';
      const isTopPick = entry.isTopBuy;
      const isSwap = entry.isSwapCandidate;

      let matchSummary = '';
      if (entry.totalOpposite > 0) {
        const oppWord = entry.matchesCount > 1 ? oppositePlural : oppositeSingular;
        matchSummary = `Matche ${entry.matchesCount} / ${entry.totalOpposite} ${oppWord} (${entry.coveragePct} %) · ${entry.paletteMatchesCount}/${entry.paletteTotal} palette`;
      } else {
        matchSummary = `Compatible avec ${entry.paletteMatchesCount} / ${entry.paletteTotal} ${oppositePlural} (${entry.palettePct} %)`;
      }

      const displayMatchedIds = entry.totalOpposite > 0 && entry.matchedColorIds.length > 0
        ? entry.matchedColorIds
        : entry.paletteAllowedIds;

      const matchedDots = displayMatchedIds.map((cid) => {
        const mc = P.getColor(cid);
        return `<span class="swatch-dot ${mc.needsBorder ? 'needs-border' : ''}" style="background:${mc.hex}" title="${escapeHTML(mc.shortLabel)}"></span>`;
      }).join('');

      const blockedNames = entry.blockedColorIds
        .map((cid) => P.getColor(cid).shortLabel)
        .join(', ');

      const visualBadge = !entry.isOwned
        ? `<span class="shopping-visual-badge is-buy" title="À acheter" aria-hidden="true">${ICON_BUY}</span>`
        : (isSwap
          ? `<span class="shopping-visual-badge is-swap" title="À changer en 1er" aria-hidden="true">${ICON_SWAP}</span>`
          : `<span class="shopping-visual-badge is-owned" title="À garder" aria-hidden="true">${ICON_OWNED}</span>`);

      const statusTag = entry.isOwned
        ? (isSwap
          ? `<span class="shopping-status-tag is-owned">${ICON_OWNED}<span>En dressing${entry.ownedCount > 1 ? ` · ${entry.ownedCount}` : ''}</span></span>`
          : `<span class="shopping-status-tag is-owned">${ICON_OWNED}<span>À garder${entry.ownedCount > 1 ? ` · ${entry.ownedCount}` : ''}</span></span>`)
        : `<span class="shopping-status-tag is-buy">${ICON_BUY}<span>À acheter</span></span>`;

      const swapTag = isSwap
        ? `<span class="shopping-status-tag is-swap" title="Si tu veux changer une pièce, c’est celle à enlever en 1er">${ICON_SWAP}<span>À changer en 1er</span></span>`
        : '';

      const gainLabel = entry.totalOpposite > 0 && entry.matchesCount > 0
        ? `<span class="shopping-gain-pill">${entry.isOwned ? '' : '+'}${entry.matchesCount} tenue${entry.matchesCount > 1 ? 's' : ''}</span>`
        : '';

      const cardClasses = [
        'card',
        'shopping-card',
        isTopPick ? 'is-top-pick' : '',
        isSwap ? 'is-swap-pick' : '',
        entry.isOwned ? 'is-owned-card' : '',
      ].filter(Boolean).join(' ');

      const rankClasses = [
        'shopping-rank',
        idx === 0 ? 'is-first' : '',
        isSwap ? 'is-last' : '',
      ].filter(Boolean).join(' ');

      const swapExplain = isSwap
        ? (entry.swapScope === 'owned'
          ? 'Moins d’associations dans ton dressing · à enlever en 1er si tu veux changer'
          : `Le moins polyvalent (${entry.paletteMatchesCount}/${entry.paletteTotal}) · à éviter ou remplacer en 1er`)
        : '';

      return `<article class="${cardClasses}">
        <div class="shopping-card-main">
          <div class="shopping-card-left">
            <span class="${rankClasses}">#${idx + 1}</span>
            <div class="shopping-garment-visual">
              ${P.renderGarmentSVG(entry.category, entry.prefillType, entry.colorId)}
            </div>
            ${visualBadge}
          </div>

          <div class="shopping-card-info">
            <div class="shopping-card-top">
              ${statusTag}
              ${isTopPick ? '<span class="shopping-priority-tag">Priorité</span>' : ''}
              ${swapTag}
              ${gainLabel}
            </div>
            <div class="shopping-card-title">${escapeHTML(colorLabel)}</div>
            <div class="shopping-card-hint">${escapeHTML(entry.typeHint)}</div>
            <div class="shopping-card-impact">${escapeHTML(matchSummary)}</div>

            <div class="shopping-meter" aria-hidden="true">
              <div class="shopping-meter-fill" style="width:${entry.coveragePct}%"></div>
            </div>

            ${matchedDots ? `
              <div class="shopping-matched-row">
                <span class="shopping-matched-label">Va avec</span>
                <span class="shopping-matched-dots">${matchedDots}</span>
              </div>
            ` : ''}

            ${blockedNames ? `
              <div class="shopping-blocked-row">
                <span class="shopping-blocked-label">Bloqué :</span>
                <span class="shopping-blocked-list">${escapeHTML(blockedNames)}</span>
              </div>
            ` : ''}

            ${entry.accessoryNote ? `
              <div class="shopping-acc-warn">${escapeHTML(entry.accessoryNote)}</div>
            ` : ''}

            ${swapExplain ? `
              <div class="shopping-swap-note">${ICON_SWAP}<span>${escapeHTML(swapExplain)}</span></div>
            ` : ''}
          </div>

          <button
            type="button"
            class="rule-badge ${entry.isOwned ? 'owned-add' : 'missing'} shopping-add-btn"
            data-open-add="${entry.category}"
            data-prefill-type="${escapeHTML(entry.prefillType)}"
            data-prefill-color="${entry.colorId}"
            data-prefill-context="${prefillCtx}"
            title="${entry.isOwned ? 'Ajouter un autre vêtement de cette couleur' : 'Ajouter cette couleur à ton dressing'}"
          >${entry.isOwned ? '+ 1' : '+ Ajouter'}</button>
        </div>
      </article>`;
    };

    const insightRows = [];
    if (primaryBuy) {
      const catWord = primaryBuy.category === 'top' ? 'Haut' : 'Bas';
      insightRows.push(`
        <div class="shopping-insight is-buy">
          <span class="shopping-insight-ic">${ICON_BUY}</span>
          <span class="shopping-insight-txt">
            <strong>À acheter en 1er (${catWord}) :</strong> ${escapeHTML(P.getColor(primaryBuy.colorId).shortLabel)} (${formatInsightScore(primaryBuy)})
          </span>
        </div>
      `);
    }
    if (primaryKeep) {
      const catWord = primaryKeep.category === 'top' ? 'Haut' : 'Bas';
      insightRows.push(`
        <div class="shopping-insight is-keep">
          <span class="shopping-insight-ic">${ICON_OWNED}</span>
          <span class="shopping-insight-txt">
            <strong>À garder en priorité (${catWord}) :</strong> ${escapeHTML(P.getColor(primaryKeep.colorId).shortLabel)} (${formatInsightScore(primaryKeep)})
          </span>
        </div>
      `);
    }
    if ((catFilter === 'all' || catFilter === 'bottom') && bottomSwap) {
      insightRows.push(`
        <div class="shopping-insight is-swap">
          <span class="shopping-insight-ic">${ICON_SWAP}</span>
          <span class="shopping-insight-txt">
            <strong>Bas à changer en 1er :</strong> ${escapeHTML(P.getColor(bottomSwap.colorId).shortLabel)} (${formatInsightScore(bottomSwap)})
          </span>
        </div>
      `);
    }
    if ((catFilter === 'all' || catFilter === 'top') && topSwap) {
      insightRows.push(`
        <div class="shopping-insight is-swap">
          <span class="shopping-insight-ic">${ICON_SWAP}</span>
          <span class="shopping-insight-txt">
            <strong>Haut à changer en 1er :</strong> ${escapeHTML(P.getColor(topSwap.colorId).shortLabel)} (${formatInsightScore(topSwap)})
          </span>
        </div>
      `);
    }

    let html = `
      <section class="card shopping-summary-card">
        <div class="shopping-summary-head">
          <div class="shopping-summary-txt">
            <div class="shopping-summary-title">${escapeHTML(ctxLabel)}</div>
            <div class="shopping-summary-sub">Couleurs à avoir & à garder par priorité</div>
          </div>
          <span class="pill ${missingCount === 0 ? 'is-ok' : ''}">
            ${missingCount === 0 ? 'Complet ✓' : `${missingCount} à acheter`}
          </span>
        </div>
        ${insightRows.length > 0 ? `<div class="shopping-insights">${insightRows.join('')}</div>` : ''}
      </section>
    `;

    const targetsHtml = renderTargetRows(ctxId, catFilter);
    if (targetsHtml) {
      html += `
        <p class="sec-label">Objectifs · ${escapeHTML(ctxLabel)}</p>
        <section class="card target-card">
          ${targetsHtml}
        </section>
      `;
    }

    const renderRankingSection = (label, list) => {
      if (!list || list.length === 0) return '';
      return `
        <p class="sec-label">${escapeHTML(label)}</p>
        <div class="shopping-rank-list">${list.map((e, i) => renderRankedCard(e, i)).join('')}</div>
      `;
    };

    if (catFilter === 'bottom') {
      html += renderRankingSection(`Bas · À avoir & garder par priorité (${data.bottomRanking.length})`, data.bottomRanking);
    } else if (catFilter === 'top') {
      html += renderRankingSection(`Hauts · À avoir & garder par priorité (${data.topRanking.length})`, data.topRanking);
    } else {
      html += renderRankingSection(`Bas · À avoir & garder par priorité (${data.bottomRanking.length})`, data.bottomRanking);
      html += renderRankingSection(`Hauts · À avoir & garder par priorité (${data.topRanking.length})`, data.topRanking);
    }

    if (accessories.length > 0) {
      html += `
        <p class="sec-label">Chaussures & Vestes à acheter</p>
        <section class="card">
          ${accessories.map((acc) => {
            const c = P.getColor(acc.colorId);
            const catLabel = acc.category === 'shoes' ? 'Chaussures' : 'Veste';
            const subText = acc.totalOutfits > 0
              ? `Compatible avec ${acc.matchesCount} tenue${acc.matchesCount > 1 ? 's' : ''}`
              : 'Essentiel passe-partout';
            return `<div class="shopping-row">
              <div class="shopping-garment-visual is-sm">
                ${P.renderGarmentSVG(acc.category, acc.prefillType, acc.colorId)}
              </div>
              <div class="shopping-body">
                <div class="shopping-name">${escapeHTML(acc.label)}</div>
                <div class="shopping-sub">${catLabel} · ${escapeHTML(c.shortLabel)} · ${escapeHTML(subText)}</div>
              </div>
              <button
                type="button"
                class="rule-badge missing"
                data-open-add="${acc.category}"
                data-prefill-type="${escapeHTML(acc.prefillType)}"
                data-prefill-color="${acc.colorId}"
                data-prefill-context="${escapeHTML(acc.contextId || prefillCtx)}"
              >+ Ajouter</button>
            </div>`;
          }).join('')}
        </section>
      `;
    }

    contentEl.innerHTML = html;
  }

  // =========================================================================
  // View 3: Parfums (Guide 100 % sur les habits · Été / Hiver · Max 2 acquis)
  // =========================================================================

  const MAX_OWNED_PERFUMES = P.MAX_OWNED_PERFUMES || 2;

  function getCustomPerfumes() {
    return Array.isArray(state.customPerfumes) ? state.customPerfumes : [];
  }

  function getAllPerfumeSlots() {
    const baseSlots = P.getPerfumeSlots ? P.getPerfumeSlots() : [];
    const customSlots = getCustomPerfumes().map((p) => ({
      ...p,
      shortName: p.shortName || p.name,
      houseId: 'custom',
      houseName: p.brand || 'Perso',
      houseShortName: p.brand || 'Perso',
      isCustom: true,
    }));
    return [...baseSlots, ...customSlots];
  }

  function getPerfumeSlot(slotId) {
    return getAllPerfumeSlots().find((s) => s.id === slotId) || null;
  }

  function isPerfumeOwned(slotId) {
    return Array.isArray(state.ownedPerfumes) && state.ownedPerfumes.includes(slotId);
  }

  function getOwnedPerfumeSlots() {
    const all = getAllPerfumeSlots();
    const byId = new Map(all.map((s) => [s.id, s]));
    const ownedIds = Array.isArray(state.ownedPerfumes) ? state.ownedPerfumes : [];
    return ownedIds.map((id) => byId.get(id)).filter(Boolean).slice(0, MAX_OWNED_PERFUMES);
  }

  function togglePerfumeOwned(slotId) {
    const slot = getPerfumeSlot(slotId);
    if (!slot) return;
    const prevOwned = Array.isArray(state.ownedPerfumes) ? [...state.ownedPerfumes] : [];
    const wasOwned = prevOwned.includes(slotId);
    if (!wasOwned && prevOwned.length >= MAX_OWNED_PERFUMES) {
      showToast(`Maximum ${MAX_OWNED_PERFUMES} parfums acquis — retire d’abord un parfum`);
      return;
    }
    state.ownedPerfumes = wasOwned
      ? prevOwned.filter((id) => id !== slotId)
      : [...prevOwned, slotId].slice(0, MAX_OWNED_PERFUMES);
    S.saveState(state);
    renderParfums();
    showToast(
      wasOwned
        ? `${slot.shortName} · Retiré (${state.ownedPerfumes.length}/${MAX_OWNED_PERFUMES})`
        : `${slot.shortName} · Acquis (${state.ownedPerfumes.length}/${MAX_OWNED_PERFUMES})`,
      'Annuler',
      () => {
        state.ownedPerfumes = prevOwned;
        S.saveState(state);
        renderParfums();
      }
    );
  }

  function canMarkPerfumeOwnedInModal() {
    const ownedList = Array.isArray(state.ownedPerfumes) ? state.ownedPerfumes : [];
    const otherOwnedCount = ui.parfumModal.editId
      ? ownedList.filter((id) => id !== ui.parfumModal.editId).length
      : ownedList.length;
    return otherOwnedCount < MAX_OWNED_PERFUMES;
  }

  function renderPerfumeModalState() {
    const occ = ui.parfumModal.occasion === 'date' ? 'date' : 'daily';
    document.querySelectorAll('[data-parfum-form-occ]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.parfumFormOcc === occ));
    });

    const canOwn = canMarkPerfumeOwnedInModal();
    if (!canOwn && ui.parfumModal.owned) {
      ui.parfumModal.owned = false;
    }
    const owned = Boolean(ui.parfumModal.owned);

    const noBtn = $('parfum-owned-no');
    const yesBtn = $('parfum-owned-yes');
    if (noBtn) noBtn.setAttribute('aria-pressed', String(!owned));
    if (yesBtn) {
      yesBtn.setAttribute('aria-pressed', String(owned));
      yesBtn.disabled = !canOwn;
    }

    const hintEl = $('parfum-owned-hint');
    if (hintEl) {
      const currentOwned = getOwnedPerfumeSlots().length;
      if (!canOwn) {
        hintEl.textContent = `Limite atteinte (${MAX_OWNED_PERFUMES} / ${MAX_OWNED_PERFUMES} acquis) — retire un parfum existant pour marquer celui-ci acquis.`;
        hintEl.className = 'parfum-form-hint is-warn';
      } else {
        hintEl.textContent = `${currentOwned} / ${MAX_OWNED_PERFUMES} parfums acquis actuellement.`;
        hintEl.className = 'parfum-form-hint';
      }
    }
  }

  function openPerfumeModal(editId) {
    setMenuOpen(false);
    const existing = editId ? getCustomPerfumes().find((p) => p.id === editId) : null;

    ui.parfumModal.open = true;
    ui.parfumModal.returnFocusEl = document.activeElement;
    ui.parfumModal.editId = existing ? existing.id : null;
    ui.parfumModal.occasion = existing ? (existing.occasion === 'date' ? 'date' : 'daily') : 'daily';
    ui.parfumModal.owned = existing ? isPerfumeOwned(existing.id) : false;

    $('parfum-modal-title').textContent = existing ? 'Modifier le parfum' : 'Ajouter un parfum';
    $('parfum-modal-submit-btn').textContent = existing ? 'Enregistrer' : 'Ajouter';
    $('parfum-form-id').value = existing ? existing.id : '';
    $('parfum-form-name').value = existing ? existing.name : '';
    $('parfum-form-brand').value = existing ? (existing.brand || '') : '';
    $('parfum-form-summer').value = existing ? (existing.summerBadge || '2') : '2';
    $('parfum-form-winter').value = existing ? (existing.winterBadge || '3') : '3';
    $('parfum-form-caution').value = existing ? (existing.caution || '') : '';
    $('parfum-form-url').value = existing ? (existing.url || '') : '';

    renderPerfumeModalState();

    $('parfum-modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('parfum-form-name').focus();
  }

  function closePerfumeModal() {
    ui.parfumModal.open = false;
    $('parfum-modal').hidden = true;
    document.body.style.overflow = '';
    if (ui.parfumModal.returnFocusEl && typeof ui.parfumModal.returnFocusEl.focus === 'function') {
      ui.parfumModal.returnFocusEl.focus();
      ui.parfumModal.returnFocusEl = null;
    }
  }

  function handlePerfumeFormSubmit(e) {
    e.preventDefault();
    const name = $('parfum-form-name').value.trim();
    if (!name) {
      showToast('Indique le nom du parfum');
      $('parfum-form-name').focus();
      return;
    }

    const brand = $('parfum-form-brand').value.trim();
    const summerBadge = $('parfum-form-summer').value.trim() || '2';
    const winterBadge = $('parfum-form-winter').value.trim() || '3';
    const caution = $('parfum-form-caution').value.trim();
    const rawUrl = $('parfum-form-url').value.trim();
    const cleanUrl = S.sanitizeUrl ? S.sanitizeUrl(rawUrl) : '';
    if (rawUrl && !cleanUrl) {
      showToast('Lien invalide (doit commencer par https://)');
      $('parfum-form-url').focus();
      return;
    }

    const editId = ui.parfumModal.editId;
    const occasion = ui.parfumModal.occasion === 'date' ? 'date' : 'daily';
    const wantOwned = Boolean(ui.parfumModal.owned) && canMarkPerfumeOwnedInModal();

    const payload = {
      id: editId || S.generateId('parfum'),
      name,
      shortName: name,
      brand,
      occasion,
      summerBadge,
      summerText: `${summerBadge} pschitts sur le haut.`,
      winterBadge,
      winterText: `${winterBadge} pschitts sur les habits.`,
      caution,
      url: cleanUrl,
      isCustom: true,
    };

    const normalized = S.normalizeCustomPerfume ? S.normalizeCustomPerfume(payload) : payload;
    if (!normalized) return;

    if (!Array.isArray(state.customPerfumes)) state.customPerfumes = [];
    if (editId) {
      const idx = state.customPerfumes.findIndex((p) => p.id === editId);
      if (idx >= 0) state.customPerfumes[idx] = normalized;
      else state.customPerfumes.push(normalized);
    } else {
      state.customPerfumes.push(normalized);
    }

    const prevOwned = Array.isArray(state.ownedPerfumes) ? [...state.ownedPerfumes] : [];
    const withoutId = prevOwned.filter((id) => id !== normalized.id);
    if (wantOwned && withoutId.length < MAX_OWNED_PERFUMES) {
      state.ownedPerfumes = [...withoutId, normalized.id];
    } else {
      state.ownedPerfumes = withoutId;
    }

    closePerfumeModal();
    S.saveState(state);
    renderParfums();
    showToast(editId ? `« ${normalized.name} » mis à jour` : `« ${normalized.name} » ajouté`);
  }

  function deleteCustomPerfume(id) {
    if (!Array.isArray(state.customPerfumes)) return;
    const idx = state.customPerfumes.findIndex((p) => p.id === id);
    if (idx < 0) return;

    const removed = state.customPerfumes[idx];
    const prevOwned = Array.isArray(state.ownedPerfumes) ? [...state.ownedPerfumes] : [];
    state.customPerfumes.splice(idx, 1);
    state.ownedPerfumes = prevOwned.filter((oid) => oid !== id);

    S.saveState(state);
    renderParfums();

    showToast(`« ${removed.name} » supprimé`, 'Annuler', () => {
      if (!Array.isArray(state.customPerfumes)) state.customPerfumes = [];
      state.customPerfumes.splice(idx, 0, removed);
      state.ownedPerfumes = prevOwned;
      S.saveState(state);
      renderParfums();
    });
  }

  function renderParfums() {
    const contentEl = $('parfums-content');
    const guide = P.PERFUME_GUIDE;
    if (!contentEl || !guide) return;

    const season = ui.parfumSeason || 'all';
    document.querySelectorAll('[data-parfum-season]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.parfumSeason === season));
    });

    const showSummer = season === 'all' || season === 'ete';
    const showWinter = season === 'all' || season === 'hiver';
    const EXT_LINK_ICON = '<svg class="ic" width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';
    const CHECK_ICON = '<svg class="ic" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    const CIRCLE_PLUS_ICON = '<svg class="ic" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>';
    const PLUS_ICON = '<svg class="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    const CLOSE_ICON = '<svg class="ic" width="10" height="10" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>';
    const EDIT_ICON = '<svg class="ic" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
    const TRASH_ICON = '<svg class="ic" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>';

    const ownedSlots = getOwnedPerfumeSlots();
    const ownedCount = ownedSlots.length;
    const atLimit = ownedCount >= MAX_OWNED_PERFUMES;
    const customPerfumes = getCustomPerfumes();

    const renderDoses = (slot) => {
      const rows = [];
      if (showSummer) {
        rows.push(`
          <div class="parfum-dose is-summer">
            <span class="parfum-dose-pill">☀️ ${escapeHTML(slot.summerBadge)}</span>
            <span>${escapeHTML(slot.summerText)}</span>
          </div>
        `);
      }
      if (showWinter) {
        rows.push(`
          <div class="parfum-dose is-winter">
            <span class="parfum-dose-pill">❄️ ${escapeHTML(slot.winterBadge)}</span>
            <span>${escapeHTML(slot.winterText)}</span>
          </div>
        `);
      }
      return `<div class="parfum-doses">${rows.join('')}</div>`;
    };

    const renderSlot = (occLabel, slot, opts) => {
      const isCustom = Boolean(opts && opts.isCustom);
      const owned = isPerfumeOwned(slot.id);
      const limitBlocked = !owned && atLimit;
      const ownBtnLabel = owned ? 'Acquis' : (limitBlocked ? `Max ${MAX_OWNED_PERFUMES}` : 'Marquer acquis');
      const ownBtnTitle = owned
        ? 'Cliquer pour retirer des parfums acquis'
        : limitBlocked
        ? `Limite de ${MAX_OWNED_PERFUMES} parfums atteinte — retire d’abord un parfum acquis`
        : 'Cliquer pour marquer ce parfum comme acquis';
      const ownToggleBtn = `
        <button
          type="button"
          class="parfum-own-btn ${owned ? 'is-owned' : (limitBlocked ? 'is-limit' : '')}"
          data-toggle-parfum="${escapeHTML(slot.id)}"
          aria-pressed="${owned}"
          title="${ownBtnTitle}"
        >
          ${owned ? CHECK_ICON : CIRCLE_PLUS_ICON}
          <span>${ownBtnLabel}</span>
        </button>
      `;
      const buyLabel = slot.url && /sephora\./i.test(slot.url) ? 'Sephora' : 'Voir';
      const buyPill = !owned && slot.url
        ? `<a class="parfum-buy-pill" href="${escapeHTML(slot.url)}" target="_blank" rel="noopener noreferrer">${buyLabel} ${EXT_LINK_ICON}</a>`
        : '';
      const nameHtml = slot.url
        ? `<a class="parfum-slot-link" href="${escapeHTML(slot.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(slot.name)}</a>`
        : escapeHTML(slot.name);
      const brandTag = isCustom && slot.brand
        ? `<span class="parfum-slot-brand">${escapeHTML(slot.brand)}</span>`
        : '';
      const customFooter = isCustom
        ? `
          <div class="parfum-slot-footer">
            <button type="button" class="parfum-action-btn" data-edit-parfum="${escapeHTML(slot.id)}">${EDIT_ICON} Modifier</button>
            <button type="button" class="parfum-action-btn is-danger" data-delete-parfum="${escapeHTML(slot.id)}">${TRASH_ICON} Supprimer</button>
          </div>
        `
        : '';
      return `
      <div class="parfum-slot ${owned ? 'is-owned' : ''}">
        <div class="parfum-slot-top">
          <span class="parfum-slot-occ">${occLabel}</span>
          ${ownToggleBtn}
        </div>
        <div class="parfum-slot-name-row">
          <div class="parfum-slot-name">${brandTag}${nameHtml}</div>
          ${buyPill}
        </div>
        ${slot.caution ? `<p class="parfum-slot-caution">${escapeHTML(slot.caution)}</p>` : ''}
        ${renderDoses(slot)}
        ${customFooter}
      </div>
    `;
    };

    const housesHtml = guide.houses.map((house) => `
      <section class="card panel parfum-house" aria-label="${escapeHTML(house.name)}">
        <div class="parfum-house-head">
          <span class="parfum-house-rank" aria-hidden="true">${house.rank}</span>
          <div>
            <h3>${escapeHTML(house.name)}</h3>
            <p class="parfum-house-tagline">${escapeHTML(house.tagline)}</p>
          </div>
        </div>
        <div class="parfum-slots">
          ${renderSlot('💼 Boulot &amp; sorties entre amis', house.daily)}
          ${renderSlot('🔥 Dates &amp; intimité', house.date)}
        </div>
      </section>
    `).join('');

    const customSectionHtml = `
      <section class="card panel parfum-house" aria-label="Mes parfums ajoutés">
        <div class="parfum-custom-head">
          <div>
            <h3>Mes parfums</h3>
            <p>Ajoute un parfum en plus du guide · max ${MAX_OWNED_PERFUMES} acquis au total</p>
          </div>
          <button type="button" class="parfum-add-btn" data-open-parfum-add="1">
            ${PLUS_ICON}
            <span>Ajouter</span>
          </button>
        </div>
        ${
          customPerfumes.length > 0
            ? `<div class="parfum-slots">${customPerfumes
                .map((p) =>
                  renderSlot(
                    p.occasion === 'date' ? '🔥 Dates &amp; intimité' : '💼 Boulot &amp; sorties entre amis',
                    p,
                    { isCustom: true }
                  )
                )
                .join('')}</div>`
            : `<p class="parfum-empty-note">Aucun parfum personnalisé pour l’instant. Clique sur <strong>+ Ajouter</strong> (ou le bouton <strong>+</strong>) pour enregistrer le tien.</p>`
        }
      </section>
    `;

    const renderMemoDoses = (slot) => {
      const parts = [];
      if (showSummer) parts.push(`☀️ <strong>${escapeHTML(slot.summerBadge.replace(' max', ''))}</strong>`);
      if (showWinter) parts.push(`❄️ <strong>${escapeHTML(slot.winterBadge)}</strong>`);
      return `<span class="parfum-table-doses">${parts.join(' · ')}</span>`;
    };

    const renderMemoScent = (slot) => {
      const owned = isPerfumeOwned(slot.id);
      const ownedMark = owned ? ' <span class="parfum-table-owned" title="Acquis">✓ acquis</span>' : '';
      if (slot.url && !owned) {
        return `<a class="parfum-table-scent is-link" href="${escapeHTML(slot.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(slot.shortName)} ${EXT_LINK_ICON}</a>`;
      }
      if (slot.url && owned) {
        return `<span class="parfum-table-scent"><a class="parfum-slot-link" href="${escapeHTML(slot.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(slot.shortName)}</a>${ownedMark}</span>`;
      }
      return `<span class="parfum-table-scent">${escapeHTML(slot.shortName)}${ownedMark}</span>`;
    };

    const normalizeHouseKey = (name) =>
      String(name || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ');

    const memoHouseGroups = guide.houses.map((house) => ({
      label: house.shortName,
      keys: [normalizeHouseKey(house.shortName), normalizeHouseKey(house.name)].filter(Boolean),
      daily: house.daily ? [house.daily] : [],
      date: house.date ? [house.date] : []
    }));

    customPerfumes.forEach((p) => {
      const houseLabel = (p.brand || '').trim() || 'Perso';
      const key = normalizeHouseKey(houseLabel);
      let group = memoHouseGroups.find((g) => g.keys.includes(key));
      if (!group) {
        group = { label: houseLabel, keys: [key], daily: [], date: [] };
        memoHouseGroups.push(group);
      }
      if (p.occasion === 'date') group.date.push(p);
      else group.daily.push(p);
    });

    const renderMemoCell = (slots) => {
      if (!slots || slots.length === 0) {
        return '<span class="parfum-table-dash">—</span>';
      }
      return slots
        .map(
          (slot) =>
            `<div class="parfum-table-item">${renderMemoScent(slot)}${renderMemoDoses(slot)}</div>`
        )
        .join('');
    };

    const memoRows = memoHouseGroups
      .map(
        (group) => `
      <tr>
        <td class="parfum-table-house">${escapeHTML(group.label)}</td>
        <td>${renderMemoCell(group.daily)}</td>
        <td>${renderMemoCell(group.date)}</td>
      </tr>
    `
      )
      .join('');

    const placementItems = guide.placement.filter(
      (item) => season === 'all' || item.season === season
    );

    const placementHtml = placementItems.map((item) => `
      <div class="parfum-info-row">
        <div class="parfum-info-head">
          <span class="parfum-info-title">${item.season === 'ete' ? '☀️' : '❄️'} ${escapeHTML(item.title)}</span>
          <span class="parfum-info-tag">${escapeHTML(item.temp)}</span>
        </div>
        <p>${escapeHTML(item.text)}</p>
      </div>
    `).join('');

    const reflexesHtml = guide.reflexes.map((ref) => `
      <div class="parfum-info-row">
        <div class="parfum-info-head">
          <span class="parfum-info-title">${escapeHTML(ref.title)}</span>
        </div>
        <p>${escapeHTML(ref.text)}</p>
      </div>
    `).join('');

    const ownedStripHtml = ownedSlots.length > 0
      ? `
        <div class="parfum-owned-strip" aria-label="Parfums acquis">
          ${ownedSlots
            .map((s) => `
              <span class="parfum-owned-chip">
                <span class="parfum-owned-chip-name">${escapeHTML(s.houseShortName)} · ${escapeHTML(s.shortName)}</span>
                <button
                  type="button"
                  class="parfum-owned-chip-remove"
                  data-toggle-parfum="${escapeHTML(s.id)}"
                  aria-label="Retirer ${escapeHTML(s.shortName)}"
                  title="Retirer des parfums acquis"
                >${CLOSE_ICON}</button>
              </span>
            `)
            .join('')}
        </div>
      `
      : '';

    contentEl.innerHTML = `
      <section class="parfum-hero" aria-label="Règle d'application">
        <div class="parfum-hero-top">
          <span class="parfum-hero-eyebrow">Max ${MAX_OWNED_PERFUMES} parfums · 100 % habits · 1 °C à 35 °C</span>
          <span class="pill ${ownedCount > 0 ? 'is-ok' : 'is-muted'} parfum-owned-count">${ownedCount} / ${MAX_OWNED_PERFUMES} acquis</span>
        </div>
        <h2>${escapeHTML(guide.ruleTitle)}</h2>
        <p class="parfum-hero-sub">${escapeHTML(guide.ruleSub)}</p>
        <p class="parfum-hero-rule">${escapeHTML(guide.ruleSummary)}</p>
        ${ownedStripHtml}
      </section>

      ${housesHtml}

      ${customSectionHtml}

      <section class="card panel" aria-label="Mémo express">
        <div class="panel-head">
          <div>
            <h2>Mémo express · Mes parfums</h2>
            <p class="panel-sub">100 % sur les habits · 1 °C à 35 °C (pschitts)</p>
          </div>
        </div>
        <div class="parfum-table-wrap">
          <table class="parfum-table">
            <thead>
              <tr>
                <th>Maison</th>
                <th>Boulot &amp; amis</th>
                <th>Dates &amp; intimité</th>
              </tr>
            </thead>
            <tbody>${memoRows}</tbody>
          </table>
        </div>
      </section>

      <section class="card panel" aria-label="Où et comment pschitter">
        <div class="panel-head">
          <div>
            <h2>Où et comment pschitter</h2>
            <p class="panel-sub">Sur tes vêtements pour une diffusion naturelle</p>
          </div>
        </div>
        <div class="parfum-list">${placementHtml}</div>
      </section>

      <section class="card panel" aria-label="Les 3 réflexes spéciaux vêtements">
        <div class="panel-head">
          <div>
            <h2>Les 3 réflexes « vêtements »</h2>
            <p class="panel-sub">À garder en tête avant de vaporiser</p>
          </div>
        </div>
        <div class="parfum-list">${reflexesHtml}</div>
      </section>
    `;
  }

  // =========================================================================
  // Modal: Add / Edit Piece
  // =========================================================================

  function openModal(options) {
    setMenuOpen(false);
    const opts = options || {};
    const editItem = opts.editId ? getItemById(opts.editId) : null;

    ui.modal.open = true;
    ui.modal.returnFocusEl = document.activeElement;
    ui.modal.editId = editItem ? editItem.id : null;
    ui.modal.category = editItem ? editItem.category : (opts.category || 'top');
    const validTypes = P.GARMENT_TYPES[ui.modal.category] || [];
    const requestedType = opts.type && validTypes.some((t) => t.id === opts.type) ? opts.type : null;
    ui.modal.type = editItem ? editItem.type : (requestedType || validTypes[0].id);

    const primaryList = P.getPrimaryColors(ui.modal.category);
    const secondaryList = P.getSecondaryColors(ui.modal.category);
    ui.modal.colorId = editItem
      ? editItem.colorId
      : (opts.colorId || primaryList[0]);
    ui.modal.showSecondaryColors = secondaryList.includes(ui.modal.colorId);

    if (editItem) {
      ui.modal.contexts = [...(editItem.contexts || ['date'])];
    } else if (opts.contextId && P.getContext(opts.contextId)) {
      ui.modal.contexts = [opts.contextId];
    } else if (ui.view === 'composer' && ui.composerContext !== 'all') {
      ui.modal.contexts = [ui.composerContext];
    } else if (ui.view === 'dressing' && ui.dressingContextFilter !== 'all') {
      ui.modal.contexts = [ui.dressingContextFilter];
    } else if (ui.view === 'shopping' && ui.shoppingContext !== 'all') {
      ui.modal.contexts = [ui.shoppingContext];
    } else {
      ui.modal.contexts = ['date'];
    }

    $('modal-title').textContent = editItem ? 'Modifier la pièce' : 'Ajouter une pièce';
    $('modal-submit-btn').textContent = editItem ? 'Enregistrer' : 'Ajouter';
    $('form-item-id').value = editItem ? editItem.id : '';
    $('form-name').value = editItem ? editItem.name : (opts.name || '');
    $('form-note').value = editItem ? (editItem.note || '') : '';

    renderModalBody();

    $('garment-modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('modal-close-btn').focus();
  }

  function closeModal() {
    ui.modal.open = false;
    $('garment-modal').hidden = true;
    document.body.style.overflow = '';
    if (ui.modal.returnFocusEl && typeof ui.modal.returnFocusEl.focus === 'function') {
      ui.modal.returnFocusEl.focus();
      ui.modal.returnFocusEl = null;
    }
  }

  function renderModalPreview() {
    const { category, type, colorId, contexts } = ui.modal;
    const colorLabel = P.getColorLabel(colorId, category);
    const typeLabel = P.getTypeLabel(category, type);
    const customName = $('form-name').value.trim();
    const customNote = $('form-note').value.trim();
    const previewName = customName || typeLabel;
    const ctxText = contexts.map((id) => P.getContextLabel(id, true)).join(', ');
    $('modal-preview-strip').innerHTML = `
      <div class="modal-preview-visual">${P.renderGarmentSVG(category, type, colorId)}</div>
      <div>
        <div class="modal-preview-name">${escapeHTML(previewName)}${customNote ? ` · ${escapeHTML(customNote)}` : ''}</div>
        <div class="modal-preview-sub">${escapeHTML(P.getCategoryLabel(category, false))} · ${escapeHTML(colorLabel)}${ctxText ? ` · ${escapeHTML(ctxText)}` : ''}</div>
      </div>
    `;
  }

  function renderModalBody() {
    const { category, type, contexts, showSecondaryColors } = ui.modal;

    document.querySelectorAll('[data-form-cat]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.formCat === category));
    });

    $('form-context-chips').innerHTML = P.CONTEXTS.map((ctx) => {
      const selected = contexts.includes(ctx.id);
      return `<button type="button" class="type-chip ${selected ? 'is-selected' : ''}" data-form-context="${ctx.id}" aria-pressed="${selected}">
        ${escapeHTML(ctx.label)}
      </button>`;
    }).join('');

    const types = P.GARMENT_TYPES[category] || [];
    if (types.length > 0 && !types.some((t) => t.id === type)) {
      ui.modal.type = types[0].id;
    }
    $('form-type-chips').innerHTML = types.map((t) => `
      <button type="button" class="type-chip ${t.id === ui.modal.type ? 'is-selected' : ''}" data-form-type="${t.id}">
        ${escapeHTML(t.label)}
      </button>
    `).join('');

    const primaryColors = P.getPrimaryColors(category);
    const secondaryColors = P.getSecondaryColors(category);

    const renderColorBtn = (cid) => {
      const c = P.getColor(cid);
      const selected = cid === ui.modal.colorId;
      const checkColor = c.isLight ? '#1C1C1E' : '#FFFFFF';
      return `<button type="button" class="color-option ${selected ? 'is-selected' : ''}" data-form-color="${cid}">
        <span class="color-option-swatch ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}">
          ${selected ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${checkColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
        </span>
        <span class="color-option-name">${escapeHTML(P.getColorLabel(cid, category))}</span>
      </button>`;
    };

    const hasSecondary = secondaryColors.length > 0;
    $('form-primary-colors').innerHTML = primaryColors.map(renderColorBtn).join('');
    $('form-secondary-colors').innerHTML = hasSecondary ? secondaryColors.map(renderColorBtn).join('') : '';
    $('toggle-secondary-colors').hidden = !hasSecondary;
    $('form-secondary-colors').hidden = !hasSecondary || !showSecondaryColors;
    if (hasSecondary) {
      const isLegacyGarment = category === 'top' || category === 'bottom';
      $('toggle-secondary-colors').textContent = showSecondaryColors
        ? (isLegacyGarment ? '− Masquer l’ancienne couleur' : '− Masquer les autres couleurs')
        : (isLegacyGarment ? '+ Ancienne couleur (déjà possédée, hors achats)' : '+ Autres couleurs de la palette');
    }

    renderModalPreview();
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const { editId, category, type, colorId, contexts } = ui.modal;
    const rawName = $('form-name').value.trim();
    const note = $('form-note').value.trim();
    const name = rawName || P.getTypeLabel(category, type);
    const finalContexts = contexts.length > 0 ? [...contexts] : ['date'];

    const lowerNote = note.toLowerCase();
    let season;
    if (lowerNote.includes('hiver')) season = 'hiver';
    else if (lowerNote.includes('été') || lowerNote.includes('ete')) season = 'ete';

    if (editId) {
      const idx = state.wardrobe.findIndex((i) => i.id === editId);
      if (idx >= 0) {
        const updated = {
          ...state.wardrobe[idx],
          category,
          type,
          colorId,
          name,
          note,
          contexts: finalContexts,
        };
        if (season) updated.season = season;
        else delete updated.season;
        state.wardrobe[idx] = updated;
      }
      if (editId === ui.selectedSourceId && ui.composerMode === category) {
        ui.composerType = type;
      }
      closeModal();
      persistAndRender();
      showToast(`« ${formatPieceDisplay(state.wardrobe[idx])} » mis à jour`);
    } else {
      const prefixMap = { top: 't', bottom: 'b', outerwear: 'o', shoes: 's' };
      const newItem = {
        id: S.generateId(prefixMap[category] || 'i'),
        category,
        type,
        colorId,
        name,
        note,
        contexts: finalContexts,
      };
      if (season) newItem.season = season;
      state.wardrobe.unshift(newItem);

      if (ui.view === 'composer') {
        if (ui.composerContext !== 'all' && !finalContexts.includes(ui.composerContext)) {
          ui.composerContext = finalContexts[0];
        }
        if (category === ui.composerMode) {
          ui.composerType = newItem.type;
          ui.selectedSourceId = newItem.id;
          ui.previewMatchId = null;
        } else if ((category === 'top' || category === 'bottom') && category !== ui.composerMode) {
          ui.previewMatchId = newItem.id;
        } else if (category === 'shoes') {
          ui.selectedShoesId = newItem.id;
        } else if (category === 'outerwear') {
          ui.selectedOuterwearId = newItem.id;
        }
      } else if (ui.view === 'dressing') {
        ui.openDressingGroups.add(`${category}:${type}`);
      }

      closeModal();
      persistAndRender();
      showToast(`« ${formatPieceDisplay(newItem)} » ajouté`);
    }
  }

  function deleteItem(id) {
    const idx = state.wardrobe.findIndex((i) => i.id === id);
    if (idx < 0) return;

    const removed = state.wardrobe[idx];
    state.wardrobe.splice(idx, 1);

    ui.lastDeleted = { item: removed, index: idx };
    persistAndRender();

    showToast(`« ${formatPieceDisplay(removed)} » supprimé`, 'Annuler', () => {
      if (!ui.lastDeleted) return;
      state.wardrobe.splice(ui.lastDeleted.index, 0, ui.lastDeleted.item);
      ui.lastDeleted = null;
      persistAndRender();
    });
  }

  function pickRandomOutfit() {
    const ctxId = ui.composerContext;
    const pairs = getAllValidPairs(ctxId);
    if (pairs.length === 0) {
      showToast('Ajoute un haut et un bas compatibles pour ce contexte');
      return;
    }

    let candidates = pairs;
    if (pairs.length > 1 && ui.selectedSourceId && ui.previewMatchId) {
      const currentTop = ui.composerMode === 'top' ? ui.selectedSourceId : ui.previewMatchId;
      const currentBottom = ui.composerMode === 'top' ? ui.previewMatchId : ui.selectedSourceId;
      const filtered = pairs.filter((p) => !(p.top.id === currentTop && p.bottom.id === currentBottom));
      if (filtered.length > 0) candidates = filtered;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    ui.view = 'composer';
    if (ui.composerMode === 'bottom') {
      ui.composerType = chosen.bottom.type;
      ui.selectedSourceId = chosen.bottom.id;
      ui.previewMatchId = chosen.top.id;
    } else {
      ui.composerType = chosen.top.type;
      ui.selectedSourceId = chosen.top.id;
      ui.previewMatchId = chosen.bottom.id;
    }

    // Choisir aussi des chaussures (parmi les meilleures associations) & une veste compatibles
    const recShoes = getRecommendedShoes(chosen.top, chosen.bottom, ctxId);
    const idealShoes = recShoes.filter((entry) => entry.tier === 'ideal');
    const shoePool = idealShoes.length > 0 ? idealShoes : recShoes;
    ui.selectedShoesId = shoePool.length > 0
      ? shoePool[Math.floor(Math.random() * shoePool.length)].shoe.id
      : null;

    const { items: recOuter, defaultNone } = getRecommendedOuterwear(chosen.top, chosen.bottom, ctxId);
    if (recOuter.length === 0 || defaultNone) {
      ui.selectedOuterwearId = defaultNone ? 'none' : null;
    } else {
      ui.selectedOuterwearId = recOuter[Math.floor(Math.random() * recOuter.length)].id;
    }

    renderNavigation();
    renderComposer({ scrollCard: true, animateStage: true });
    requestAnimationFrame(() => revealOutfitStage('always'));
    showToast(`${formatPieceDisplay(chosen.top)} + ${formatPieceDisplay(chosen.bottom)}`);
  }

  function stepPreviewMatch(delta) {
    const selectedSource = getItemById(ui.selectedSourceId);
    if (!selectedSource) return;
    const { matches } = getCompatibleItems(selectedSource, ui.composerContext);
    if (matches.length <= 1) return;
    const idx = Math.max(0, matches.findIndex((m) => m.item.id === ui.previewMatchId));
    const nextIdx = (idx + delta + matches.length) % matches.length;
    ui.previewMatchId = matches[nextIdx].item.id;
    ui.selectedShoesId = null;
    renderComposer({ animateStage: true });
  }

  function cycleStageShoes() {
    const selectedSource = getItemById(ui.selectedSourceId);
    if (!selectedSource) return;
    const { matches } = getCompatibleItems(selectedSource, ui.composerContext);
    if (matches.length === 0) return;
    const matchEntry = matches.find((m) => m.item.id === ui.previewMatchId) || matches[0];
    const topItem = ui.composerMode === 'top' ? selectedSource : matchEntry.item;
    const bottomItem = ui.composerMode === 'top' ? matchEntry.item : selectedSource;

    const recShoes = getRecommendedShoes(topItem, bottomItem, ui.composerContext, ui.selectedShoesId);
    if (recShoes.length <= 1) return;
    const curIdx = Math.max(0, recShoes.findIndex((entry) => entry.shoe.id === ui.selectedShoesId));
    const nextIdx = (curIdx + 1) % recShoes.length;
    ui.selectedShoesId = recShoes[nextIdx].shoe.id;
    renderComposer({ animateStage: true });
  }

  function cycleStageOuterwear() {
    const selectedSource = getItemById(ui.selectedSourceId);
    if (!selectedSource) return;
    const { matches } = getCompatibleItems(selectedSource, ui.composerContext);
    if (matches.length === 0) return;
    const matchEntry = matches.find((m) => m.item.id === ui.previewMatchId) || matches[0];
    const topItem = ui.composerMode === 'top' ? selectedSource : matchEntry.item;
    const bottomItem = ui.composerMode === 'top' ? matchEntry.item : selectedSource;

    const { items: recOuter, defaultNone } = getRecommendedOuterwear(topItem, bottomItem, ui.composerContext);
    if (recOuter.length === 0) return;

    const options = [...recOuter.map((o) => o.id), 'none'];
    let curId = ui.selectedOuterwearId;
    if (!curId) {
      curId = defaultNone ? 'none' : recOuter[0].id;
    }
    const curIdx = Math.max(0, options.indexOf(curId));
    ui.selectedOuterwearId = options[(curIdx + 1) % options.length];
    renderComposer({ animateStage: true });
  }

  function triggerExport() {
    setMenuOpen(false);
    S.exportJSON(state);
    showToast('Sauvegarde JSON téléchargée');
  }

  function triggerImport() {
    setMenuOpen(false);
    const input = $('import-file-input');
    if (!input) return;
    input.value = '';
    input.click();
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================

  function bindEvents() {
    $('menuBtn').addEventListener('click', () => {
      const m = $('appMenu');
      setMenuOpen(m.hidden);
    });

    $('menuBackdrop').addEventListener('click', () => setMenuOpen(false));

    $('confirmScrim').addEventListener('click', () => resolveConfirm(false));
    $('confirmCancelBtn').addEventListener('click', () => resolveConfirm(false));
    $('confirmOkBtn').addEventListener('click', () => resolveConfirm(true));

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => goToTab(btn.dataset.tab));
    });

    document.querySelectorAll('[data-look]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setTheme(btn.dataset.look);
      });
    });

    $('menuExportBtn').addEventListener('click', triggerExport);
    $('menuImportBtn').addEventListener('click', triggerImport);

    $('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = S.parseImportedJSON(String(reader.result));
          state = imported;
          ui.composerType = null;
          ui.selectedSourceId = null;
          ui.previewMatchId = null;
          ui.selectedShoesId = null;
          ui.selectedOuterwearId = null;
          persistAndRender();
          showToast(`${state.wardrobe.length} pièce${state.wardrobe.length > 1 ? 's' : ''} importée${state.wardrobe.length > 1 ? 's' : ''}`);
        } catch (err) {
          showToast(err.message || 'Fichier JSON invalide');
        }
      };
      reader.readAsText(file);
    });

    $('btn-reset-base').addEventListener('click', async () => {
      setMenuOpen(false);
      const baseCount = P.DEFAULT_WARDROBE.length;
      const ok = await askConfirm({
        title: 'Réinitialiser le dressing ?',
        message: `Revenir à ta garde-robe de base (${baseCount} pièces) et effacer tes modifications locales ?`,
        confirmLabel: 'Réinitialiser',
        danger: true,
      });
      if (!ok) return;
      state = S.createDefaultState();
      ui.composerContext = 'date';
      ui.composerType = null;
      ui.selectedSourceId = null;
      ui.previewMatchId = null;
      ui.selectedShoesId = null;
      ui.selectedOuterwearId = null;
      ui.dressingContextFilter = 'all';
      ui.dressingCategoryFilter = 'all';
      ui.dressingColorFilter = 'all';
      ui.dressingColorOpen = false;
      ui.shoppingContext = 'date';
      ui.shoppingCategoryFilter = 'all';
      persistAndRender();
      showToast('Garde-robe de base restaurée');
    });

    $('fabAddBtn').addEventListener('click', () => {
      if (ui.view === 'parfums') {
        openPerfumeModal();
        return;
      }
      let category = 'top';
      let type;
      let contextId;
      if (ui.view === 'composer') {
        category = ui.composerMode;
        type = ui.composerType || undefined;
        contextId = ui.composerContext !== 'all' ? ui.composerContext : undefined;
      } else if (ui.view === 'dressing') {
        if (ui.dressingCategoryFilter !== 'all') category = ui.dressingCategoryFilter;
        if (ui.dressingContextFilter !== 'all') contextId = ui.dressingContextFilter;
      } else if (ui.view === 'shopping') {
        if (ui.shoppingCategoryFilter !== 'all') category = ui.shoppingCategoryFilter;
        if (ui.shoppingContext !== 'all') contextId = ui.shoppingContext;
      }
      openModal({ category, type, contextId });
    });

    $('mode-top-btn').addEventListener('click', () => {
      ui.composerMode = 'top';
      ui.composerType = null;
      ui.selectedSourceId = null;
      ui.previewMatchId = null;
      ui.selectedShoesId = null;
      ui.selectedOuterwearId = null;
      renderComposer();
    });

    $('mode-bottom-btn').addEventListener('click', () => {
      ui.composerMode = 'bottom';
      ui.composerType = null;
      ui.selectedSourceId = null;
      ui.previewMatchId = null;
      ui.selectedShoesId = null;
      ui.selectedOuterwearId = null;
      renderComposer();
    });

    $('btn-random-outfit').addEventListener('click', pickRandomOutfit);

    $('dressing-context-select').addEventListener('change', (e) => {
      ui.dressingContextFilter = e.target.value;
      ui.dressingColorFilter = 'all';
      renderDressing();
    });

    $('dressing-category-select').addEventListener('change', (e) => {
      ui.dressingCategoryFilter = e.target.value;
      ui.dressingColorFilter = 'all';
      renderDressing();
    });

    $('dressing-color-toggle').addEventListener('click', () => {
      ui.dressingColorOpen = !ui.dressingColorOpen;
      renderDressing();
    });

    $('appMain').addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) return;

      if (target.dataset.composerContext) {
        const nextCtx = target.dataset.composerContext;
        if (ui.composerContext === nextCtx) return;
        ui.composerContext = nextCtx;
        ui.composerType = null;
        ui.selectedSourceId = null;
        ui.previewMatchId = null;
        ui.selectedShoesId = null;
        ui.selectedOuterwearId = null;
        renderComposer();
        return;
      }

      if (target.dataset.stepMatch) {
        stepPreviewMatch(Number(target.dataset.stepMatch));
        return;
      }

      if (target.dataset.cycleShoes) {
        cycleStageShoes();
        return;
      }

      if (target.dataset.cycleOuterwear) {
        cycleStageOuterwear();
        return;
      }

      if (target.dataset.composerType) {
        const nextType = target.dataset.composerType;
        if (ui.composerType === nextType) return;
        const prevItem = getItemById(ui.selectedSourceId);
        const prevColorId = prevItem ? prevItem.colorId : null;
        ui.composerType = nextType;
        const candidates = getItems(ui.composerMode, ui.composerContext).filter((i) => i.type === nextType);
        const sameColorMatch = prevColorId ? candidates.find((i) => i.colorId === prevColorId) : null;
        ui.selectedSourceId = sameColorMatch ? sameColorMatch.id : (candidates[0] ? candidates[0].id : null);
        ui.previewMatchId = null;
        ui.selectedShoesId = null;
        ui.selectedOuterwearId = null;
        renderComposer({ scrollCard: true, animateStage: true });
        return;
      }

      if (target.dataset.selectSource) {
        ui.selectedSourceId = target.dataset.selectSource;
        ui.previewMatchId = null;
        ui.selectedShoesId = null;
        renderComposer({ animateStage: true });
        requestAnimationFrame(() => revealOutfitStage('peek'));
        return;
      }

      if (target.dataset.previewMatch) {
        ui.previewMatchId = target.dataset.previewMatch;
        ui.selectedShoesId = null;
        renderComposer({ animateStage: true });
        requestAnimationFrame(() => revealOutfitStage('if-above'));
        return;
      }

      if (target.dataset.openAdd) {
        openModal({
          category: target.dataset.openAdd,
          type: target.dataset.prefillType || undefined,
          colorId: target.dataset.prefillColor || undefined,
          contextId: target.dataset.prefillContext || undefined,
          name: target.dataset.prefillName || undefined,
        });
        return;
      }

      if (target.dataset.shoppingContext) {
        const nextCtx = target.dataset.shoppingContext;
        if (ui.shoppingContext === nextCtx) return;
        ui.shoppingContext = nextCtx;
        renderShopping();
        return;
      }

      if (target.dataset.parfumSeason) {
        const nextSeason = target.dataset.parfumSeason;
        if (ui.parfumSeason === nextSeason) return;
        ui.parfumSeason = nextSeason;
        renderParfums();
        return;
      }

      if (target.dataset.toggleParfum) {
        togglePerfumeOwned(target.dataset.toggleParfum);
        return;
      }

      if (target.dataset.openParfumAdd) {
        openPerfumeModal();
        return;
      }

      if (target.dataset.editParfum) {
        openPerfumeModal(target.dataset.editParfum);
        return;
      }

      if (target.dataset.deleteParfum) {
        deleteCustomPerfume(target.dataset.deleteParfum);
        return;
      }

      if (target.dataset.shoppingCat) {
        const nextCat = target.dataset.shoppingCat;
        if (ui.shoppingCategoryFilter === nextCat) return;
        ui.shoppingCategoryFilter = nextCat;
        renderShopping();
        return;
      }

      if (target.dataset.dressingColor) {
        ui.dressingColorFilter = target.dataset.dressingColor;
        if (target.dataset.dressingColor === 'all') {
          ui.dressingColorOpen = false;
        }
        renderDressing();
        return;
      }

      if (target.dataset.toggleGroup) {
        const key = target.dataset.toggleGroup;
        if (ui.openDressingGroups.has(key)) {
          ui.openDressingGroups.delete(key);
        } else {
          ui.openDressingGroups.add(key);
        }
        renderDressing();
        return;
      }

      if (target.dataset.composeWith) {
        const item = getItemById(target.dataset.composeWith);
        if (item) {
          ui.view = 'composer';
          const itemCtxs = item.contexts || [];
          if (itemCtxs.length > 0 && !itemCtxs.includes(ui.composerContext)) {
            ui.composerContext = itemCtxs[0];
          }
          if (item.category === 'top' || item.category === 'bottom') {
            ui.composerMode = item.category;
            ui.composerType = item.type;
            ui.selectedSourceId = item.id;
            ui.previewMatchId = null;
            ui.selectedShoesId = null;
            ui.selectedOuterwearId = null;
          } else if (item.category === 'shoes') {
            ui.selectedShoesId = item.id;
            const pairs = getAllValidPairs(ui.composerContext);
            if (pairs.length > 0) {
              const scoredPairs = pairs.map((pair) => ({
                pair,
                evalRes: P.evaluateShoeForOutfit(item, pair.top, pair.bottom, ui.composerContext),
              }));
              scoredPairs.sort((a, b) => b.evalRes.score - a.evalRes.score);
              const bestScore = scoredPairs[0].evalRes.score;
              const bestPool = scoredPairs.filter((entry) => entry.evalRes.score >= bestScore - 4);
              const chosen = bestPool[Math.floor(Math.random() * bestPool.length)].pair;
              ui.composerMode = 'top';
              ui.composerType = chosen.top.type;
              ui.selectedSourceId = chosen.top.id;
              ui.previewMatchId = chosen.bottom.id;
              ui.selectedOuterwearId = null;
            } else {
              ui.composerType = null;
              ui.selectedSourceId = null;
              ui.previewMatchId = null;
            }
          } else if (item.category === 'outerwear') {
            ui.selectedOuterwearId = item.id;
            ui.composerType = null;
            ui.selectedSourceId = null;
            ui.previewMatchId = null;
          }
          renderNavigation();
          renderComposer({ scrollCard: true, animateStage: true });
          window.scrollTo(0, 0);
          syncHeaderScroll();
          requestAnimationFrame(() => revealOutfitStage('always'));
        }
        return;
      }

      if (target.dataset.editItem) {
        openModal({ editId: target.dataset.editItem });
        return;
      }

      if (target.dataset.deleteItem) {
        deleteItem(target.dataset.deleteItem);
      }
    });

    // Modal controls
    $('modal-close-btn').addEventListener('click', closeModal);
    $('modal-cancel-btn').addEventListener('click', closeModal);
    $('modal-scrim').addEventListener('click', closeModal);

    // Perfume modal controls
    $('parfum-modal-close-btn').addEventListener('click', closePerfumeModal);
    $('parfum-modal-cancel-btn').addEventListener('click', closePerfumeModal);
    $('parfum-modal-scrim').addEventListener('click', closePerfumeModal);

    document.querySelectorAll('[data-parfum-form-occ]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.parfumModal.occasion = btn.dataset.parfumFormOcc === 'date' ? 'date' : 'daily';
        renderPerfumeModalState();
      });
    });

    document.querySelectorAll('[data-parfum-form-owned]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wantOwned = btn.dataset.parfumFormOwned === 'true';
        if (wantOwned && !canMarkPerfumeOwnedInModal()) {
          showToast(`Maximum ${MAX_OWNED_PERFUMES} parfums acquis — retire d’abord un parfum`);
          return;
        }
        ui.parfumModal.owned = wantOwned;
        renderPerfumeModalState();
      });
    });

    $('parfum-form').addEventListener('submit', handlePerfumeFormSubmit);

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($('confirmSheet') && !$('confirmSheet').hidden) resolveConfirm(false);
      else if (ui.parfumModal.open) closePerfumeModal();
      else if (ui.modal.open) closeModal();
      else if (!$('appMenu').hidden) setMenuOpen(false);
    });

    document.querySelectorAll('[data-form-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.dataset.formCat;
        if (ui.modal.category === nextCat) return;
        ui.modal.category = nextCat;
        ui.modal.type = (P.GARMENT_TYPES[nextCat] || [{ id: 'tshirt' }])[0].id;
        const primary = P.getPrimaryColors(nextCat);
        const secondary = P.getSecondaryColors(nextCat);
        if (!primary.includes(ui.modal.colorId) && !secondary.includes(ui.modal.colorId)) {
          ui.modal.colorId = primary[0];
        }
        ui.modal.showSecondaryColors = secondary.includes(ui.modal.colorId);
        renderModalBody();
      });
    });

    $('form-context-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-form-context]');
      if (!btn) return;
      const cid = btn.dataset.formContext;
      const idx = ui.modal.contexts.indexOf(cid);
      if (idx >= 0) {
        if (ui.modal.contexts.length > 1) {
          ui.modal.contexts.splice(idx, 1);
        }
      } else {
        ui.modal.contexts.push(cid);
      }
      renderModalBody();
    });

    $('form-type-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-form-type]');
      if (!btn) return;
      ui.modal.type = btn.dataset.formType;
      renderModalBody();
    });

    const handleColorPick = (e) => {
      const btn = e.target.closest('[data-form-color]');
      if (!btn) return;
      ui.modal.colorId = btn.dataset.formColor;
      renderModalBody();
    };
    $('form-primary-colors').addEventListener('click', handleColorPick);
    $('form-secondary-colors').addEventListener('click', handleColorPick);

    $('toggle-secondary-colors').addEventListener('click', () => {
      ui.modal.showSecondaryColors = !ui.modal.showSecondaryColors;
      renderModalBody();
    });

    $('form-name').addEventListener('input', renderModalPreview);
    $('form-note').addEventListener('input', renderModalPreview);
    $('garment-form').addEventListener('submit', handleFormSubmit);
  }

  // =========================================================================
  // Bootstrap
  // =========================================================================

  document.addEventListener('DOMContentLoaded', () => {
    if (getAllValidPairs(ui.composerContext).length === 0) {
      const readyCtx = P.CONTEXTS.find((c) => getAllValidPairs(c.id).length > 0);
      if (readyCtx) ui.composerContext = readyCtx.id;
    }
    initTheme();
    bindEvents();
    render();
  });
})();
