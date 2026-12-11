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

  function createDefaultState() {
    return {
      wardrobe: global.ClothesPalette.DEFAULT_WARDROBE.map(cloneItem),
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
      return {
        wardrobe: parsed.wardrobe.map(normalizeItem).filter(Boolean),
      };
    } catch (err) {
      console.warn('Impossible de lire localStorage, chargement par défaut.', err);
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 2,
          wardrobe: state.wardrobe,
        })
      );
    } catch (err) {
      console.warn('Impossible de sauvegarder dans localStorage.', err);
    }
  }

  function exportJSON(state) {
    const payload = {
      app: 'Atelier Tenues',
      version: 2,
      exportedAt: new Date().toISOString(),
      wardrobe: state.wardrobe,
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
    return {
      wardrobe: data.wardrobe.map(normalizeItem).filter(Boolean),
    };
  }

  global.ClothesStorage = {
    generateId,
    createDefaultState,
    loadState,
    saveState,
    exportJSON,
    parseImportedJSON,
  };
})(window);
