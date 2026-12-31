(function () {
  'use strict';

  const P = window.ClothesPalette;
  const S = window.ClothesStorage;
  const $ = (id) => document.getElementById(id);

  const TABS = ['composer', 'dressing', 'parfums'];
  const TAB_TITLES = {
    composer: 'Composer',
    dressing: 'Dressing',
    parfums: 'Parfums',
  };

  const THEME_KEY = 'atelier_tenues_apparence';
  const LEGACY_THEME_KEY = 'atelier_tenues_theme';
  const MAX_OWNED_PERFUMES = P.MAX_OWNED_PERFUMES || 2;

  let state = S.loadState();
  let currentTheme = 'auto';

  const ui = {
    view: 'composer',
    composerContext: 'date',
    composerAnchor: 'top', // 'top' | 'bottom'
    selectedTopId: null,
    selectedBottomId: null,
    selectedShoesId: null,
    selectedOuterwearId: null,
    pickerCategory: null,
    pickerTypeFilter: 'all',

    dressingContextFilter: 'all',
    dressingCategoryFilter: 'all',
    dressingTypeFilter: 'all',
    dressingViewMode: 'all', // 'all' | 'owned' | 'missing'
    dressingSearchQuery: '',
    detailItemId: null,

    parfumSeason: 'all',

    modal: {
      open: false,
      editId: null,
      category: 'top',
      type: 'tshirt',
      colorId: 'blanc-casse',
      season: 'all',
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

  // ---------- Helpers ----------

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderContextIcon(ctxId) {
    switch (ctxId) {
      case 'date':
        return '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 22h8"/><path d="M12 15v7"/><path d="M7 3h10l-1 7a4 4 0 0 1-8 0L7 3z"/></svg>';
      case 'boulot':
        return '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/></svg>';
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

  function normalizeText(str) {
    return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function getTypeOrderIndex(category, typeId) {
    const list = P.GARMENT_TYPES[category] || [];
    const idx = list.findIndex((t) => t.id === typeId);
    return idx >= 0 ? idx : list.length;
  }

  function nameIncludesType(item) {
    const normName = normalizeText(item.name);
    const normType = normalizeText(P.getTypeLabel(item.category, item.type));
    return Boolean(normType && normName.includes(normType));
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

    matches.sort((a, b) => (
      (Number(a.seasonMismatch) - Number(b.seasonMismatch)) ||
      (getTypeOrderIndex(targetCategory, a.item.type) - getTypeOrderIndex(targetCategory, b.item.type))
    ));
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
        if (rule) pairs.push({ top, bottom, note: rule.note });
      }
    }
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
      return { shoe, score: evalRes.score, tier: evalRes.tier, reason: evalRes.reason, idx };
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
      if ((tc === 'azzurro' || tc === 'petrole' || bc === 'taupe') && (oc === 'bleu-marine' || oc === 'marron-chocolat')) score += 10;
      return { item, score, idx };
    });

    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    return { items: scored.map((s) => s.item), defaultNone: isSummer };
  }

  function persistAndRender() {
    S.saveState(state);
    render();
  }

  // ---------- Sheets & Confirm ----------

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

  function syncBodyScrollLock() {
    const hasOpen = ['settingsSheet', 'pieceDetailSheet', 'outfitPickerSheet', 'parfumGuideSheet', 'garment-modal', 'parfum-modal', 'confirmSheet']
      .some((id) => {
        const el = $(id);
        return el && !el.hidden;
      });
    document.body.style.overflow = hasOpen ? 'hidden' : '';
  }

  function setSheetOpen(id, open) {
    const el = $(id);
    if (!el) return;
    el.hidden = !open;
    if (id === 'settingsSheet' && $('menuBtn')) {
      $('menuBtn').setAttribute('aria-expanded', String(!!open));
    }
    syncBodyScrollLock();
  }

  // ---------- Toast ----------

  function hideToast() {
    const el = $('toast');
    if (!el) return;
    el.classList.remove('is-show');
    if (ui.toastHideTimer) clearTimeout(ui.toastHideTimer);
    ui.toastHideTimer = setTimeout(() => {
      el.hidden = true;
      el.innerHTML = '';
    }, 220);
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
    requestAnimationFrame(() => el.classList.add('is-show'));
    ui.toastTimer = setTimeout(hideToast, actionLabel ? 5000 : 2500);
  }

  // ---------- Theme & Scroll ----------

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

    const isDark = mode === 'dark' || (mode === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      const color = mode === 'auto'
        ? (/dark/.test(meta.media) ? '#000000' : '#F2F2F7')
        : (isDark ? '#000000' : '#F2F2F7');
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
      const onChange = () => {
        if (currentTheme === 'auto') setTheme('auto');
      };
      if (darkMq.addEventListener) darkMq.addEventListener('change', onChange);
      else if (darkMq.addListener) darkMq.addListener(onChange);
    }
  }

  function syncHeaderScroll() {
    const hdr = $('topHeader');
    if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });

  // ---------- Navigation ----------

  function goToTab(tabName) {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    setSheetOpen('settingsSheet', false);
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
      if (btn.dataset.tab === ui.view) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    $('screenTitle').textContent = TAB_TITLES[ui.view] || 'Atelier Tenues';
    $('headerSub').textContent = `Atelier Tenues · ${state.wardrobe.length} pièces`;
    const fabLabel = ui.view === 'parfums' ? 'Ajouter un parfum' : 'Ajouter une pièce';
    $('fabAddBtn').setAttribute('aria-label', fabLabel);
    $('fabAddBtn').setAttribute('title', fabLabel);
  }

  function render() {
    renderNavigation();
    renderComposer();
    renderDressing();
    renderParfums();
  }

  // =========================================================================
  // VUE 1 : COMPOSER (Simple : une tenue modifiable en 1 geste)
  // =========================================================================

  const CHEVRON_RIGHT_SVG = '<svg class="ic pair-chev" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  const CHECK_SVG = '<svg class="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  function renderComposerContextPicker() {
    const pickerEl = $('composer-context-picker');
    const allIds = ['date', 'boulot', 'quotidien', 'maison', 'sport', 'all'];
    pickerEl.innerHTML = allIds.map((ctxId) => {
      const active = ui.composerContext === ctxId;
      const label = ctxId === 'all' ? 'Tout' : P.getContextLabel(ctxId, true);
      return `<button type="button" class="ctx-pill ${active ? 'is-selected' : ''}" data-composer-context="${ctxId}" aria-pressed="${active}">
        ${renderContextIcon(ctxId)}
        <span>${escapeHTML(label)}</span>
      </button>`;
    }).join('');
  }

  function syncComposerSelection(ctxId) {
    const tops = getItems('top', ctxId);
    const bottoms = getItems('bottom', ctxId);

    let top = ui.selectedTopId ? tops.find((i) => i.id === ui.selectedTopId) || null : null;
    let bottom = ui.selectedBottomId ? bottoms.find((i) => i.id === ui.selectedBottomId) || null : null;

    if (top && bottom) {
      if (!P.getPairingRule(top.colorId, bottom.colorId)) {
        if (ui.composerAnchor === 'bottom') {
          const { matches } = getCompatibleItems(bottom, ctxId);
          top = matches.length > 0 ? matches[0].item : null;
        } else {
          const { matches } = getCompatibleItems(top, ctxId);
          bottom = matches.length > 0 ? matches[0].item : null;
        }
      }
    } else if (top && !bottom) {
      const { matches } = getCompatibleItems(top, ctxId);
      bottom = matches.length > 0 ? matches[0].item : null;
    } else if (!top && bottom) {
      const { matches } = getCompatibleItems(bottom, ctxId);
      top = matches.length > 0 ? matches[0].item : null;
    } else {
      const pairs = getAllValidPairs(ctxId);
      if (pairs.length > 0) {
        top = pairs[0].top;
        bottom = pairs[0].bottom;
      } else if (tops.length > 0 && bottoms.length > 0) {
        top = tops[0];
        bottom = null;
      } else {
        top = tops[0] || null;
        bottom = bottoms[0] || null;
      }
    }

    ui.selectedTopId = top ? top.id : null;
    ui.selectedBottomId = bottom ? bottom.id : null;
    return { tops, bottoms, top, bottom };
  }

  function resolveStageExtras(topItem, bottomItem, ctxId) {
    const recShoes = getRecommendedShoes(topItem, bottomItem, ctxId, ui.selectedShoesId);
    let activeShoeEntry = null;
    if (recShoes.length > 0) {
      let shoeIdx = recShoes.findIndex((entry) => entry.shoe.id === ui.selectedShoesId);
      if (shoeIdx < 0) {
        shoeIdx = 0;
        ui.selectedShoesId = null;
      }
      activeShoeEntry = recShoes[shoeIdx];
    }

    const { items: recOuter, defaultNone } = getRecommendedOuterwear(topItem, bottomItem, ctxId);
    let activeOuter = null;
    if (recOuter.length > 0) {
      if (ui.selectedOuterwearId === 'none') {
        activeOuter = null;
      } else if (ui.selectedOuterwearId) {
        activeOuter = recOuter.find((o) => o.id === ui.selectedOuterwearId) || null;
        if (!activeOuter) {
          ui.selectedOuterwearId = null;
          activeOuter = defaultNone ? null : recOuter[0];
        }
      } else {
        activeOuter = defaultNone ? null : recOuter[0];
      }
    }

    return { recShoes, activeShoeEntry, recOuter, activeOuter, defaultNone };
  }

  function renderComposer(opts) {
    const animateStage = Boolean(opts && opts.animateStage);
    renderComposerContextPicker();

    const ctxId = ui.composerContext;
    const ctxLabel = ctxId === 'all' ? 'Tout le dressing' : P.getContextLabel(ctxId, false);
    const prefillCtx = ctxId === 'all' ? 'date' : ctxId;
    const stageEl = $('composer-outfit-stage');
    const quickSecEl = $('composer-quick-section');
    const matchesListEl = $('composer-matches-list');
    const countBadgeEl = $('composer-matches-count');

    const { tops, bottoms, top: topItem, bottom: bottomItem } = syncComposerSelection(ctxId);

    // Cas vide 1 : ni haut ni bas dans ce contexte
    if (tops.length === 0 && bottoms.length === 0) {
      quickSecEl.hidden = true;
      matchesListEl.innerHTML = '';
      stageEl.innerHTML = `<div class="empty-state">
        <h3>Aucune tenue pour ${escapeHTML(ctxLabel)}</h3>
        <p>Ajoute au moins un haut et un bas pour composer ici.</p>
        <div class="empty-actions">
          <button type="button" class="btn" data-open-add="top" data-prefill-context="${escapeHTML(prefillCtx)}">+ Ajouter un haut</button>
        </div>
      </div>`;
      return;
    }

    // Cas vide 2 : il manque soit les hauts soit les bas
    if (tops.length === 0 || bottoms.length === 0) {
      quickSecEl.hidden = true;
      matchesListEl.innerHTML = '';
      const missingCat = tops.length === 0 ? 'top' : 'bottom';
      const refItem = tops[0] || bottoms[0];
      const rules = missingCat === 'bottom'
        ? P.getMatchingBottomRules(refItem.colorId)
        : P.getMatchingTopRules(refItem.colorId);
      const suggestedColor = rules[0] ? rules[0].colorId : '';
      const missingWord = missingCat === 'bottom' ? 'bas' : 'haut';
      stageEl.innerHTML = `<div class="empty-state">
        <h3>Il manque un ${missingWord} pour ${escapeHTML(ctxLabel)}</h3>
        <p>Ajoute un ${missingWord} pour voir tes tenues complètes.</p>
        <div class="empty-actions">
          <button type="button" class="btn" data-open-add="${missingCat}"${suggestedColor ? ` data-prefill-color="${escapeHTML(suggestedColor)}"` : ''} data-prefill-context="${escapeHTML(prefillCtx)}">+ Ajouter un ${missingWord}</button>
        </div>
      </div>`;
      return;
    }

    // Cas vide 3 : pièce sélectionnée mais aucune pièce opposée compatible
    if (!topItem || !bottomItem) {
      quickSecEl.hidden = true;
      matchesListEl.innerHTML = '';
      const activeItem = topItem || bottomItem;
      const missingCat = topItem ? 'bottom' : 'top';
      const missingWord = missingCat === 'bottom' ? 'bas' : 'haut';
      const rules = missingCat === 'bottom'
        ? P.getMatchingBottomRules(activeItem.colorId)
        : P.getMatchingTopRules(activeItem.colorId);
      const suggestedColor = rules[0] ? rules[0].colorId : '';
      const hasOtherPairs = getAllValidPairs(ctxId).length > 0;
      stageEl.innerHTML = `<div class="empty-state">
        <div class="empty-visual">${P.renderGarmentSVG(activeItem.category, activeItem.type, activeItem.colorId)}</div>
        <h3>Aucun ${missingWord} compatible</h3>
        <p>${escapeHTML(formatPieceDisplay(activeItem))} ne s’accorde avec aucun ${missingWord} de ce contexte.</p>
        <div class="empty-actions">
          <button type="button" class="btn" data-open-add="${missingCat}"${suggestedColor ? ` data-prefill-color="${escapeHTML(suggestedColor)}"` : ''} data-prefill-context="${escapeHTML(prefillCtx)}">+ Ajouter un ${missingWord}</button>
          ${hasOtherPairs ? '<button type="button" class="ghost-btn" id="btn-random-outfit">Voir une autre tenue</button>' : ''}
        </div>
      </div>`;
      return;
    }

    // Cas normal : tenue complète
    const topColor = P.getColor(topItem.colorId);
    const bottomColor = P.getColor(bottomItem.colorId);
    const pairingRule = P.getPairingRule(topItem.colorId, bottomItem.colorId);
    const { recShoes, activeShoeEntry, recOuter, activeOuter } = resolveStageExtras(topItem, bottomItem, ctxId);

    const extras = [];
    if (activeShoeEntry) {
      const s = activeShoeEntry.shoe;
      const sc = P.getColor(s.colorId);
      const canSwitchShoe = recShoes.length > 1;
      const tierBadge = activeShoeEntry.tier === 'ideal'
        ? '<span class="extra-badge is-ideal">Top</span>'
        : (activeShoeEntry.tier === 'avoid' ? '<span class="extra-badge is-avoid">À éviter</span>' : '');
      const tag = canSwitchShoe ? 'button' : 'div';
      const attrs = canSwitchShoe
        ? 'type="button" class="extra-tile" data-open-picker="shoes"'
        : 'class="extra-tile is-static"';
      extras.push(`<${tag} ${attrs}>
        <div class="extra-tile-top">
          <span class="extra-visual">${P.renderGarmentSVG('shoes', s.type, s.colorId)}</span>
          ${tierBadge}
        </div>
        <span class="extra-role"><span>Chaussures</span>${canSwitchShoe ? CHEVRON_RIGHT_SVG : ''}</span>
        <strong class="extra-name">${escapeHTML(s.name)} · ${escapeHTML(sc.shortLabel)}</strong>
      </${tag}>`);
    }

    if (recOuter.length > 0) {
      const oc = activeOuter ? P.getColor(activeOuter.colorId) : null;
      extras.push(`<button type="button" class="extra-tile ${activeOuter ? '' : 'is-empty'}" data-open-picker="outerwear">
        <div class="extra-tile-top">
          <span class="extra-visual">${activeOuter
            ? P.renderGarmentSVG('outerwear', activeOuter.type, activeOuter.colorId)
            : '<svg class="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/></svg>'}</span>
        </div>
        <span class="extra-role"><span>Veste</span>${CHEVRON_RIGHT_SVG}</span>
        <strong class="extra-name">${activeOuter ? escapeHTML(activeOuter.name) : 'Sans veste'}</strong>
        ${oc ? `<span class="extra-sub">${escapeHTML(oc.shortLabel)}</span>` : ''}
      </button>`);
    }

    const renderPieceBtn = (item, color, role, catKey) => `<button type="button" class="pair-row is-interactive" data-open-picker="${catKey}">
      <span class="pair-swatch ${color.needsBorder ? 'needs-border' : ''}" style="background:${color.hex}"></span>
      <span class="pair-meta">
        <span class="pair-role">${role}</span>
        <span class="pair-name">${escapeHTML(item.name)}</span>
        <span class="pair-color">${escapeHTML(P.getColorLabel(item.colorId, catKey))}</span>
      </span>
      ${CHEVRON_RIGHT_SVG}
    </button>`;

    stageEl.innerHTML = `<section class="lookbook-hero${animateStage ? ' is-updated' : ''}" aria-label="Tenue recommandée">
      <div class="stage-top">
        <span class="stage-badge"><span class="stage-badge-dot"></span>${escapeHTML(ctxLabel)}</span>
        <button type="button" class="idea-pill" id="btn-random-outfit">
          <svg class="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/></svg>
          <span>Autre idée</span>
        </button>
      </div>

      <div class="stage-grid">
        <div class="silhouette-box">
          <div class="silhouette-piece">${P.renderGarmentSVG('top', topItem.type, topItem.colorId)}</div>
          <div class="silhouette-piece is-bottom">${P.renderGarmentSVG('bottom', bottomItem.type, bottomItem.colorId)}</div>
        </div>
        <div class="pair-panel">
          ${renderPieceBtn(topItem, topColor, 'Haut', 'top')}
          ${renderPieceBtn(bottomItem, bottomColor, 'Bas', 'bottom')}
        </div>
      </div>

      ${extras.length > 0 ? `<div class="stage-extras ${extras.length === 1 ? 'is-single' : ''}">${extras.join('')}</div>` : ''}
      ${pairingRule && pairingRule.note ? `<div class="rule-tip">${escapeHTML(pairingRule.note)}</div>` : ''}
      <p class="stage-tap-hint">Touche n’importe quelle pièce pour la changer</p>
    </section>`;

    // Bande rapide des autres pièces compatibles (affichée seulement s'il y a plusieurs choix)
    const isBottomAnchor = ui.composerAnchor === 'bottom';
    const anchorItem = isBottomAnchor ? bottomItem : topItem;
    const targetCategory = isBottomAnchor ? 'top' : 'bottom';
    const activeTargetId = isBottomAnchor ? topItem.id : bottomItem.id;
    const { matches } = getCompatibleItems(anchorItem, ctxId);

    if (matches.length > 1) {
      quickSecEl.hidden = false;
      $('composer-matches-title').textContent = isBottomAnchor ? 'Hauts compatibles' : 'Bas compatibles';
      countBadgeEl.className = 'status-pill';
      countBadgeEl.textContent = `${matches.length} choix`;
      matchesListEl.innerHTML = `<div class="matches-rail">${matches.map(({ item }) => {
        const c = P.getColor(item.colorId);
        const isCurrent = item.id === activeTargetId;
        return `<button type="button" class="match-card ${isCurrent ? 'is-previewed' : ''}" data-quick-pick="${targetCategory}" data-quick-id="${escapeHTML(item.id)}">
          ${isCurrent ? `<span class="match-check" aria-hidden="true">${CHECK_SVG}</span>` : ''}
          <div class="match-card-visual">${P.renderGarmentSVG(item.category, item.type, item.colorId)}</div>
          <div class="match-card-name">${escapeHTML(item.name)}</div>
          <div class="match-card-sub">
            <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
            <span>${escapeHTML(c.shortLabel)}</span>
          </div>
        </button>`;
      }).join('')}</div>`;
    } else {
      quickSecEl.hidden = true;
      matchesListEl.innerHTML = '';
    }
  }

  function openOutfitPicker(category) {
    ui.pickerCategory = category;
    ui.pickerTypeFilter = 'all';
    renderOutfitPicker();
    setSheetOpen('outfitPickerSheet', true);
    $('outfitPickerBody').scrollTop = 0;
  }

  function renderOutfitPicker() {
    const category = ui.pickerCategory;
    if (!category) return;
    const ctxId = ui.composerContext;
    const { top: topItem, bottom: bottomItem } = syncComposerSelection(ctxId);
    const titles = {
      top: 'Choisir un haut',
      bottom: 'Choisir un bas',
      shoes: 'Choisir des chaussures',
      outerwear: 'Choisir une veste',
    };
    $('outfitPickerTitle').textContent = titles[category] || 'Choisir une pièce';

    const topEl = $('outfitPickerTop');
    const bodyEl = $('outfitPickerBody');
    let html = '';

    if (category === 'top' || category === 'bottom') {
      const items = getItems(category, ctxId);
      const otherItem = category === 'top' ? bottomItem : topItem;
      const currentId = category === 'top' ? ui.selectedTopId : ui.selectedBottomId;
      const oppWord = category === 'top' ? 'bas' : 'haut';

      const countsByType = new Map();
      for (const item of items) {
        countsByType.set(item.type, (countsByType.get(item.type) || 0) + 1);
      }
      const orderedTypeIds = (P.GARMENT_TYPES[category] || []).map((t) => t.id);
      const extraTypeIds = [...countsByType.keys()].filter((tid) => !orderedTypeIds.includes(tid));
      const presentTypes = [...orderedTypeIds, ...extraTypeIds]
        .filter((tid) => countsByType.has(tid))
        .map((tid) => ({
          id: tid,
          label: P.getTypePluralLabel(category, tid),
          count: countsByType.get(tid),
        }));

      if (ui.pickerTypeFilter !== 'all' && !countsByType.has(ui.pickerTypeFilter)) {
        ui.pickerTypeFilter = 'all';
      }

      let topHtml = '';
      if (otherItem) {
        topHtml += `<p class="picker-sub">Assortis à ton ${oppWord} : <strong>${escapeHTML(formatPieceDisplay(otherItem))}</strong></p>`;
      }
      if (presentTypes.length > 1) {
        const allActive = ui.pickerTypeFilter === 'all';
        topHtml += `<div class="pill-rail picker-type-rail" role="group" aria-label="Filtrer par type">
          <button type="button" class="ctx-pill ${allActive ? 'is-selected' : ''}" data-picker-type="all" aria-pressed="${allActive}">
            <span>Tout</span>
            <span class="pill-count">${items.length}</span>
          </button>
          ${presentTypes.map((t) => {
            const active = ui.pickerTypeFilter === t.id;
            return `<button type="button" class="ctx-pill ${active ? 'is-selected' : ''}" data-picker-type="${escapeHTML(t.id)}" aria-pressed="${active}">
              <span>${escapeHTML(t.label)}</span>
              <span class="pill-count">${t.count}</span>
            </button>`;
          }).join('')}
        </div>`;
      }
      topEl.hidden = !topHtml;
      topEl.innerHTML = topHtml;

      const filteredItems = ui.pickerTypeFilter === 'all'
        ? items
        : items.filter((item) => item.type === ui.pickerTypeFilter);

      const compatible = [];
      const others = [];
      for (const item of filteredItems) {
        if (!otherItem) {
          compatible.push(item);
        } else {
          const rule = category === 'top'
            ? P.getPairingRule(item.colorId, otherItem.colorId)
            : P.getPairingRule(otherItem.colorId, item.colorId);
          if (rule) compatible.push(item);
          else others.push(item);
        }
      }

      const sortBySeasonAndType = (list) => [...list].sort((a, b) => {
        if (otherItem) {
          const seasonDiff = Number(seasonsConflict(a, otherItem)) - Number(seasonsConflict(b, otherItem));
          if (seasonDiff !== 0) return seasonDiff;
        }
        return getTypeOrderIndex(category, a.type) - getTypeOrderIndex(category, b.type);
      });

      const renderRow = (item) => {
        const c = P.getColor(item.colorId);
        const sel = item.id === currentId;
        const subParts = [];
        if (!nameIncludesType(item)) {
          subParts.push(P.getTypeLabel(item.category, item.type));
        }
        subParts.push(c.shortLabel);
        if (item.season === 'ete') subParts.push('Été');
        else if (item.season === 'hiver') subParts.push('Hiver');
        return `<button type="button" class="picker-row ${sel ? 'is-selected' : ''}" data-pick-category="${category}" data-pick-id="${escapeHTML(item.id)}">
          <span class="picker-visual">${P.renderGarmentSVG(item.category, item.type, item.colorId)}</span>
          <span class="picker-meta">
            <span class="picker-name">${escapeHTML(item.name)}</span>
            <span class="picker-detail">${escapeHTML(subParts.join(' · '))}</span>
          </span>
          ${sel ? `<span class="picker-check" aria-hidden="true">${CHECK_SVG}</span>` : ''}
        </button>`;
      };

      const renderGroupedCard = (list) => {
        if (ui.pickerTypeFilter === 'all') {
          const groups = presentTypes
            .map((t) => {
              const groupItems = list.filter((item) => item.type === t.id);
              if (otherItem) {
                groupItems.sort((a, b) => Number(seasonsConflict(a, otherItem)) - Number(seasonsConflict(b, otherItem)));
              }
              return { label: t.label, items: groupItems };
            })
            .filter((g) => g.items.length > 0);
          if (groups.length >= 2) {
            return `<div class="grouped-card">${groups.map((g) => (
              `<div class="picker-group-head"><span>${escapeHTML(g.label)}</span><span>${g.items.length}</span></div>` +
              g.items.map(renderRow).join('')
            )).join('')}</div>`;
          }
        }
        return `<div class="grouped-card">${sortBySeasonAndType(list).map(renderRow).join('')}</div>`;
      };

      if (otherItem) {
        if (compatible.length > 0) {
          html += `<p class="sec-label">Compatibles (${compatible.length})</p>`;
          html += renderGroupedCard(compatible);
        }
        if (others.length > 0) {
          html += `<p class="sec-label">Autres pièces (${others.length}) · adapte le ${oppWord}</p>`;
          html += renderGroupedCard(others);
        }
      } else if (compatible.length > 0) {
        html += renderGroupedCard(compatible);
      }
    } else if (category === 'shoes') {
      topEl.hidden = true;
      topEl.innerHTML = '';
      const shoes = getItems('shoes', ctxId);
      const scored = shoes.map((shoe, idx) => {
        const ev = P.evaluateShoeForOutfit(shoe, topItem, bottomItem, ctxId);
        return { shoe, score: ev.score, tier: ev.tier, reason: ev.reason, idx };
      });
      scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
      const { activeShoeEntry } = resolveStageExtras(topItem, bottomItem, ctxId);
      const currentShoeId = activeShoeEntry ? activeShoeEntry.shoe.id : null;

      html += `<div class="grouped-card">${scored.map(({ shoe, tier, reason }) => {
        const c = P.getColor(shoe.colorId);
        const sel = shoe.id === currentShoeId;
        const badge = tier === 'ideal'
          ? '<span class="status-pill is-ok">Recommandé</span>'
          : (tier === 'avoid' ? '<span class="status-pill is-bad">À éviter</span>' : '');
        return `<button type="button" class="picker-row ${sel ? 'is-selected' : ''}" data-pick-category="shoes" data-pick-id="${escapeHTML(shoe.id)}">
          <span class="picker-visual">${P.renderGarmentSVG('shoes', shoe.type, shoe.colorId)}</span>
          <span class="picker-meta">
            <span class="picker-title-line"><span class="picker-name">${escapeHTML(shoe.name)} · ${escapeHTML(c.shortLabel)}</span>${badge}</span>
            <span class="picker-detail">${escapeHTML(reason)}</span>
          </span>
          ${sel ? `<span class="picker-check" aria-hidden="true">${CHECK_SVG}</span>` : ''}
        </button>`;
      }).join('')}</div>`;
    } else if (category === 'outerwear') {
      topEl.hidden = true;
      topEl.innerHTML = '';
      const { recOuter, activeOuter, defaultNone } = resolveStageExtras(topItem, bottomItem, ctxId);
      const currentOuterId = activeOuter ? activeOuter.id : 'none';
      const noneRow = `<button type="button" class="picker-row ${currentOuterId === 'none' ? 'is-selected' : ''}" data-pick-category="outerwear" data-pick-id="none">
        <span class="picker-visual is-icon"><svg class="ic" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/></svg></span>
        <span class="picker-meta">
          <span class="picker-title-line"><span class="picker-name">Sans veste</span>${defaultNone ? '<span class="status-pill is-ok">Conseillé</span>' : ''}</span>
          <span class="picker-detail">${defaultNone ? 'Adapté par temps chaud' : 'Tenue sans couche extérieure'}</span>
        </span>
        ${currentOuterId === 'none' ? `<span class="picker-check" aria-hidden="true">${CHECK_SVG}</span>` : ''}
      </button>`;

      const outerRows = recOuter.map((item, idx) => {
        const c = P.getColor(item.colorId);
        const sel = item.id === currentOuterId;
        const badge = !defaultNone && idx === 0 ? '<span class="status-pill is-ok">Recommandée</span>' : '';
        return `<button type="button" class="picker-row ${sel ? 'is-selected' : ''}" data-pick-category="outerwear" data-pick-id="${escapeHTML(item.id)}">
          <span class="picker-visual">${P.renderGarmentSVG('outerwear', item.type, item.colorId)}</span>
          <span class="picker-meta">
            <span class="picker-title-line"><span class="picker-name">${escapeHTML(item.name)}</span>${badge}</span>
            <span class="picker-detail">${escapeHTML(c.shortLabel)}${item.note ? ` · ${escapeHTML(item.note)}` : ''}</span>
          </span>
          ${sel ? `<span class="picker-check" aria-hidden="true">${CHECK_SVG}</span>` : ''}
        </button>`;
      }).join('');

      html += `<div class="grouped-card">${defaultNone ? noneRow + outerRows : outerRows + noneRow}</div>`;
    }

    bodyEl.innerHTML = html;
  }

  function selectComposerPiece(category, itemId, opts) {
    const keepAnchor = Boolean(opts && opts.keepAnchor);
    const ctxId = ui.composerContext;

    if (category === 'top') {
      const newTop = getItemById(itemId);
      if (!newTop) return;
      ui.selectedTopId = newTop.id;
      if (!keepAnchor) ui.composerAnchor = 'top';
      const curBottom = getItemById(ui.selectedBottomId);
      const stillValid = curBottom && itemMatchesContext(curBottom, ctxId) && P.getPairingRule(newTop.colorId, curBottom.colorId);
      if (!stillValid) {
        const { matches } = getCompatibleItems(newTop, ctxId);
        const nextBottom = matches.length > 0 ? matches[0].item : null;
        ui.selectedBottomId = nextBottom ? nextBottom.id : null;
        if (nextBottom) showToast(`Bas ajusté : ${formatPieceDisplay(nextBottom)}`);
      }
      ui.selectedShoesId = null;
      if (ui.selectedOuterwearId !== 'none') ui.selectedOuterwearId = null;
    } else if (category === 'bottom') {
      const newBottom = getItemById(itemId);
      if (!newBottom) return;
      ui.selectedBottomId = newBottom.id;
      if (!keepAnchor) ui.composerAnchor = 'bottom';
      const curTop = getItemById(ui.selectedTopId);
      const stillValid = curTop && itemMatchesContext(curTop, ctxId) && P.getPairingRule(curTop.colorId, newBottom.colorId);
      if (!stillValid) {
        const { matches } = getCompatibleItems(newBottom, ctxId);
        const nextTop = matches.length > 0 ? matches[0].item : null;
        ui.selectedTopId = nextTop ? nextTop.id : null;
        if (nextTop) showToast(`Haut ajusté : ${formatPieceDisplay(nextTop)}`);
      }
      ui.selectedShoesId = null;
      if (ui.selectedOuterwearId !== 'none') ui.selectedOuterwearId = null;
    } else if (category === 'shoes') {
      ui.selectedShoesId = itemId;
    } else if (category === 'outerwear') {
      ui.selectedOuterwearId = itemId;
    }

    setSheetOpen('outfitPickerSheet', false);
    renderComposer({ animateStage: true });
  }

  // =========================================================================
  // VUE 2 : DRESSING (ORGANISÉ PAR CONTEXTE / CATÉGORIE / TYPE + COULEURS)
  // =========================================================================

  const TRASH_SVG = '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
  const PLUS_MINI_SVG = '<svg class="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  /**
   * Trie les pièces par catégorie, type, ordre de palette officielle puis nom.
   */
  function sortWardrobeItems(items) {
    const catOrder = new Map(P.CATEGORIES.map((c, idx) => [c.id, idx]));
    return [...items].sort((a, b) => {
      const catDiff = (catOrder.get(a.category) ?? 99) - (catOrder.get(b.category) ?? 99);
      if (catDiff !== 0) return catDiff;
      const typeDiff = getTypeOrderIndex(a.category, a.type) - getTypeOrderIndex(b.category, b.type);
      if (typeDiff !== 0) return typeDiff;
      const palette = P.getPrimaryColors(a.category);
      const colIdxA = palette.indexOf(P.normalizeColorId(a.colorId));
      const colIdxB = palette.indexOf(P.normalizeColorId(b.colorId));
      const rankA = colIdxA >= 0 ? colIdxA : palette.length;
      const rankB = colIdxB >= 0 ? colIdxB : palette.length;
      if (rankDiff(rankA, rankB) !== 0) return rankDiff(rankA, rankB);
      return String(a.name || '').localeCompare(String(b.name || ''), 'fr');
    });
  }

  function rankDiff(a, b) {
    return a - b;
  }

  /**
   * Retourne les segments de catégorie pertinents selon le contexte actif.
   */
  function getDressingCategoriesForContext(ctxFilter) {
    const cats = [
      { id: 'all', label: 'Tout' },
      { id: 'top', label: 'Hauts' },
      { id: 'bottom', label: 'Bas' },
    ];
    const ctxObj = ctxFilter !== 'all' ? P.getContext(ctxFilter) : null;
    if (ctxFilter === 'all' || (ctxObj && ctxObj.hasOuterwear) || getItems('outerwear', ctxFilter).length > 0) {
      cats.push({ id: 'outerwear', label: 'Vestes' });
    }
    if (ctxFilter === 'all' || (ctxObj && ctxObj.hasShoes) || getItems('shoes', ctxFilter).length > 0) {
      cats.push({ id: 'shoes', label: 'Chauss.' });
    }
    return cats;
  }

  /**
   * Met à jour les 3 barres de filtres : contexte, catégorie et type de pièce.
   */
  function renderDressingFilters() {
    const ctxFilter = ui.dressingContextFilter;
    const allCtxIds = ['all', ...P.CONTEXTS.map((c) => c.id)];

    $('dressing-context-picker').innerHTML = allCtxIds.map((id) => {
      const active = ctxFilter === id;
      const label = id === 'all' ? 'Tout' : P.getContextLabel(id, true);
      return `<button type="button" class="ctx-pill ${active ? 'is-selected' : ''}" data-dressing-context="${id}" aria-pressed="${active}">
        ${renderContextIcon(id)}
        <span>${escapeHTML(label)}</span>
      </button>`;
    }).join('');

    const cats = getDressingCategoriesForContext(ctxFilter);
    if (!cats.some((c) => c.id === ui.dressingCategoryFilter)) {
      ui.dressingCategoryFilter = 'all';
      ui.dressingTypeFilter = 'all';
    }
    const catSegEl = $('dressing-cat-seg');
    catSegEl.innerHTML = cats.map((cat) => {
      const active = ui.dressingCategoryFilter === cat.id;
      return `<button type="button" data-dressing-cat="${cat.id}" aria-pressed="${active}">${escapeHTML(cat.label)}</button>`;
    }).join('');

    const catFilter = ui.dressingCategoryFilter;
    const ctxItems = getItems(null, ctxFilter);
    const types = P.getTypesForContext(ctxFilter, catFilter, ctxItems);
    if (ui.dressingTypeFilter !== 'all' && !types.some((t) => t.id === ui.dressingTypeFilter)) {
      ui.dressingTypeFilter = 'all';
    }

    const typeWrap = $('dressing-type-wrap');
    const typePillsEl = $('dressing-type-pills');
    if (types.length <= 1) {
      typeWrap.hidden = true;
      typePillsEl.innerHTML = '';
      return;
    }

    typeWrap.hidden = false;
    const allLabel = catFilter === 'outerwear' || catFilter === 'shoes' ? 'Toutes' : 'Tous';
    const parts = [];
    if (catFilter !== 'all') {
      const allActive = ui.dressingTypeFilter === 'all';
      parts.push(`<button type="button" class="type-filter-chip ${allActive ? 'is-selected' : ''}" data-dressing-type="all" aria-pressed="${allActive}">
        <span>${allLabel}</span>
      </button>`);
    }

    for (const t of types) {
      const active = ui.dressingTypeFilter === t.id;
      let badgeHtml = '';
      if (ctxFilter !== 'all' && P.isPaletteTracked(ctxFilter, t.category, t.id)) {
        const cov = P.getColorCoverage(state.wardrobe, { contextId: ctxFilter, category: t.category, typeId: t.id });
        badgeHtml = `<span class="type-chip-badge ${cov.isComplete ? 'is-complete' : ''}">${cov.coveredCount}/${cov.totalCount}</span>`;
      } else {
        const cnt = state.wardrobe.filter((i) => i.category === t.category && i.type === t.id && itemMatchesContext(i, ctxFilter)).length;
        if (cnt > 0) badgeHtml = `<span class="type-chip-badge">${cnt}</span>`;
      }
      parts.push(`<button type="button" class="type-filter-chip ${active ? 'is-selected' : ''}" data-dressing-type="${escapeHTML(t.id)}" data-dressing-type-cat="${escapeHTML(t.category)}" aria-pressed="${active}">
        <span>${escapeHTML(t.label)}</span>
        ${badgeHtml}
      </button>`);
    }
    typePillsEl.innerHTML = parts.join('');
  }

  /**
   * Carte d'une pièce possédée avec accès détail et actions directes Modifier / Supprimer.
   */
  function renderOwnedPieceCard(item, ctxFilter) {
    const c = P.getColor(item.colorId);
    const title = (item.name && item.name.trim()) ? item.name.trim() : P.getTypeLabel(item.category, item.type);
    const seasonTag = item.season === 'ete' ? 'Été' : item.season === 'hiver' ? 'Hiver' : '';
    const contexts = Array.isArray(item.contexts) ? item.contexts : [];
    const showCtxs = ctxFilter === 'all' || contexts.length > 1;
    const ctxTags = showCtxs
      ? contexts.slice(0, 2).map((cid) => `<span class="ctx-mini-tag">${escapeHTML(P.getContextLabel(cid, true))}</span>`).join('') +
        (contexts.length > 2 ? `<span class="ctx-mini-tag">+${contexts.length - 2}</span>` : '')
      : '';
    const displayLabel = formatPieceDisplay(item);

    return `<article class="piece-card">
      <button type="button" class="piece-card-main" data-open-detail="${escapeHTML(item.id)}">
        <div class="piece-card-visual">
          ${seasonTag ? `<span class="piece-season-badge">${seasonTag}</span>` : ''}
          ${P.renderGarmentSVG(item.category, item.type, item.colorId)}
        </div>
        <div class="piece-card-body">
          <span class="piece-card-name">${escapeHTML(title)}</span>
          <span class="piece-card-color">
            <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
            <span>${escapeHTML(c.shortLabel)}</span>
          </span>
          ${ctxTags ? `<div class="piece-card-ctxs">${ctxTags}</div>` : ''}
        </div>
      </button>
      <div class="piece-card-actions">
        <button type="button" class="piece-act-btn" data-edit-item="${escapeHTML(item.id)}">Modifier</button>
        <button type="button" class="piece-act-btn is-danger" data-confirm-delete="${escapeHTML(item.id)}" aria-label="Supprimer ${escapeHTML(displayLabel)}" title="Supprimer">${TRASH_SVG}</button>
      </div>
    </article>`;
  }

  /**
   * Tuile cliquable d'une couleur manquante pré-remplissant la modale d'ajout.
   */
  function renderMissingColorTile(entry, prefillCtx) {
    const c = P.getColor(entry.colorId);
    const colorLabel = P.getColorLabel(entry.colorId, entry.category);
    return `<button type="button" class="missing-tile" data-open-add="${escapeHTML(entry.category)}" data-prefill-type="${escapeHTML(entry.prefillType)}" data-prefill-color="${escapeHTML(entry.colorId)}" data-prefill-context="${escapeHTML(prefillCtx)}">
      <span class="missing-tile-visual">${P.renderGarmentSVG(entry.category, entry.prefillType, entry.colorId)}</span>
      <span class="missing-tile-meta">
        <span class="missing-tile-name">${escapeHTML(colorLabel)}</span>
        <span class="missing-tile-sub">
          <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
          <span>Manque</span>
        </span>
      </span>
      <span class="missing-tile-plus" aria-hidden="true">+</span>
    </button>`;
  }

  /**
   * Affiche une liste de pièces possédées en grille 2 colonnes, sous-groupée par type si pertinent.
   */
  function renderOwnedGridGrouped(items, ctxFilter, groupByType) {
    const sorted = sortWardrobeItems(items);
    if (groupByType && sorted.length > 0) {
      const byType = new Map();
      for (const item of sorted) {
        if (!byType.has(item.type)) byType.set(item.type, []);
        byType.get(item.type).push(item);
      }
      if (byType.size >= 2) {
        const blocks = [];
        for (const [tid, list] of byType.entries()) {
          const cat = list[0].category;
          blocks.push(`<div class="type-subhead"><span>${escapeHTML(P.getTypePluralLabel(cat, tid))}</span><span>${list.length}</span></div>`);
          blocks.push(`<div class="wardrobe-grid">${list.map((i) => renderOwnedPieceCard(i, ctxFilter)).join('')}</div>`);
        }
        return blocks.join('');
      }
    }
    return `<div class="wardrobe-grid">${sorted.map((i) => renderOwnedPieceCard(i, ctxFilter)).join('')}</div>`;
  }

  /**
   * Bandeau des 7 pastilles de la palette officielle (coche si possédée, bouton + si manquante).
   */
  function renderPaletteStrip(cov, prefillCtx) {
    return `<div class="palette-strip" aria-label="Couleurs de la palette">${cov.paletteStatus.map((slot) => {
      const c = P.getColor(slot.colorId);
      const label = P.getColorLabel(slot.colorId, cov.category);
      const fg = c.isLight ? '#1C1C1E' : '#FFFFFF';
      const dotCls = c.needsBorder ? ' needs-border' : '';
      if (slot.owned) {
        return `<div class="palette-dot-item">
          <span class="palette-dot-circle is-owned${dotCls}" style="background:${c.hex};color:${fg}" title="${escapeHTML(label)} · Acquis">${CHECK_SVG}</span>
        </div>`;
      }
      return `<div class="palette-dot-item">
        <button type="button" class="palette-dot-circle is-missing${dotCls}" style="background:${c.hex};color:${fg}"
          data-open-add="${escapeHTML(cov.category)}"
          data-prefill-type="${escapeHTML(cov.prefillType)}"
          data-prefill-color="${escapeHTML(slot.colorId)}"
          data-prefill-context="${escapeHTML(prefillCtx)}"
          aria-label="Ajouter ${escapeHTML(label)}"
          title="Ajouter ${escapeHTML(label)}">${PLUS_MINI_SVG}</button>
      </div>`;
    }).join('')}</div>`;
  }

  /**
   * Sélecteur segmenté Tout / J'ai / Manque.
   */
  function renderViewModeSeg(ownedCount, missingCount) {
    const mode = ui.dressingViewMode;
    return `<div class="seg three dressing-mode-seg" role="group" aria-label="Filtrer par disponibilité">
      <button type="button" data-dressing-mode="all" aria-pressed="${mode === 'all'}">Tout</button>
      <button type="button" data-dressing-mode="owned" aria-pressed="${mode === 'owned'}">J’ai (${ownedCount})</button>
      <button type="button" data-dressing-mode="missing" aria-pressed="${mode === 'missing'}">Manque (${missingCount})</button>
    </div>`;
  }

  /**
   * Cas 1 : vue ciblée suivie (ex. Date + Pull, Date + Hauts, Tout + Pull).
   */
  function renderTrackedSingleView(ctxFilter, catFilter, typeFilter, summaryEl, listEl) {
    const cov = P.getColorCoverage(state.wardrobe, { contextId: ctxFilter, category: catFilter, typeId: typeFilter });
    const prefillCtx = ctxFilter === 'all' ? 'date' : ctxFilter;
    const ctxShort = ctxFilter === 'all' ? 'Tous contextes' : P.getContextLabel(ctxFilter, true);
    const scopeTitle = typeFilter !== 'all' ? P.getTypePluralLabel(catFilter, typeFilter) : P.getCategoryLabel(catFilter, true);
    const barWidth = cov.totalCount > 0 ? Math.round((cov.coveredCount / cov.totalCount) * 100) : 100;
    const missingCount = cov.missingColors.length;
    const mode = ui.dressingViewMode;

    summaryEl.innerHTML = `<section class="dressing-summary-card">
      <div class="hero-top-row">
        <h2 class="dressing-summary-title">${escapeHTML(scopeTitle)} · ${escapeHTML(ctxShort)}</h2>
        <span class="status-pill ${cov.isComplete ? 'is-ok' : ''}">${cov.isComplete ? '✓ ' : ''}${cov.coveredCount} / ${cov.totalCount} couleurs</span>
      </div>
      <div class="progress-track" aria-hidden="true">
        <span class="progress-fill ${cov.isComplete ? 'is-complete' : ''}" style="width:${barWidth}%"></span>
      </div>
      ${renderPaletteStrip(cov, prefillCtx)}
      ${renderViewModeSeg(cov.ownedCount, missingCount)}
    </section>`;

    const blocks = [];
    if (mode !== 'missing') {
      const emptyLabel = typeFilter !== 'all'
        ? `Aucun ${P.getTypeLabel(catFilter, typeFilter).toLowerCase()} pour ${ctxShort} pour l’instant.`
        : `Aucune pièce (${P.getCategoryLabel(catFilter, true).toLowerCase()}) pour ${ctxShort} pour l’instant.`;
      const ownedBody = cov.ownedCount === 0
        ? `<div class="dressing-empty-inline">${escapeHTML(emptyLabel)}</div>`
        : renderOwnedGridGrouped(cov.ownedItems, ctxFilter, typeFilter === 'all');
      blocks.push(`<div class="gallery-section">
        <div class="gallery-section-head">
          <span class="sec-label">J’ai (${cov.ownedCount})</span>
          <button type="button" class="shop-add-btn" data-open-add="${escapeHTML(catFilter)}" data-prefill-type="${escapeHTML(cov.prefillType)}" data-prefill-context="${escapeHTML(prefillCtx)}">+ Ajouter</button>
        </div>
        ${ownedBody}
      </div>`);
    }

    if (mode !== 'owned') {
      const missingBody = cov.isComplete
        ? '<div class="palette-done-card">Toutes les couleurs sont présentes ✓</div>'
        : `<div class="missing-grid">${cov.missingColors.map((entry) => renderMissingColorTile(entry, prefillCtx)).join('')}</div>`;
      blocks.push(`<div class="gallery-section">
        <div class="gallery-section-head">
          <span class="sec-label">Couleurs manquantes</span>
          <span class="status-pill ${cov.isComplete ? 'is-ok' : ''}">${cov.isComplete ? '✓ Complet' : `Manque ${missingCount}`}</span>
        </div>
        ${missingBody}
      </div>`);
    }
    listEl.innerHTML = blocks.join('');
  }

  /**
   * Cas 2 : vue d'ensemble d'un contexte suivi (Date, Boulot ou Quotidien).
   */
  function renderTrackedContextOverview(ctxFilter, summaryEl, listEl) {
    const topCov = P.getColorCoverage(state.wardrobe, { contextId: ctxFilter, category: 'top', typeId: 'all' });
    const botCov = P.getColorCoverage(state.wardrobe, { contextId: ctxFilter, category: 'bottom', typeId: 'all' });
    const doneColors = topCov.coveredCount + botCov.coveredCount;
    const totalColors = topCov.totalCount + botCov.totalCount;
    const totalOwned = topCov.ownedCount + botCov.ownedCount;
    const totalMissing = topCov.missingColors.length + botCov.missingColors.length;
    const isComplete = totalMissing === 0;
    const barWidth = totalColors > 0 ? Math.round((doneColors / totalColors) * 100) : 100;
    const mode = ui.dressingViewMode;

    summaryEl.innerHTML = `<section class="dressing-summary-card">
      <div class="hero-top-row">
        <h2 class="dressing-summary-title">${escapeHTML(P.getContextLabel(ctxFilter, false))}</h2>
        <span class="status-pill ${isComplete ? 'is-ok' : ''}">${isComplete ? '✓ ' : ''}${doneColors} / ${totalColors} couleurs</span>
      </div>
      <div class="progress-track" aria-hidden="true">
        <span class="progress-fill ${isComplete ? 'is-complete' : ''}" style="width:${barWidth}%"></span>
      </div>
      <div class="summary-jumps">
        <button type="button" class="summary-jump-btn ${topCov.isComplete ? 'is-complete' : ''}" data-dressing-cat="top">
          <span>Hauts</span>
          <span class="summary-jump-count">${topCov.coveredCount}/${topCov.totalCount}</span>
        </button>
        <button type="button" class="summary-jump-btn ${botCov.isComplete ? 'is-complete' : ''}" data-dressing-cat="bottom">
          <span>Bas</span>
          <span class="summary-jump-count">${botCov.coveredCount}/${botCov.totalCount}</span>
        </button>
      </div>
      ${renderViewModeSeg(totalOwned, totalMissing)}
    </section>`;

    const blocks = [];
    const renderTrackedSection = (title, cov) => {
      const inner = [];
      if (mode !== 'missing') {
        inner.push(cov.ownedCount > 0
          ? renderOwnedGridGrouped(cov.ownedItems, ctxFilter, true)
          : `<div class="dressing-empty-inline">Aucune pièce (${escapeHTML(title.toLowerCase())}) pour ce contexte.</div>`);
      }
      if (mode !== 'owned') {
        if (cov.isComplete) {
          if (mode === 'missing') inner.push('<div class="palette-done-card">Toutes les couleurs sont présentes ✓</div>');
        } else {
          inner.push(`<div class="missing-subhead"><span>Couleurs manquantes</span><span>${cov.missingColors.length}</span></div>`);
          inner.push(`<div class="missing-grid">${cov.missingColors.map((entry) => renderMissingColorTile(entry, ctxFilter)).join('')}</div>`);
        }
      }
      return `<div class="gallery-section">
        <div class="gallery-section-head">
          <span class="sec-label">${escapeHTML(title)}</span>
          <div class="gallery-section-actions">
            <span class="status-pill ${cov.isComplete ? 'is-ok' : ''}">${cov.coveredCount}/${cov.totalCount}</span>
            ${mode !== 'missing' ? `<button type="button" class="shop-add-btn" data-open-add="${escapeHTML(cov.category)}" data-prefill-type="${escapeHTML(cov.prefillType)}" data-prefill-context="${escapeHTML(ctxFilter)}">+ Ajouter</button>` : ''}
          </div>
        </div>
        ${inner.join('')}
      </div>`;
    };

    blocks.push(renderTrackedSection('Hauts', topCov));
    blocks.push(renderTrackedSection('Bas', botCov));

    if (mode !== 'missing') {
      for (const extraCat of ['outerwear', 'shoes']) {
        const extraItems = getItems(extraCat, ctxFilter);
        if (extraItems.length === 0) continue;
        blocks.push(`<div class="gallery-section">
          <div class="gallery-section-head">
            <span class="sec-label">${escapeHTML(P.getCategoryLabel(extraCat, true))}</span>
            <span class="step-hint">${extraItems.length}</span>
          </div>
          ${renderOwnedGridGrouped(extraItems, ctxFilter, false)}
        </div>`);
      }
    }
    listEl.innerHTML = blocks.join('');
  }

  /**
   * Cas 3 : vues non suivies sur la palette (Tout+Tout, Maison, Sport, Vestes, Chaussures, Pyjama).
   */
  function renderUntrackedWardrobeView(ctxFilter, catFilter, typeFilter, summaryEl, listEl) {
    const items = state.wardrobe.filter((item) => {
      if (!itemMatchesContext(item, ctxFilter)) return false;
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      return true;
    });
    const addCat = catFilter !== 'all' ? catFilter : 'top';
    const addType = typeFilter !== 'all' && P.getTypeCategory(typeFilter) === addCat
      ? typeFilter
      : P.getDefaultTypeForContext(ctxFilter === 'all' ? 'date' : ctxFilter, addCat);
    const addCtx = ctxFilter === 'all' ? 'date' : ctxFilter;

    summaryEl.innerHTML = `<div class="dressing-toolbar-row">
      <span class="dressing-toolbar-count">${items.length} pièce${items.length > 1 ? 's' : ''}</span>
      <button type="button" class="shop-add-btn" data-open-add="${escapeHTML(addCat)}" data-prefill-type="${escapeHTML(addType)}" data-prefill-context="${escapeHTML(addCtx)}">+ Ajouter</button>
    </div>`;

    if (items.length === 0) {
      listEl.innerHTML = `<div class="empty-state">
        <h3>Aucune pièce ici</h3>
        <p>Ajoute une pièce pour compléter cette section.</p>
        <button type="button" class="btn" data-open-add="${escapeHTML(addCat)}" data-prefill-type="${escapeHTML(addType)}" data-prefill-context="${escapeHTML(addCtx)}">+ Ajouter une pièce</button>
      </div>`;
      return;
    }

    const sections = P.CATEGORIES
      .map((cat) => ({ cat, items: items.filter((i) => i.category === cat.id) }))
      .filter((s) => s.items.length > 0);

    listEl.innerHTML = sections.map((sec) => {
      const groupByType = (sec.cat.id === 'top' || sec.cat.id === 'bottom') && typeFilter === 'all';
      return `<div class="gallery-section">
        <div class="gallery-section-head">
          <span class="sec-label">${escapeHTML(sec.cat.plural)}</span>
          <span class="step-hint">${sec.items.length}</span>
        </div>
        ${renderOwnedGridGrouped(sec.items, ctxFilter, groupByType)}
      </div>`;
    }).join('');
  }

  /**
   * Orchestrateur de la vue Dressing : filtres, recherche, suivi palette et actions directes.
   */
  function renderDressing() {
    const searchQ = normalizeText((ui.dressingSearchQuery || '').trim());
    $('dressing-search-clear').hidden = !searchQ;

    renderDressingFilters();

    const ctxFilter = ui.dressingContextFilter;
    const catFilter = ui.dressingCategoryFilter;
    const typeFilter = ui.dressingTypeFilter;
    const summaryEl = $('dressing-summary');
    const listEl = $('wardrobe-list');

    // Mode recherche : filtre uniquement les pièces possédées
    if (searchQ) {
      summaryEl.innerHTML = '';
      const matched = state.wardrobe.filter((item) => {
        if (!itemMatchesContext(item, ctxFilter)) return false;
        if (catFilter !== 'all' && item.category !== catFilter) return false;
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        const hay = normalizeText([
          item.name,
          item.note,
          P.getColorLabel(item.colorId, item.category),
          P.getColor(item.colorId).shortLabel,
          P.getTypeLabel(item.category, item.type),
        ].join(' '));
        return hay.includes(searchQ);
      });

      if (matched.length === 0) {
        listEl.innerHTML = `<div class="empty-state">
          <h3>Aucun résultat</h3>
          <p>Essaie un autre mot-clé ou efface la recherche.</p>
          <button type="button" class="btn" id="dressing-clear-search">Effacer la recherche</button>
        </div>`;
        return;
      }

      const sections = P.CATEGORIES
        .map((cat) => ({ cat, items: matched.filter((i) => i.category === cat.id) }))
        .filter((s) => s.items.length > 0);
      listEl.innerHTML = sections.map((sec) => `<div class="gallery-section">
        <div class="gallery-section-head">
          <span class="sec-label">${escapeHTML(sec.cat.plural)}</span>
          <span class="step-hint">${sec.items.length}</span>
        </div>
        ${renderOwnedGridGrouped(sec.items, ctxFilter, false)}
      </div>`).join('');
      return;
    }

    if ((catFilter === 'top' || catFilter === 'bottom') && P.isPaletteTracked(ctxFilter, catFilter, typeFilter)) {
      renderTrackedSingleView(ctxFilter, catFilter, typeFilter, summaryEl, listEl);
      return;
    }
    if (P.PALETTE_TRACKED_CONTEXTS.includes(ctxFilter) && catFilter === 'all' && typeFilter === 'all') {
      renderTrackedContextOverview(ctxFilter, summaryEl, listEl);
      return;
    }
    renderUntrackedWardrobeView(ctxFilter, catFilter, typeFilter, summaryEl, listEl);
  }

  /**
   * Demande confirmation avant de supprimer une pièce depuis sa carte Dressing.
   */
  async function confirmDeleteItem(id) {
    const item = getItemById(id);
    if (!item) return;
    const ok = await askConfirm({
      title: 'Supprimer cette pièce ?',
      message: `Retirer « ${formatPieceDisplay(item)} » de ton dressing ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    deleteItem(id);
  }

  function openPieceDetail(itemId) {
    const item = getItemById(itemId);
    if (!item) return;
    ui.detailItemId = item.id;
    const c = P.getColor(item.colorId);
    const title = (item.name && item.name.trim()) ? item.name.trim() : P.getTypeLabel(item.category, item.type);
    const ctxTags = (item.contexts || []).map((cid) => `<span class="status-pill">${escapeHTML(P.getContextLabel(cid, true))}</span>`).join('');
    const seasonTag = item.season === 'ete' ? '<span class="status-pill is-sand">Été</span>' : item.season === 'hiver' ? '<span class="status-pill is-accent">Hiver</span>' : '';

    let compatInfo = '';
    if (item.category === 'top' || item.category === 'bottom') {
      const { matches } = getCompatibleItems(item, 'all');
      compatInfo = `<span class="status-pill is-ok">${matches.length} tenue${matches.length > 1 ? 's' : ''} compatible${matches.length > 1 ? 's' : ''}</span>`;
    }

    const cleanNote = (item.note || '').trim();
    const noteLower = cleanNote.toLowerCase();
    const isDuplicateSeason = (item.season === 'hiver' && noteLower === 'hiver') || (item.season === 'ete' && (noteLower === 'été' || noteLower === 'ete'));
    $('pieceDetailTitle').textContent = P.getCategoryLabel(item.category, false);
    $('pieceDetailBody').innerHTML = `
      <div class="detail-hero">
        <div class="detail-visual">${P.renderGarmentSVG(item.category, item.type, item.colorId)}</div>
        <div class="detail-meta">
          <h3>${escapeHTML(title)}</h3>
          <div class="detail-sub">
            <span class="swatch-dot ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}"></span>
            <span>${escapeHTML(P.getColorLabel(item.colorId, item.category))}</span>
          </div>
          ${cleanNote && !isDuplicateSeason ? `<div class="detail-note">${escapeHTML(cleanNote)}</div>` : ''}
          <div class="detail-tags">${ctxTags}${seasonTag}${compatInfo}</div>
        </div>
      </div>
      <div class="sheet-actions-stack">
        <button type="button" class="btn" data-compose-with="${escapeHTML(item.id)}">Composer avec cette pièce</button>
        <button type="button" class="ghost-btn" data-edit-item="${escapeHTML(item.id)}">Modifier la pièce</button>
        <button type="button" class="ghost-btn is-danger" data-delete-item="${escapeHTML(item.id)}">Supprimer</button>
      </div>`;
    setSheetOpen('pieceDetailSheet', true);
  }

  // =========================================================================
  // VUE 3 : PARFUMS (HERO 2 ACTIFS + GUIDE SHEET)
  // =========================================================================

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
    const byId = new Map(getAllPerfumeSlots().map((s) => [s.id, s]));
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
    state.ownedPerfumes = wasOwned ? prevOwned.filter((id) => id !== slotId) : [...prevOwned, slotId].slice(0, MAX_OWNED_PERFUMES);
    S.saveState(state);
    renderParfums();
    showToast(
      wasOwned ? `${slot.shortName} retiré` : `${slot.shortName} acquis (${state.ownedPerfumes.length}/${MAX_OWNED_PERFUMES})`,
      'Annuler',
      () => {
        state.ownedPerfumes = prevOwned;
        S.saveState(state);
        renderParfums();
      }
    );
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
    const ownedSlots = getOwnedPerfumeSlots();
    const atLimit = ownedSlots.length >= MAX_OWNED_PERFUMES;
    const customPerfumes = getCustomPerfumes();

    const activeCards = [];
    for (let i = 0; i < MAX_OWNED_PERFUMES; i++) {
      const slot = ownedSlots[i];
      if (slot) {
        const doses = [];
        if (showSummer) doses.push(`<span class="dose-tag">Été ${escapeHTML(slot.summerBadge)}</span>`);
        if (showWinter) doses.push(`<span class="dose-tag">Hiver ${escapeHTML(slot.winterBadge)}</span>`);
        activeCards.push(`<div class="active-slot-card">
          <span class="slot-eyebrow">${slot.occasion === 'date' ? 'Date &amp; intimité' : 'Quotidien'}</span>
          <div>
            <div class="slot-title">${escapeHTML(slot.shortName)}</div>
            <div class="slot-house">${escapeHTML(slot.houseShortName || '')}</div>
          </div>
          <div class="slot-doses">${doses.join('')}</div>
        </div>`);
      } else {
        activeCards.push(`<div class="active-slot-card is-empty">
          <strong>Slot ${i + 1} libre</strong>
          <span>Choisis un parfum ci-dessous</span>
        </div>`);
      }
    }

    const renderSlot = (occLabel, slot, isCustom) => {
      const owned = isPerfumeOwned(slot.id);
      const blocked = !owned && atLimit;
      const nameHtml = escapeHTML(slot.name);
      const doses = [];
      if (showSummer) doses.push(`<div class="parfum-dose-line"><span class="dose-tag">Été ${escapeHTML(slot.summerBadge)}</span><span>${escapeHTML(slot.summerText)}</span></div>`);
      if (showWinter) doses.push(`<div class="parfum-dose-line"><span class="dose-tag">Hiver ${escapeHTML(slot.winterBadge)}</span><span>${escapeHTML(slot.winterText)}</span></div>`);

      return `<div class="parfum-slot-item ${owned ? 'is-owned' : ''}">
        <div class="parfum-slot-top">
          <span class="parfum-occ-label">${occLabel}${isCustom && slot.brand ? ` · ${escapeHTML(slot.brand)}` : ''}</span>
          <button type="button" class="own-toggle-btn ${owned ? 'is-owned' : ''}" data-toggle-parfum="${escapeHTML(slot.id)}" aria-pressed="${owned}">
            ${owned ? 'Acquis ✓' : (blocked ? `Max ${MAX_OWNED_PERFUMES}` : 'Acquérir')}
          </button>
        </div>
        <div class="parfum-name-row">
          <div class="parfum-name">${nameHtml}</div>
        </div>
        ${slot.caution ? `<p class="parfum-caution">${escapeHTML(slot.caution)}</p>` : ''}
        <div class="parfum-dose-list">${doses.join('')}</div>
        ${isCustom ? `<div class="parfum-custom-actions">
          <button type="button" class="small-action-btn" data-edit-parfum="${escapeHTML(slot.id)}">Modifier</button>
          <button type="button" class="small-action-btn is-danger" data-delete-parfum="${escapeHTML(slot.id)}">Supprimer</button>
        </div>` : ''}
      </div>`;
    };

    const housesHtml = guide.houses.map((h) => `
      <section class="house-card">
        <div class="house-head">
          <div>
            <h3>${escapeHTML(h.name)}</h3>
            <p>${escapeHTML(h.tagline)}</p>
          </div>
          <span class="status-pill is-sand">#${h.rank}</span>
        </div>
        ${renderSlot('Boulot &amp; sorties', h.daily, false)}
        ${renderSlot('Dates &amp; intimité', h.date, false)}
      </section>`).join('');

    const customHtml = `<section class="house-card">
      <div class="house-head">
        <div>
          <h3>Mes parfums</h3>
          <p>Ajoute tes propres références</p>
        </div>
        <button type="button" class="shop-add-btn" data-open-parfum-add="1">+ Ajouter</button>
      </div>
      ${customPerfumes.length > 0
        ? customPerfumes.map((p) => renderSlot(p.occasion === 'date' ? 'Dates &amp; intimité' : 'Boulot &amp; sorties', p, true)).join('')
        : '<p class="form-hint">Aucun parfum personnalisé enregistré.</p>'}
    </section>`;

    contentEl.innerHTML = `
      <section class="active-perfumes-hero">
        <div class="hero-top-row">
          <h2>Mes 2 parfums actifs</h2>
          <span class="status-pill ${ownedSlots.length > 0 ? 'is-ok' : ''}">${ownedSlots.length} / ${MAX_OWNED_PERFUMES}</span>
        </div>
        <div class="active-slots-grid">${activeCards.join('')}</div>
        <p class="hero-rule-note">${escapeHTML(guide.ruleSummary)}</p>
      </section>
      ${housesHtml}
      ${customHtml}`;
  }

  function openParfumGuide() {
    const guide = P.PERFUME_GUIDE;
    if (!guide) return;
    const season = ui.parfumSeason || 'all';
    const showSummer = season === 'all' || season === 'ete';
    const showWinter = season === 'all' || season === 'hiver';

    const allRows = guide.houses.map((h) => ({
      label: h.shortName,
      daily: h.daily ? [h.daily] : [],
      date: h.date ? [h.date] : [],
    }));
    getCustomPerfumes().forEach((p) => {
      const lbl = (p.brand || '').trim() || 'Perso';
      let g = allRows.find((r) => r.label.toLowerCase() === lbl.toLowerCase());
      if (!g) {
        g = { label: lbl, daily: [], date: [] };
        allRows.push(g);
      }
      if (p.occasion === 'date') g.date.push(p);
      else g.daily.push(p);
    });

    const fmtCell = (list) => {
      if (!list.length) return '—';
      return list.map((s) => {
        const d = [];
        if (showSummer) d.push(`Été ${escapeHTML(s.summerBadge)}`);
        if (showWinter) d.push(`Hiver ${escapeHTML(s.winterBadge)}`);
        return `<div><strong>${escapeHTML(s.shortName)}</strong>${isPerfumeOwned(s.id) ? ' ✓' : ''}<br><small>${d.join(' · ')}</small></div>`;
      }).join('');
    };

    const placement = guide.placement.filter((i) => season === 'all' || i.season === season);
    $('parfumGuideBody').innerHTML = `
      <div class="sheet-group">
        <span class="sheet-label">Mémo express (pschitts sur habits)</span>
        <div class="grouped-card">
          <table class="memo-table">
            <thead><tr><th>Maison</th><th>Boulot</th><th>Dates</th></tr></thead>
            <tbody>${allRows.map((r) => `<tr><td><strong>${escapeHTML(r.label)}</strong></td><td>${fmtCell(r.daily)}</td><td>${fmtCell(r.date)}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
      <div class="sheet-group">
        <span class="sheet-label">Où et comment vaporiser</span>
        <div class="grouped-card">${placement.map((i) => `
          <div class="info-row">
            <div class="info-row-head"><strong>${escapeHTML(i.title)}</strong><span class="status-pill">${escapeHTML(i.temp)}</span></div>
            <p>${escapeHTML(i.text)}</p>
          </div>`).join('')}
        </div>
      </div>
      <div class="sheet-group">
        <span class="sheet-label">Les 3 réflexes vêtements</span>
        <div class="grouped-card">${guide.reflexes.map((r) => `
          <div class="info-row">
            <div class="info-row-head"><strong>${escapeHTML(r.title)}</strong></div>
            <p>${escapeHTML(r.text)}</p>
          </div>`).join('')}
        </div>
      </div>`;
    setSheetOpen('parfumGuideSheet', true);
  }

  // =========================================================================
  // MODALES : PIÈCE & PARFUM
  // =========================================================================

  function canMarkPerfumeOwnedInModal() {
    const ownedList = Array.isArray(state.ownedPerfumes) ? state.ownedPerfumes : [];
    const others = ui.parfumModal.editId ? ownedList.filter((id) => id !== ui.parfumModal.editId).length : ownedList.length;
    return others < MAX_OWNED_PERFUMES;
  }

  function renderPerfumeModalState() {
    const occ = ui.parfumModal.occasion === 'date' ? 'date' : 'daily';
    document.querySelectorAll('[data-parfum-form-occ]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.parfumFormOcc === occ)));
    const canOwn = canMarkPerfumeOwnedInModal();
    if (!canOwn && ui.parfumModal.owned) ui.parfumModal.owned = false;
    $('parfum-owned-no').setAttribute('aria-pressed', String(!ui.parfumModal.owned));
    $('parfum-owned-yes').setAttribute('aria-pressed', String(ui.parfumModal.owned));
    $('parfum-owned-yes').disabled = !canOwn;
    $('parfum-owned-hint').textContent = canOwn
      ? `${getOwnedPerfumeSlots().length} / ${MAX_OWNED_PERFUMES} acquis actuellement.`
      : `Limite atteinte (${MAX_OWNED_PERFUMES}/${MAX_OWNED_PERFUMES}). Retire un parfum existant d’abord.`;
    $('parfum-owned-hint').className = canOwn ? 'form-hint' : 'form-hint is-warn';
  }

  function openPerfumeModal(editId) {
    const existing = editId ? getCustomPerfumes().find((p) => p.id === editId) : null;
    ui.parfumModal.open = true;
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
    renderPerfumeModalState();
    setSheetOpen('parfum-modal', true);
    $('parfum-form-name').focus();
  }

  function closePerfumeModal() {
    ui.parfumModal.open = false;
    setSheetOpen('parfum-modal', false);
  }

  function handlePerfumeFormSubmit(e) {
    e.preventDefault();
    const name = $('parfum-form-name').value.trim();
    if (!name) {
      showToast('Indique le nom du parfum');
      $('parfum-form-name').focus();
      return;
    }
    const editId = ui.parfumModal.editId;
    const summerBadge = $('parfum-form-summer').value.trim() || '2';
    const winterBadge = $('parfum-form-winter').value.trim() || '3';
    const payload = {
      id: editId || S.generateId('parfum'),
      name,
      shortName: name,
      brand: $('parfum-form-brand').value.trim(),
      occasion: ui.parfumModal.occasion === 'date' ? 'date' : 'daily',
      summerBadge,
      summerText: `${summerBadge} pschitts sur le haut.`,
      winterBadge,
      winterText: `${winterBadge} pschitts sur les habits.`,
      caution: $('parfum-form-caution').value.trim(),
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
    const withoutId = (Array.isArray(state.ownedPerfumes) ? state.ownedPerfumes : []).filter((id) => id !== normalized.id);
    const wantOwned = Boolean(ui.parfumModal.owned) && canMarkPerfumeOwnedInModal();
    state.ownedPerfumes = wantOwned && withoutId.length < MAX_OWNED_PERFUMES ? [...withoutId, normalized.id] : withoutId;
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
      state.customPerfumes.splice(idx, 0, removed);
      state.ownedPerfumes = prevOwned;
      S.saveState(state);
      renderParfums();
    });
  }

  function openModal(options) {
    setSheetOpen('settingsSheet', false);
    setSheetOpen('pieceDetailSheet', false);
    const opts = options || {};
    const editItem = opts.editId ? getItemById(opts.editId) : null;

    ui.modal.open = true;
    ui.modal.editId = editItem ? editItem.id : null;
    ui.modal.category = editItem ? editItem.category : (opts.category || 'top');
    const validTypes = P.GARMENT_TYPES[ui.modal.category] || [];
    const reqType = opts.type && validTypes.some((t) => t.id === opts.type) ? opts.type : null;
    const dressingType = (!editItem && !reqType && ui.view === 'dressing' && ui.dressingTypeFilter !== 'all' && P.getTypeCategory(ui.dressingTypeFilter) === ui.modal.category)
      ? ui.dressingTypeFilter
      : null;
    ui.modal.type = editItem ? editItem.type : (reqType || dressingType || validTypes[0].id);

    const primaryList = P.getPrimaryColors(ui.modal.category);
    const secondaryList = P.getSecondaryColors(ui.modal.category);
    ui.modal.colorId = editItem ? editItem.colorId : (opts.colorId || primaryList[0]);
    ui.modal.season = editItem && (editItem.season === 'hiver' || editItem.season === 'ete') ? editItem.season : 'all';
    ui.modal.showSecondaryColors = secondaryList.includes(ui.modal.colorId);

    if (editItem) ui.modal.contexts = [...(editItem.contexts || ['date'])];
    else if (opts.contextId && P.getContext(opts.contextId)) ui.modal.contexts = [opts.contextId];
    else if (ui.view === 'composer' && ui.composerContext !== 'all') ui.modal.contexts = [ui.composerContext];
    else if (ui.view === 'dressing' && ui.dressingContextFilter !== 'all') ui.modal.contexts = [ui.dressingContextFilter];
    else ui.modal.contexts = ['date'];

    $('modal-title').textContent = editItem ? 'Modifier la pièce' : 'Ajouter une pièce';
    $('modal-submit-btn').textContent = editItem ? 'Enregistrer' : 'Ajouter';
    $('form-item-id').value = editItem ? editItem.id : '';
    $('form-name').value = editItem ? editItem.name : (opts.name || '');
    $('form-note').value = editItem ? (editItem.note || '') : '';

    renderModalBody();
    setSheetOpen('garment-modal', true);
  }

  function closeModal() {
    ui.modal.open = false;
    setSheetOpen('garment-modal', false);
  }

  function renderModalPreview() {
    const { category, type, colorId, contexts, season } = ui.modal;
    const title = $('form-name').value.trim() || P.getTypeLabel(category, type);
    const note = $('form-note').value.trim();
    const ctxText = contexts.map((id) => P.getContextLabel(id, true)).join(', ');
    const seasonText = season === 'ete' ? 'Été' : season === 'hiver' ? 'Hiver' : '';
    $('modal-preview-strip').innerHTML = `
      <div class="modal-preview-visual">${P.renderGarmentSVG(category, type, colorId)}</div>
      <div>
        <div class="modal-preview-name">${escapeHTML(title)}${note ? ` · ${escapeHTML(note)}` : ''}</div>
        <div class="modal-preview-sub">${escapeHTML(P.getColorLabel(colorId, category))}${ctxText ? ` · ${escapeHTML(ctxText)}` : ''}${seasonText ? ` · ${seasonText}` : ''}</div>
      </div>`;
  }

  function renderModalBody() {
    const { category, type, contexts, showSecondaryColors, season } = ui.modal;
    document.querySelectorAll('[data-form-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.formCat === category)));
    document.querySelectorAll('[data-form-season]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.formSeason === (season || 'all'))));

    $('form-context-chips').innerHTML = P.CONTEXTS.map((ctx) => {
      const sel = contexts.includes(ctx.id);
      return `<button type="button" class="type-chip ${sel ? 'is-selected' : ''}" data-form-context="${ctx.id}" aria-pressed="${sel}">${escapeHTML(ctx.label)}</button>`;
    }).join('');

    const types = P.GARMENT_TYPES[category] || [];
    if (types.length > 0 && !types.some((t) => t.id === type)) ui.modal.type = types[0].id;
    $('form-type-chips').innerHTML = types.map((t) => `<button type="button" class="type-chip ${t.id === ui.modal.type ? 'is-selected' : ''}" data-form-type="${t.id}">${escapeHTML(t.label)}</button>`).join('');

    const renderColorBtn = (cid) => {
      const c = P.getColor(cid);
      const sel = cid === ui.modal.colorId;
      const checkColor = c.isLight ? '#1C1C1E' : '#FFFFFF';
      return `<button type="button" class="color-option ${sel ? 'is-selected' : ''}" data-form-color="${cid}">
        <span class="color-option-swatch ${c.needsBorder ? 'needs-border' : ''}" style="background:${c.hex}">
          ${sel ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${checkColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
        </span>
        <span class="color-option-name">${escapeHTML(P.getColorLabel(cid, category))}</span>
      </button>`;
    };

    const primary = P.getPrimaryColors(category);
    const secondary = P.getSecondaryColors(category);
    $('form-primary-colors').innerHTML = primary.map(renderColorBtn).join('');
    $('form-secondary-colors').innerHTML = secondary.map(renderColorBtn).join('');
    $('toggle-secondary-colors').hidden = secondary.length === 0;
    $('form-secondary-colors').hidden = secondary.length === 0 || !showSecondaryColors;
    if (secondary.length > 0) {
      $('toggle-secondary-colors').textContent = showSecondaryColors
        ? '− Masquer les autres couleurs'
        : '+ Autres couleurs de la palette';
    }
    renderModalPreview();
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const { editId, category, type, colorId, contexts, season: explicitSeason } = ui.modal;
    const rawName = $('form-name').value.trim();
    const note = $('form-note').value.trim();
    const name = rawName || P.getTypeLabel(category, type);
    const finalContexts = contexts.length > 0 ? [...contexts] : ['date'];

    let season;
    if (explicitSeason === 'hiver' || explicitSeason === 'ete') season = explicitSeason;
    else {
      const ln = note.toLowerCase();
      if (ln.includes('hiver')) season = 'hiver';
      else if (ln.includes('été') || ln.includes('ete')) season = 'ete';
    }

    if (editId) {
      const idx = state.wardrobe.findIndex((i) => i.id === editId);
      if (idx >= 0) {
        const updated = { ...state.wardrobe[idx], category, type, colorId, name, note, contexts: finalContexts };
        if (season) updated.season = season;
        else delete updated.season;
        state.wardrobe[idx] = updated;
      }
      if (editId && editId === ui.selectedTopId && category !== 'top') ui.selectedTopId = null;
      if (editId && editId === ui.selectedBottomId && category !== 'bottom') ui.selectedBottomId = null;
      closeModal();
      persistAndRender();
      showToast(`« ${formatPieceDisplay(state.wardrobe[idx])} » mis à jour`);
    } else {
      const prefixMap = { top: 't', bottom: 'b', outerwear: 'o', shoes: 's' };
      const newItem = { id: S.generateId(prefixMap[category] || 'i'), category, type, colorId, name, note, contexts: finalContexts };
      if (season) newItem.season = season;
      state.wardrobe.unshift(newItem);

      if (ui.view === 'composer') {
        if (ui.composerContext !== 'all' && !finalContexts.includes(ui.composerContext)) {
          ui.composerContext = finalContexts[0];
        }
        if (category === 'top') {
          ui.selectedTopId = newItem.id;
          ui.composerAnchor = 'top';
        } else if (category === 'bottom') {
          ui.selectedBottomId = newItem.id;
          ui.composerAnchor = 'bottom';
        } else if (category === 'shoes') {
          ui.selectedShoesId = newItem.id;
        } else if (category === 'outerwear') {
          ui.selectedOuterwearId = newItem.id;
        }
      }
      closeModal();
      persistAndRender();
      showToast(`« ${formatPieceDisplay(newItem)} » ajouté`);
    }
  }

  function deleteItem(id) {
    const idx = state.wardrobe.findIndex((i) => i.id === id);
    if (idx < 0) return;
    setSheetOpen('pieceDetailSheet', false);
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

  // ---------- Composer Interactions ----------

  function pickRandomOutfit() {
    const ctxId = ui.composerContext;
    const pairs = getAllValidPairs(ctxId);
    if (pairs.length === 0) {
      showToast('Ajoute un haut et un bas compatibles pour ce contexte');
      return;
    }
    let candidates = pairs;
    if (pairs.length > 1 && ui.selectedTopId && ui.selectedBottomId) {
      const filtered = pairs.filter((p) => !(p.top.id === ui.selectedTopId && p.bottom.id === ui.selectedBottomId));
      if (filtered.length > 0) candidates = filtered;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    ui.view = 'composer';
    ui.selectedTopId = chosen.top.id;
    ui.selectedBottomId = chosen.bottom.id;

    const recShoes = getRecommendedShoes(chosen.top, chosen.bottom, ctxId);
    const ideal = recShoes.filter((e) => e.tier === 'ideal');
    const pool = ideal.length > 0 ? ideal : recShoes;
    ui.selectedShoesId = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)].shoe.id : null;

    const { items: recOuter, defaultNone } = getRecommendedOuterwear(chosen.top, chosen.bottom, ctxId);
    ui.selectedOuterwearId = (recOuter.length === 0 || defaultNone)
      ? (defaultNone ? 'none' : null)
      : recOuter[Math.floor(Math.random() * recOuter.length)].id;

    renderNavigation();
    renderComposer({ animateStage: true });
    showToast(`${formatPieceDisplay(chosen.top)} + ${formatPieceDisplay(chosen.bottom)}`);
  }

  function composeWithItem(itemId) {
    const item = getItemById(itemId);
    if (!item) return;
    setSheetOpen('pieceDetailSheet', false);
    ui.view = 'composer';
    if (item.contexts && item.contexts.length > 0 && !item.contexts.includes(ui.composerContext)) {
      ui.composerContext = item.contexts[0];
    }
    if (item.category === 'top') {
      ui.composerAnchor = 'top';
      ui.selectedTopId = item.id;
      ui.selectedBottomId = null;
      ui.selectedShoesId = null;
      ui.selectedOuterwearId = null;
    } else if (item.category === 'bottom') {
      ui.composerAnchor = 'bottom';
      ui.selectedBottomId = item.id;
      ui.selectedTopId = null;
      ui.selectedShoesId = null;
      ui.selectedOuterwearId = null;
    } else if (item.category === 'shoes') {
      ui.selectedShoesId = item.id;
      ui.selectedOuterwearId = null;
      const pairs = getAllValidPairs(ui.composerContext);
      if (pairs.length > 0) {
        const scored = pairs.map((pair) => ({ pair, score: P.evaluateShoeForOutfit(item, pair.top, pair.bottom, ui.composerContext).score }));
        scored.sort((a, b) => b.score - a.score);
        const chosen = scored[0].pair;
        ui.composerAnchor = 'top';
        ui.selectedTopId = chosen.top.id;
        ui.selectedBottomId = chosen.bottom.id;
      }
    } else if (item.category === 'outerwear') {
      ui.selectedOuterwearId = item.id;
      ui.selectedTopId = null;
      ui.selectedBottomId = null;
    }
    renderNavigation();
    renderComposer({ animateStage: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Event Binding ----------

  function bindEvents() {
    $('menuBtn').addEventListener('click', () => setSheetOpen('settingsSheet', $('settingsSheet').hidden));
    $('settingsScrim').addEventListener('click', () => setSheetOpen('settingsSheet', false));
    $('settingsCloseBtn').addEventListener('click', () => setSheetOpen('settingsSheet', false));

    $('pieceDetailScrim').addEventListener('click', () => setSheetOpen('pieceDetailSheet', false));
    $('pieceDetailCloseBtn').addEventListener('click', () => setSheetOpen('pieceDetailSheet', false));

    $('outfitPickerScrim').addEventListener('click', () => setSheetOpen('outfitPickerSheet', false));
    $('outfitPickerCloseBtn').addEventListener('click', () => setSheetOpen('outfitPickerSheet', false));

    $('openParfumGuideBtn').addEventListener('click', openParfumGuide);
    $('parfumGuideScrim').addEventListener('click', () => setSheetOpen('parfumGuideSheet', false));
    $('parfumGuideCloseBtn').addEventListener('click', () => setSheetOpen('parfumGuideSheet', false));

    $('confirmScrim').addEventListener('click', () => resolveConfirm(false));
    $('confirmCancelBtn').addEventListener('click', () => resolveConfirm(false));
    $('confirmOkBtn').addEventListener('click', () => resolveConfirm(true));

    document.querySelectorAll('[data-tab]').forEach((btn) => btn.addEventListener('click', () => goToTab(btn.dataset.tab)));
    document.querySelectorAll('[data-look]').forEach((btn) => btn.addEventListener('click', () => setTheme(btn.dataset.look)));

    $('menuExportBtn').addEventListener('click', () => {
      setSheetOpen('settingsSheet', false);
      S.exportJSON(state);
      showToast('Sauvegarde JSON téléchargée');
    });
    $('menuImportBtn').addEventListener('click', () => {
      setSheetOpen('settingsSheet', false);
      const inp = $('import-file-input');
      inp.value = '';
      inp.click();
    });
    $('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = S.parseImportedJSON(String(reader.result));
          ui.selectedTopId = null;
          ui.selectedBottomId = null;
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
      setSheetOpen('settingsSheet', false);
      const ok = await askConfirm({
        title: 'Réinitialiser le dressing ?',
        message: `Revenir à ta garde-robe de base (${P.DEFAULT_WARDROBE.length} pièces) et effacer tes modifications locales ?`,
        confirmLabel: 'Réinitialiser',
        danger: true,
      });
      if (!ok) return;
      state = S.createDefaultState();
      ui.composerContext = 'date';
      ui.composerAnchor = 'top';
      ui.selectedTopId = null;
      ui.selectedBottomId = null;
      ui.selectedShoesId = null;
      ui.selectedOuterwearId = null;
      ui.dressingContextFilter = 'all';
      ui.dressingCategoryFilter = 'all';
      ui.dressingTypeFilter = 'all';
      ui.dressingViewMode = 'all';
      persistAndRender();
      showToast('Garde-robe de base restaurée');
    });

    $('fabAddBtn').addEventListener('click', () => {
      if (ui.view === 'parfums') {
        openPerfumeModal();
        return;
      }
      let category = 'top';
      let contextId;
      let type;
      if (ui.view === 'composer') {
        category = ui.composerAnchor;
        contextId = ui.composerContext !== 'all' ? ui.composerContext : undefined;
      } else if (ui.view === 'dressing') {
        if (ui.dressingCategoryFilter !== 'all') category = ui.dressingCategoryFilter;
        if (ui.dressingContextFilter !== 'all') contextId = ui.dressingContextFilter;
        if (ui.dressingTypeFilter !== 'all' && P.getTypeCategory(ui.dressingTypeFilter) === category) {
          type = ui.dressingTypeFilter;
        }
      }
      openModal({ category, contextId, type });
    });

    $('dressing-search').addEventListener('input', (e) => {
      ui.dressingSearchQuery = e.target.value;
      renderDressing();
    });
    $('dressing-search-clear').addEventListener('click', () => {
      ui.dressingSearchQuery = '';
      $('dressing-search').value = '';
      renderDressing();
      $('dressing-search').focus();
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const d = btn.dataset;

      if (btn.id === 'btn-random-outfit') { pickRandomOutfit(); return; }
      if (btn.id === 'dressing-clear-search') {
        ui.dressingSearchQuery = '';
        $('dressing-search').value = '';
        renderDressing();
        return;
      }
      if (d.composerContext) {
        if (ui.composerContext === d.composerContext) return;
        ui.composerContext = d.composerContext;
        ui.selectedTopId = null;
        ui.selectedBottomId = null;
        ui.selectedShoesId = null;
        ui.selectedOuterwearId = null;
        renderComposer();
        return;
      }
      if (d.openPicker) { openOutfitPicker(d.openPicker); return; }
      if (d.pickerType) {
        if (ui.pickerTypeFilter === d.pickerType) return;
        ui.pickerTypeFilter = d.pickerType;
        renderOutfitPicker();
        $('outfitPickerBody').scrollTop = 0;
        return;
      }
      if (d.pickCategory && d.pickId) {
        selectComposerPiece(d.pickCategory, d.pickId);
        return;
      }
      if (d.quickPick && d.quickId) {
        selectComposerPiece(d.quickPick, d.quickId, { keepAnchor: true });
        return;
      }
      if (d.dressingContext) {
        if (ui.dressingContextFilter === d.dressingContext) return;
        ui.dressingContextFilter = d.dressingContext;
        if (ui.dressingTypeFilter !== 'all') {
          const nextItems = getItems(null, d.dressingContext);
          const nextTypes = P.getTypesForContext(d.dressingContext, ui.dressingCategoryFilter, nextItems);
          const hasMatchingItem = nextItems.some((i) => i.type === ui.dressingTypeFilter);
          if (!nextTypes.some((t) => t.id === ui.dressingTypeFilter) && !hasMatchingItem) {
            ui.dressingTypeFilter = 'all';
          }
        }
        if (d.dressingContext === 'maison' || d.dressingContext === 'sport') {
          ui.dressingViewMode = 'all';
        }
        renderDressing();
        return;
      }
      if (d.dressingCat) {
        ui.dressingCategoryFilter = d.dressingCat;
        ui.dressingTypeFilter = 'all';
        if (d.dressingCat === 'outerwear' || d.dressingCat === 'shoes') {
          ui.dressingViewMode = 'all';
        }
        renderDressing();
        return;
      }
      if (d.dressingType) {
        if (d.dressingType === 'all' || ui.dressingTypeFilter === d.dressingType) {
          ui.dressingTypeFilter = 'all';
        } else {
          ui.dressingTypeFilter = d.dressingType;
          const nextCat = d.dressingTypeCat || P.getTypeCategory(d.dressingType);
          if (nextCat) ui.dressingCategoryFilter = nextCat;
          if (nextCat === 'outerwear' || nextCat === 'shoes' || !P.isPaletteTracked(ui.dressingContextFilter, nextCat, d.dressingType)) {
            ui.dressingViewMode = 'all';
          }
        }
        renderDressing();
        return;
      }
      if (d.dressingMode) {
        ui.dressingViewMode = d.dressingMode;
        renderDressing();
        return;
      }
      if (d.openDetail) { openPieceDetail(d.openDetail); return; }
      if (d.composeWith) { composeWithItem(d.composeWith); return; }
      if (d.editItem) { openModal({ editId: d.editItem }); return; }
      if (d.confirmDelete) { confirmDeleteItem(d.confirmDelete); return; }
      if (d.deleteItem) { deleteItem(d.deleteItem); return; }
      if (d.openAdd) {
        openModal({
          category: d.openAdd,
          type: d.prefillType || undefined,
          colorId: d.prefillColor || undefined,
          contextId: d.prefillContext || undefined,
          name: d.prefillName || undefined,
        });
        return;
      }
      if (d.parfumSeason) {
        ui.parfumSeason = d.parfumSeason;
        renderParfums();
        return;
      }
      if (d.toggleParfum) { togglePerfumeOwned(d.toggleParfum); return; }
      if (d.openParfumAdd) { openPerfumeModal(); return; }
      if (d.editParfum) { openPerfumeModal(d.editParfum); return; }
      if (d.deleteParfum) { deleteCustomPerfume(d.deleteParfum); return; }
    });

    // Modale pièce
    $('modal-close-btn').addEventListener('click', closeModal);
    $('modal-cancel-btn').addEventListener('click', closeModal);
    $('modal-scrim').addEventListener('click', closeModal);
    document.querySelectorAll('[data-form-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.dataset.formCat;
        if (ui.modal.category === nextCat) return;
        ui.modal.category = nextCat;
        ui.modal.type = (P.GARMENT_TYPES[nextCat] || [{ id: 'tshirt' }])[0].id;
        const primary = P.getPrimaryColors(nextCat);
        const secondary = P.getSecondaryColors(nextCat);
        if (!primary.includes(ui.modal.colorId) && !secondary.includes(ui.modal.colorId)) ui.modal.colorId = primary[0];
        ui.modal.showSecondaryColors = secondary.includes(ui.modal.colorId);
        renderModalBody();
      });
    });
    document.querySelectorAll('[data-form-season]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.modal.season = btn.dataset.formSeason || 'all';
        renderModalBody();
      });
    });
    $('form-context-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-form-context]');
      if (!btn) return;
      const cid = btn.dataset.formContext;
      const idx = ui.modal.contexts.indexOf(cid);
      if (idx >= 0) { if (ui.modal.contexts.length > 1) ui.modal.contexts.splice(idx, 1); }
      else ui.modal.contexts.push(cid);
      renderModalBody();
    });
    $('form-type-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-form-type]');
      if (!btn) return;
      ui.modal.type = btn.dataset.formType;
      renderModalBody();
    });
    const pickColor = (e) => {
      const btn = e.target.closest('[data-form-color]');
      if (!btn) return;
      ui.modal.colorId = btn.dataset.formColor;
      renderModalBody();
    };
    $('form-primary-colors').addEventListener('click', pickColor);
    $('form-secondary-colors').addEventListener('click', pickColor);
    $('toggle-secondary-colors').addEventListener('click', () => {
      ui.modal.showSecondaryColors = !ui.modal.showSecondaryColors;
      renderModalBody();
    });
    $('form-name').addEventListener('input', renderModalPreview);
    $('form-note').addEventListener('input', renderModalPreview);
    $('garment-form').addEventListener('submit', handleFormSubmit);

    // Modale parfum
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
        const want = btn.dataset.parfumFormOwned === 'true';
        if (want && !canMarkPerfumeOwnedInModal()) {
          showToast(`Maximum ${MAX_OWNED_PERFUMES} parfums acquis`);
          return;
        }
        ui.parfumModal.owned = want;
        renderPerfumeModalState();
      });
    });
    $('parfum-form').addEventListener('submit', handlePerfumeFormSubmit);

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('confirmSheet').hidden) resolveConfirm(false);
      else if (!$('parfum-modal').hidden) closePerfumeModal();
      else if (!$('garment-modal').hidden) closeModal();
      else if (!$('outfitPickerSheet').hidden) setSheetOpen('outfitPickerSheet', false);
      else if (!$('pieceDetailSheet').hidden) setSheetOpen('pieceDetailSheet', false);
      else if (!$('parfumGuideSheet').hidden) setSheetOpen('parfumGuideSheet', false);
      else if (!$('settingsSheet').hidden) setSheetOpen('settingsSheet', false);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (getAllValidPairs(ui.composerContext).length === 0) {
      const ready = P.CONTEXTS.find((c) => getAllValidPairs(c.id).length > 0);
      if (ready) ui.composerContext = ready.id;
    }
    initTheme();
    bindEvents();
    render();
  });
})();
