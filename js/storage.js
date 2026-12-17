(function (global) {
  'use strict';

  const STORAGE_KEY = 'atelier_tenues_v6';
  const VALID_CATEGORIES = new Set(['top', 'bottom', 'outerwear', 'shoes']);

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function cloneItem(item) {
    const copy = {
      id: item.id,
      category: item.category,
      type: item.type,
      colorId: item.colorId,
      name: item.name,
      note: item.note || '',
      contexts: Array.isArray(item.contexts) && item.contexts.length > 0 ? [...item.contexts] : ['date'],
    };
    if (item.season === 'hiver' || item.season === 'ete') {
      copy.season = item.season;
    }
    return copy;
  }

  function sanitizeUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) {}
    return '';
  }

  function normalizeCustomPerfume(item) {
    if (!item || typeof item !== 'object') return null;
    const name = String(item.name || '').trim().slice(0, 60);
    if (!name) return null;
    const brand = String(item.brand || '').trim().slice(0, 40);
    const occasion = item.occasion === 'date' ? 'date' : 'daily';
    const summerBadge = String(item.summerBadge || '2').trim().slice(0, 12) || '2';
    const winterBadge = String(item.winterBadge || '3').trim().slice(0, 12) || '3';
    const summerText = String(item.summerText || '').trim() || `${summerBadge} pschitts sur le haut.`;
    const winterText = String(item.winterText || '').trim() || `${winterBadge} pschitts sur les habits.`;
    const caution = String(item.caution || '').trim().slice(0, 90);
    const url = sanitizeUrl(item.url);

    return {
      id: String(item.id || generateId('parfum')),
      name,
      shortName: name,
      brand,
      occasion,
      summerBadge,
      summerText,
      winterBadge,
      winterText,
      caution,
      url,
      isCustom: true,
    };
  }

  function normalizeCustomPerfumes(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of list) {
      const norm = normalizeCustomPerfume(entry);
      if (!norm || seen.has(norm.id)) continue;
      seen.add(norm.id);
      out.push(norm);
    }
    return out;
  }

  function normalizeOwnedPerfumes(list, customPerfumes) {
    const maxOwned = (global.ClothesPalette && global.ClothesPalette.MAX_OWNED_PERFUMES) || 2;
    const validIds = new Set(
      (global.ClothesPalette.getPerfumeSlots ? global.ClothesPalette.getPerfumeSlots() : []).map((s) => s.id)
    );
    if (Array.isArray(customPerfumes)) {
      for (const p of customPerfumes) {
        if (p && p.id) validIds.add(String(p.id));
      }
    }
    if (!Array.isArray(list)) {
      return (global.ClothesPalette.getDefaultOwnedPerfumes
        ? global.ClothesPalette.getDefaultOwnedPerfumes()
        : []
      ).slice(0, maxOwned);
    }
    return [...new Set(list.map((id) => String(id)).filter((id) => validIds.has(id)))].slice(0, maxOwned);
  }

  function createDefaultState() {
    return {
      wardrobe: global.ClothesPalette.DEFAULT_WARDROBE.map(cloneItem),
      customPerfumes: [],
      ownedPerfumes: global.ClothesPalette.getDefaultOwnedPerfumes
        ? global.ClothesPalette.getDefaultOwnedPerfumes()
        : [],
    };
  }

  function normalizeItem(item) {
    if (!item || !VALID_CATEGORIES.has(item.category)) return null;
    const validColors = global.ClothesPalette.COLORS;
    const colorId = global.ClothesPalette.normalizeColorId(item.colorId);
    if (!validColors[colorId]) return null;

    const validContextIds = new Set(global.ClothesPalette.CONTEXTS.map((c) => c.id));
    let contexts = Array.isArray(item.contexts)
      ? item.contexts
          .map((cid) => (cid === 'exterieur' ? 'quotidien' : cid))
          .filter((cid) => validContextIds.has(cid))
      : [];
    if (contexts.length === 0) {
      contexts = ['date', 'boulot'];
    }
    contexts = [...new Set(contexts)];

    const defaultTypes = {
      top: 'tshirt',
      bottom: 'pantalon',
      outerwear: 'veste',
      shoes: 'sneakers',
    };
    const type = String(item.type || defaultTypes[item.category]);
    const prefixMap = { top: 't', bottom: 'b', outerwear: 'o', shoes: 's' };

    const normalized = {
      id: String(item.id || generateId(prefixMap[item.category] || 'i')),
      category: item.category,
      type,
      colorId,
      name: String(item.name || global.ClothesPalette.getTypeLabel(item.category, type)).trim(),
      note: String(item.note || '').trim(),
      contexts,
    };
    if (item.season === 'hiver' || item.season === 'ete') {
      normalized.season = item.season;
    }
    return normalized;
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultState();
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.wardrobe)) {
        const fresh = createDefaultState();
        saveState(fresh);
        return fresh;
      }
      const customPerfumes = normalizeCustomPerfumes(parsed.customPerfumes);
      return {
        wardrobe: parsed.wardrobe.map(normalizeItem).filter(Boolean),
        customPerfumes,
        ownedPerfumes: normalizeOwnedPerfumes(parsed.ownedPerfumes, customPerfumes),
      };
    } catch (err) {
      console.warn('Impossible de lire localStorage, chargement par défaut.', err);
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      const customPerfumes = normalizeCustomPerfumes(state.customPerfumes);
      global.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 4,
          wardrobe: state.wardrobe,
          customPerfumes,
          ownedPerfumes: normalizeOwnedPerfumes(state.ownedPerfumes, customPerfumes),
        })
      );
    } catch (err) {
      console.warn('Impossible de sauvegarder dans localStorage.', err);
    }
  }

  function exportJSON(state) {
    const customPerfumes = normalizeCustomPerfumes(state.customPerfumes);
    const payload = {
      app: 'Atelier Tenues',
      version: 4,
      exportedAt: new Date().toISOString(),
      wardrobe: state.wardrobe,
      customPerfumes,
      ownedPerfumes: normalizeOwnedPerfumes(state.ownedPerfumes, customPerfumes),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ma-garde-robe-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function parseImportedJSON(text) {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.wardrobe)) {
      throw new Error('Format de fichier invalide : liste de vêtements introuvable.');
    }
    const customPerfumes = normalizeCustomPerfumes(data.customPerfumes);
    return {
      wardrobe: data.wardrobe.map(normalizeItem).filter(Boolean),
      customPerfumes,
      ownedPerfumes: normalizeOwnedPerfumes(data.ownedPerfumes, customPerfumes),
    };
  }

  global.ClothesStorage = {
    generateId,
    sanitizeUrl,
    normalizeCustomPerfume,
    createDefaultState,
    loadState,
    saveState,
    exportJSON,
    parseImportedJSON,
  };
})(window);
