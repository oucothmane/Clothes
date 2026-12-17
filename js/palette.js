(function (global) {
  'use strict';

  /**
   * Palette personnelle, contextes d'habillement, garde-robe de base complète
   * et règles d'associations Haut <-> Bas, Vestes & Chaussures.
   */

  const COLOR_ALIASES = {
    tabac: 'camel',
    cognac: 'camel',
    'vert-olive': 'kaki',
    'vert-kaki': 'kaki',
    'vert-foret': 'kaki',
    'kaki-fonce': 'kaki',
    'gris-clair': 'gris-anthracite',
    'gris-chine': 'gris-anthracite',
    ecru: 'blanc-casse',
  };

  function normalizeColorId(colorId) {
    return COLOR_ALIASES[colorId] || colorId;
  }

  // Contextes principaux d'habillement
  const CONTEXTS = [
    {
      id: 'date',
      label: 'Date / Casual',
      shortLabel: 'Date',
      subtitle: 'Chic, soigné et détendu',
      hasShoes: true,
      hasOuterwear: true,
    },
    {
      id: 'boulot',
      label: 'Boulot',
      shortLabel: 'Boulot',
      subtitle: 'Sobre, pro et confortable',
      hasShoes: true,
      hasOuterwear: true,
    },
    {
      id: 'quotidien',
      label: 'Quotidien',
      shortLabel: 'Quotidien',
      subtitle: 'Détente hiver & été',
      hasShoes: true,
      hasOuterwear: true,
    },
    {
      id: 'maison',
      label: 'Maison',
      shortLabel: 'Maison',
      subtitle: 'Confort intérieur',
      hasShoes: false,
      hasOuterwear: false,
    },
    {
      id: 'sport',
      label: 'Sport',
      shortLabel: 'Sport',
      subtitle: 'Salle & entraînement',
      hasShoes: true,
      hasOuterwear: false,
    },
  ];

  const CONTEXT_MAP = CONTEXTS.reduce((acc, ctx) => {
    acc[ctx.id] = ctx;
    return acc;
  }, {});

  const CATEGORIES = [
    { id: 'top', label: 'Haut', plural: 'Hauts' },
    { id: 'bottom', label: 'Bas', plural: 'Bas' },
    { id: 'outerwear', label: 'Veste', plural: 'Vestes & Doudounes' },
    { id: 'shoes', label: 'Chaussures', plural: 'Chaussures' },
  ];

  const COLORS = {
    'blanc-casse': {
      id: 'blanc-casse',
      name: 'Blanc Cassé / Écru',
      topLabel: 'Blanc Cassé / Écru',
      bottomLabel: 'Blanc Cassé / Écru',
      shortLabel: 'Blanc Cassé',
      hex: '#F2EDE2',
      stroke: '#CFC6B4',
      isLight: true,
      needsBorder: true,
    },
    'beige-sable': {
      id: 'beige-sable',
      name: 'Beige Sable',
      topLabel: 'Beige Sable',
      bottomLabel: 'Beige Sable',
      shortLabel: 'Beige Sable',
      hex: '#D6C2A3',
      stroke: '#B69E7B',
      isLight: true,
      needsBorder: false,
    },
    'camel': {
      id: 'camel',
      name: 'Camel',
      topLabel: 'Camel',
      bottomLabel: 'Camel',
      shortLabel: 'Camel',
      hex: '#A66E3E',
      stroke: '#7D5029',
      isLight: false,
      needsBorder: false,
    },
    'marron-chocolat': {
      id: 'marron-chocolat',
      name: 'Marron Chocolat',
      topLabel: 'Marron Chocolat',
      bottomLabel: 'Marron Chocolat',
      shortLabel: 'Chocolat',
      hex: '#4B3123',
      stroke: '#704D3A',
      isLight: false,
      needsBorder: false,
    },
    'kaki': {
      id: 'kaki',
      name: 'Vert Kaki',
      topLabel: 'Vert Kaki',
      bottomLabel: 'Kaki Foncé',
      shortLabel: 'Vert Kaki',
      hex: '#3E5238',
      stroke: '#5C7554',
      isLight: false,
      needsBorder: false,
    },
    'bordeaux': {
      id: 'bordeaux',
      name: 'Bordeaux',
      topLabel: 'Bordeaux',
      bottomLabel: 'Bordeaux',
      shortLabel: 'Bordeaux',
      hex: '#6A202D',
      stroke: '#913847',
      isLight: false,
      needsBorder: false,
    },
    'bleu-marine': {
      id: 'bleu-marine',
      name: 'Bleu Marine',
      topLabel: 'Bleu Marine foncé',
      bottomLabel: 'Marine foncé',
      shortLabel: 'Marine foncé',
      hex: '#1E2D47',
      stroke: '#3A4F73',
      isLight: false,
      needsBorder: false,
    },
    'gris-anthracite': {
      id: 'gris-anthracite',
      name: 'Gris Anthracite',
      topLabel: 'Gris Anthracite',
      bottomLabel: 'Gris Anthracite',
      shortLabel: 'Anthracite',
      hex: '#3B3F46',
      stroke: '#5C626C',
      isLight: false,
      needsBorder: false,
    },
    'noir': {
      id: 'noir',
      name: 'Noir',
      topLabel: 'Noir',
      bottomLabel: 'Noir',
      shortLabel: 'Noir',
      hex: '#18181A',
      stroke: '#44444A',
      isLight: false,
      needsBorder: false,
    },
  };

  // 7 couleurs officielles par défaut pour les Hauts et 7 pour les Bas (peau mate méditerranéenne)
  const PRIMARY_TOP_COLORS = [
    'blanc-casse',
    'camel',
    'marron-chocolat',
    'kaki',
    'bordeaux',
    'bleu-marine',
    'noir',
  ];

  // Ancienne couleur encore possédée en fin de vie (hors palette par défaut & hors achats)
  const SECONDARY_TOP_COLORS = [
    'gris-anthracite',
  ];

  const PRIMARY_BOTTOM_COLORS = [
    'beige-sable',
    'blanc-casse',
    'gris-anthracite',
    'bleu-marine',
    'kaki',
    'marron-chocolat',
    'noir',
  ];

  const SECONDARY_BOTTOM_COLORS = [];

  const PRIMARY_OUTERWEAR_COLORS = [
    'bleu-marine',
    'marron-chocolat',
    'noir',
    'kaki',
  ];

  const SECONDARY_OUTERWEAR_COLORS = [
    'camel',
    'gris-anthracite',
    'beige-sable',
    'blanc-casse',
    'bordeaux',
  ];

  const PRIMARY_SHOES_COLORS = [
    'noir',
    'beige-sable',
    'blanc-casse',
    'bleu-marine',
    'gris-anthracite',
  ];

  const SECONDARY_SHOES_COLORS = [
    'camel',
    'marron-chocolat',
    'kaki',
    'bordeaux',
  ];

  // Règles exactes Haut -> Bas (7 couleurs haut / 7 couleurs bas par défaut, sans fautes de goût)
  // L'ancienne couleur haut (gris anthracite) reste compatible si déjà possédée.
  const TOP_TO_BOTTOM_RULES = {
    // Les Neutres Clairs
    'blanc-casse': [
      { colorId: 'bleu-marine' },
      { colorId: 'gris-anthracite' },
      { colorId: 'noir' },
      { colorId: 'kaki' },
      { colorId: 'marron-chocolat' },
      { colorId: 'beige-sable', note: 'Camaïeu clair / été (avec chaussures foncées ou marron)' },
    ],

    // Les Tons Terreux & Chauds
    'camel': [
      { colorId: 'bleu-marine' },
      { colorId: 'noir', note: 'Contraste chaud et moderne (top sur peau mate)' },
      { colorId: 'blanc-casse' },
      { colorId: 'gris-anthracite' },
      { colorId: 'kaki' },
      { colorId: 'marron-chocolat', note: 'Camaïeu terreux chaud (avec chaussures écru ou beige)' },
    ],
    'marron-chocolat': [
      { colorId: 'blanc-casse' },
      { colorId: 'beige-sable' },
      { colorId: 'gris-anthracite' },
      { colorId: 'bleu-marine' },
    ],

    // Les Couleurs Profondes
    'kaki': [
      { colorId: 'blanc-casse' },
      { colorId: 'beige-sable' },
      { colorId: 'noir' },
      { colorId: 'gris-anthracite' },
      { colorId: 'bleu-marine' },
    ],
    'bordeaux': [
      { colorId: 'gris-anthracite' },
      { colorId: 'noir' },
      { colorId: 'bleu-marine' },
      { colorId: 'beige-sable' },
      { colorId: 'blanc-casse' },
    ],

    // Les Neutres Foncés
    'bleu-marine': [
      { colorId: 'beige-sable' },
      { colorId: 'blanc-casse' },
      { colorId: 'kaki' },
      { colorId: 'marron-chocolat', note: 'Chic italien, avec chaussures claires, beige ou marron' },
      { colorId: 'gris-anthracite', note: 'Avec chaussures claires ou marron' },
    ],
    'noir': [
      { colorId: 'beige-sable', note: 'Réchauffe le noir (top sur peau mate)' },
      { colorId: 'blanc-casse' },
      { colorId: 'gris-anthracite' },
      { colorId: 'kaki' },
    ],

    // Ancienne couleur haut (conservée uniquement pour les pièces déjà possédées jusqu'à usure)
    'gris-anthracite': [
      { colorId: 'blanc-casse' },
      { colorId: 'beige-sable' },
      { colorId: 'noir' },
      { colorId: 'bleu-marine' },
      { colorId: 'kaki' },
      { colorId: 'marron-chocolat' },
    ],
  };

  const GARMENT_TYPES = {
    top: [
      { id: 'chemise', label: 'Chemise', plural: 'Chemises' },
      { id: 'pull', label: 'Pull', plural: 'Pulls' },
      { id: 'tshirt', label: 'T-shirt', plural: 'T-shirts' },
      { id: 'hoodie', label: 'Hoodie', plural: 'Hoodies' },
      { id: 'polo', label: 'Polo', plural: 'Polos' },
    ],
    bottom: [
      { id: 'pantalon', label: 'Pantalon', plural: 'Pantalons' },
      { id: 'jogging', label: 'Jogging', plural: 'Joggings' },
      { id: 'short', label: 'Short', plural: 'Shorts' },
      { id: 'pyjama', label: 'Pyjama', plural: 'Pyjamas' },
    ],
    outerwear: [
      { id: 'veste', label: 'Veste', plural: 'Vestes' },
      { id: 'doudoune', label: 'Doudoune', plural: 'Doudounes' },
    ],
    shoes: [
      { id: 'sneakers', label: 'Sneakers', plural: 'Sneakers' },
    ],
  };

  // Objectifs de pièces à ajouter librement pour Date / Casual et Boulot
  const CONTEXT_TARGETS = {
    date: [
      { category: 'top', type: 'polo', label: 'Polos', defaultName: 'Polo', target: 4 },
      { category: 'top', type: 'pull', label: 'Pulls mérinos', defaultName: 'Pull mérinos', target: 4 },
      { category: 'top', type: 'chemise', label: 'Chemises lin', defaultName: 'Chemise lin', target: 4 },
      { category: 'bottom', type: 'pantalon', label: 'Pantalons barrel', defaultName: 'Pantalon barrel', target: 4 },
    ],
    boulot: [
      { category: 'top', type: 'tshirt', label: 'T-shirts sobres', defaultName: 'T-shirt sobre', target: 3 },
      { category: 'top', type: 'pull', label: 'Pulls pro', defaultName: 'Pull pro', target: 3 },
      { category: 'top', type: 'chemise', label: 'Chemises pro', defaultName: 'Chemise pro', target: 3 },
      { category: 'bottom', type: 'pantalon', label: 'Pantalons pro', defaultName: 'Pantalon pro', target: 3 },
    ],
  };

  // Repères chaussures par contexte (utilisés par Shopping en amont)
  const SHOES_GUIDE = [
    {
      contextId: 'date',
      items: [
        { colorId: 'noir', name: 'Sneakers · Noir' },
        { colorId: 'beige-sable', name: 'Sneakers · Beige' },
        { colorId: 'blanc-casse', name: 'Sneakers · Blanc cassé / Écru' },
      ],
    },
    {
      contextId: 'boulot',
      items: [
        { colorId: 'noir', name: 'Sneakers · Tout noir' },
        { colorId: 'bleu-marine', name: 'Sneakers · Bleu marine / Gris anthracite' },
      ],
    },
  ];

  // =========================================================================
  // Garde-robe de base (32 pièces : Quotidien, Maison, Sport, Vestes, Chaussures)
  // Date / Casual (16 pièces) et Boulot (12 pièces) laissés libres à ajouter.
  // =========================================================================
  const DEFAULT_WARDROBE = [
    // --- QUOTIDIEN (12 vêtements) ---
    // 3 × Hoodies à capuche (hiver) -> Gris anthracite, Marine foncé, Vert kaki foncé
    { id: 'quot-hoodie-gris', category: 'top', type: 'hoodie', colorId: 'gris-anthracite', name: 'Sweat à capuche', note: 'Hiver', season: 'hiver', contexts: ['quotidien'] },
    { id: 'quot-hoodie-marine', category: 'top', type: 'hoodie', colorId: 'bleu-marine', name: 'Sweat à capuche', note: 'Hiver · Marine foncé', season: 'hiver', contexts: ['quotidien'] },
    { id: 'quot-hoodie-kaki', category: 'top', type: 'hoodie', colorId: 'kaki', name: 'Sweat à capuche', note: 'Hiver · Vert kaki foncé', season: 'hiver', contexts: ['quotidien'] },

    // 3 × T-shirts oversize (été) -> Écru, Marine foncé, Marron chocolat
    { id: 'quot-ts-ecru', category: 'top', type: 'tshirt', colorId: 'blanc-casse', name: 'T-shirt oversize', note: 'Été', season: 'ete', contexts: ['quotidien'] },
    { id: 'quot-ts-marine', category: 'top', type: 'tshirt', colorId: 'bleu-marine', name: 'T-shirt oversize', note: 'Été · Marine foncé', season: 'ete', contexts: ['quotidien'] },
    { id: 'quot-ts-chocolat', category: 'top', type: 'tshirt', colorId: 'marron-chocolat', name: 'T-shirt oversize', note: 'Été', season: 'ete', contexts: ['quotidien'] },

    // 3 × Joggings (hiver) -> Gris anthracite, Marine foncé, Beige sable
    { id: 'quot-jog-anthracite', category: 'bottom', type: 'jogging', colorId: 'gris-anthracite', name: 'Jogging', note: 'Hiver', season: 'hiver', contexts: ['quotidien'] },
    { id: 'quot-jog-marine', category: 'bottom', type: 'jogging', colorId: 'bleu-marine', name: 'Jogging', note: 'Hiver · Marine foncé', season: 'hiver', contexts: ['quotidien'] },
    { id: 'quot-jog-beige', category: 'bottom', type: 'jogging', colorId: 'beige-sable', name: 'Jogging', note: 'Hiver', season: 'hiver', contexts: ['quotidien'] },

    // 3 × Shorts (été) -> Beige sable, Marine foncé, Vert kaki foncé
    { id: 'quot-short-beige', category: 'bottom', type: 'short', colorId: 'beige-sable', name: 'Short', note: 'Été', season: 'ete', contexts: ['quotidien'] },
    { id: 'quot-short-marine', category: 'bottom', type: 'short', colorId: 'bleu-marine', name: 'Short', note: 'Été · Marine foncé', season: 'ete', contexts: ['quotidien'] },
    { id: 'quot-short-kaki', category: 'bottom', type: 'short', colorId: 'kaki', name: 'Short', note: 'Été · Vert kaki foncé', season: 'ete', contexts: ['quotidien'] },

    // --- MAISON (6 vêtements) ---
    // 2 × Pulls maison -> Gris anthracite, Marine foncé
    { id: 'maison-pull-gris', category: 'top', type: 'pull', colorId: 'gris-anthracite', name: 'Pull maison', note: '', contexts: ['maison'] },
    { id: 'maison-pull-marine', category: 'top', type: 'pull', colorId: 'bleu-marine', name: 'Pull maison', note: 'Marine foncé', contexts: ['maison'] },

    // 2 × T-shirts maison -> Gris anthracite, Marine foncé
    { id: 'maison-ts-gris', category: 'top', type: 'tshirt', colorId: 'gris-anthracite', name: 'T-shirt maison', note: '', contexts: ['maison'] },
    { id: 'maison-ts-marine', category: 'top', type: 'tshirt', colorId: 'bleu-marine', name: 'T-shirt maison', note: 'Marine foncé', contexts: ['maison'] },

    // 2 × Pantalons pyjama maison -> Gris anthracite, Marine foncé
    { id: 'maison-pyj-anthracite', category: 'bottom', type: 'pyjama', colorId: 'gris-anthracite', name: 'Pantalon pyjama', note: '', contexts: ['maison'] },
    { id: 'maison-pyj-marine', category: 'bottom', type: 'pyjama', colorId: 'bleu-marine', name: 'Pantalon pyjama', note: 'Marine foncé', contexts: ['maison'] },

    // --- SPORT (4 vêtements) ---
    // 2 × T-shirts -> Marine foncé, Gris anthracite
    { id: 'sport-ts-marine', category: 'top', type: 'tshirt', colorId: 'bleu-marine', name: 'T-shirt sport', note: 'Marine foncé', contexts: ['sport'] },
    { id: 'sport-ts-gris', category: 'top', type: 'tshirt', colorId: 'gris-anthracite', name: 'T-shirt sport', note: '', contexts: ['sport'] },
    // 2 × Joggings -> Marine foncé, Gris anthracite
    { id: 'sport-jog-marine', category: 'bottom', type: 'jogging', colorId: 'bleu-marine', name: 'Jogging sport', note: 'Marine foncé', contexts: ['sport'] },
    { id: 'sport-jog-anthracite', category: 'bottom', type: 'jogging', colorId: 'gris-anthracite', name: 'Jogging sport', note: '', contexts: ['sport'] },

    // --- VESTES & DOUDOUNES (4 pièces) ---
    { id: 'out-veste-chic', category: 'outerwear', type: 'veste', colorId: 'bleu-marine', name: 'Veste chic', note: 'Bleu marine · chic', contexts: ['date', 'boulot'] },
    { id: 'out-veste-casual', category: 'outerwear', type: 'veste', colorId: 'marron-chocolat', name: 'Veste casual', note: 'Marron chocolat · casual', contexts: ['date', 'quotidien'] },
    { id: 'out-doudoune-noir', category: 'outerwear', type: 'doudoune', colorId: 'noir', name: 'Doudoune', note: 'La passe-partout', contexts: ['date', 'boulot', 'quotidien'] },
    { id: 'out-doudoune-kaki', category: 'outerwear', type: 'doudoune', colorId: 'kaki', name: 'Doudoune', note: 'Vert kaki foncé · hiver', contexts: ['date', 'quotidien'] },

    // --- CHAUSSURES (6 paires · Sneakers) ---
    // Dates / Casual : 3 paires (Veja, New Balance, Puma, Clarks)
    { id: 'shoe-sneaker-noir', category: 'shoes', type: 'sneakers', colorId: 'noir', name: 'Sneakers', note: 'Veja, NB, Puma, Clarks · Noir', contexts: ['date', 'quotidien'] },
    { id: 'shoe-sneaker-beige', category: 'shoes', type: 'sneakers', colorId: 'beige-sable', name: 'Sneakers', note: 'Veja, NB, Puma, Clarks · Beige', contexts: ['date', 'quotidien'] },
    { id: 'shoe-sneaker-ecru', category: 'shoes', type: 'sneakers', colorId: 'blanc-casse', name: 'Sneakers', note: 'Veja, NB, Puma, Clarks · Blanc cassé / Écru', contexts: ['date', 'quotidien'] },
    // Boulot / Quotidien : 2 paires (Skechers)
    { id: 'shoe-boulot-noir', category: 'shoes', type: 'sneakers', colorId: 'noir', name: 'Sneakers', note: 'Skechers · Tout noir (semelle comprise)', contexts: ['boulot', 'quotidien'] },
    { id: 'shoe-boulot-marine', category: 'shoes', type: 'sneakers', colorId: 'bleu-marine', name: 'Sneakers', note: 'Skechers · Bleu marine / Gris anthracite', contexts: ['boulot', 'quotidien'] },
    // Sport : 1 paire (Skechers)
    { id: 'shoe-sport-noir', category: 'shoes', type: 'sneakers', colorId: 'noir', name: 'Sneakers', note: 'Skechers · Noir / Gris anthracite', contexts: ['sport'] },
  ];

  // =========================================================================
  // Helpers
  // =========================================================================

  function getContext(contextId) {
    return CONTEXT_MAP[contextId] || null;
  }

  function getContextLabel(contextId, short) {
    const ctx = CONTEXT_MAP[contextId];
    if (!ctx) return 'Tous';
    return short ? ctx.shortLabel : ctx.label;
  }

  function getCategoryLabel(category, plural) {
    const cat = CATEGORIES.find((c) => c.id === category);
    if (!cat) return category;
    return plural ? cat.plural : cat.label;
  }

  function getColor(colorId) {
    const id = normalizeColorId(colorId);
    return COLORS[id] || COLORS['noir'];
  }

  function getColorLabel(colorId, category) {
    const color = getColor(colorId);
    if (category === 'top') return color.topLabel;
    if (category === 'bottom') return color.bottomLabel;
    return color.name;
  }

  function getPrimaryColors(category) {
    if (category === 'bottom') return PRIMARY_BOTTOM_COLORS;
    if (category === 'outerwear') return PRIMARY_OUTERWEAR_COLORS;
    if (category === 'shoes') return PRIMARY_SHOES_COLORS;
    return PRIMARY_TOP_COLORS;
  }

  function getSecondaryColors(category) {
    if (category === 'bottom') return SECONDARY_BOTTOM_COLORS;
    if (category === 'outerwear') return SECONDARY_OUTERWEAR_COLORS;
    if (category === 'shoes') return SECONDARY_SHOES_COLORS;
    return SECONDARY_TOP_COLORS;
  }

  function getTypeLabel(category, typeId) {
    const list = GARMENT_TYPES[category] || [];
    const found = list.find((t) => t.id === typeId);
    return found ? found.label : getCategoryLabel(category, false);
  }

  function getTypePluralLabel(category, typeId) {
    const list = GARMENT_TYPES[category] || [];
    const found = list.find((t) => t.id === typeId);
    return found ? found.plural : getCategoryLabel(category, true);
  }

  function getMatchingBottomRules(topColorId) {
    const normTop = normalizeColorId(topColorId);
    const rules = TOP_TO_BOTTOM_RULES[normTop] || [];
    return rules
      .filter((r) => normalizeColorId(r.colorId) !== normTop)
      .map((r) => ({
        ...r,
        isPrimary: PRIMARY_BOTTOM_COLORS.includes(normalizeColorId(r.colorId)),
      }));
  }

  function getMatchingTopRules(bottomColorId) {
    const normBottom = normalizeColorId(bottomColorId);
    const matches = [];
    const orderedKeys = [...PRIMARY_TOP_COLORS, ...SECONDARY_TOP_COLORS];
    for (const topColorId of orderedKeys) {
      if (topColorId === normBottom) continue;
      const rules = TOP_TO_BOTTOM_RULES[topColorId] || [];
      const hit = rules.find((r) => r.colorId === normBottom);
      if (hit) {
        matches.push({
          colorId: topColorId,
          note: hit.note || null,
          isPrimary: PRIMARY_TOP_COLORS.includes(topColorId),
        });
      }
    }
    return matches;
  }

  function getPairingRule(topColorId, bottomColorId) {
    const normTop = normalizeColorId(topColorId);
    const normBottom = normalizeColorId(bottomColorId);
    if (normTop === normBottom) return null;
    const rules = TOP_TO_BOTTOM_RULES[normTop] || [];
    const hit = rules.find((r) => r.colorId === normBottom);
    return hit ? { matched: true, note: hit.note || null } : null;
  }

  /**
   * Évalue l'harmonie d'une paire de chaussures avec une tenue (Haut + Bas)
   * selon le contexte. Retourne { score, tier: 'ideal' | 'good' | 'avoid', reason }.
   */
  function evaluateShoeForOutfit(shoe, topItem, bottomItem, ctxId) {
    const sc = normalizeColorId(shoe.colorId);
    const tc = topItem ? normalizeColorId(topItem.colorId) : null;
    const bc = bottomItem ? normalizeColorId(bottomItem.colorId) : null;

    const darkColors = new Set(['noir', 'bleu-marine', 'gris-anthracite']);
    const deepColors = new Set(['noir', 'bleu-marine', 'gris-anthracite', 'bordeaux', 'kaki']);
    const earthyColors = new Set(['camel', 'marron-chocolat', 'kaki', 'beige-sable']);
    const lightOrBrown = new Set(['blanc-casse', 'beige-sable', 'camel', 'marron-chocolat']);

    const isMarineAnthracite = tc === 'bleu-marine' && bc === 'gris-anthracite';
    const isDarkOutfit = Boolean(tc && bc && deepColors.has(tc) && darkColors.has(bc));
    const isEarthyTop = Boolean(tc && earthyColors.has(tc));

    // --- Contexte SPORT ---
    if (ctxId === 'sport') {
      let score = 60;
      if (sc === 'noir' || sc === 'gris-anthracite') score += 10;
      return { score, tier: 'ideal', reason: 'Adapté à la salle' };
    }

    // --- Contexte BOULOT ---
    if (ctxId === 'boulot') {
      if (bc === 'noir' && (sc === 'bleu-marine' || sc === 'marron-chocolat')) {
        return { score: -25, tier: 'avoid', reason: 'Éviter marine ou marron foncé avec un bas noir' };
      }
      if (bc === 'marron-chocolat' && sc === 'noir') {
        return { score: -15, tier: 'avoid', reason: 'Préfère écru, beige ou marron avec un bas marron' };
      }
      if (bc === 'beige-sable') {
        if (sc === 'beige-sable') {
          return { score: -25, tier: 'avoid', reason: 'Éviter beige sur beige' };
        }
        if (sc === 'noir' && tc === 'noir') {
          return { score: 86, tier: 'ideal', reason: 'Rappel du haut noir' };
        }
        if (sc === 'bleu-marine' || sc === 'gris-anthracite') {
          return { score: 82, tier: 'ideal', reason: 'Plus doux avec le pantalon beige' };
        }
        if (sc === 'marron-chocolat' || sc === 'blanc-casse') {
          return { score: 78, tier: 'ideal', reason: 'Harmonie lumineuse avec le beige' };
        }
        if (sc === 'noir') {
          return { score: 68, tier: 'good', reason: 'Contraste sobre et discret' };
        }
      }

      if (bc === 'gris-anthracite') {
        if (isMarineAnthracite) {
          if (lightOrBrown.has(sc)) {
            return { score: 88, tier: 'ideal', reason: 'Éclaire le duo marine + anthracite' };
          }
          if (sc === 'bleu-marine') {
            return { score: 80, tier: 'ideal', reason: 'Rappel discret du haut marine' };
          }
          if (sc === 'noir') {
            return { score: 56, tier: 'good', reason: 'Option discrète (marine recommandé)' };
          }
        }
        if (sc === 'noir') {
          return { score: 84, tier: 'ideal', reason: 'Discret sous l’anthracite' };
        }
        if (sc === 'bleu-marine' || sc === 'gris-anthracite') {
          return { score: 70, tier: 'good', reason: 'Alternance sobre' };
        }
        if (lightOrBrown.has(sc)) {
          return { score: 76, tier: 'ideal', reason: 'Éclaire le pantalon anthracite' };
        }
      }

      if (bc === 'bleu-marine') {
        if (lightOrBrown.has(sc)) {
          return { score: 84, tier: 'ideal', reason: 'Éclaire le pantalon marine' };
        }
        if (sc === 'noir') {
          return { score: 82, tier: 'ideal', reason: 'Contraste discret sous le marine' };
        }
        if (sc === 'bleu-marine') {
          return { score: 68, tier: 'good', reason: 'Alternance sobre' };
        }
      }

      if (bc === 'noir') {
        if (sc === 'noir') {
          return { score: 86, tier: 'ideal', reason: 'Sobre et allonge la silhouette' };
        }
        if (sc === 'blanc-casse' || sc === 'beige-sable') {
          return { score: 80, tier: 'ideal', reason: 'Éclaire le pantalon noir' };
        }
        if (sc === 'gris-anthracite') {
          return { score: 74, tier: 'good', reason: 'Contraste discret sous le noir' };
        }
      }

      if (sc === 'noir') return { score: 80, tier: 'ideal', reason: 'Discret et pro' };
      if (sc === 'bleu-marine' || sc === 'gris-anthracite') return { score: 68, tier: 'good', reason: 'Alternance sobre' };
      return { score: 64, tier: 'good', reason: 'Compatible au boulot' };
    }

    // --- Contextes DATE / CASUAL, QUOTIDIEN, TOUT ---

    // 1. Exclusions / fautes de goût franches
    if (bc === 'beige-sable' && sc === 'beige-sable') {
      return { score: -30, tier: 'avoid', reason: 'Éviter beige sur beige (ton sur ton)' };
    }
    if (isMarineAnthracite && (sc === 'noir' || sc === 'bleu-marine')) {
      return { score: -25, tier: 'avoid', reason: 'Préfère écru ou beige avec marine + anthracite' };
    }
    if (bc === 'bleu-marine' && sc === 'bleu-marine') {
      return { score: -15, tier: 'avoid', reason: 'Éviter marine sur marine' };
    }
    if (bc === 'noir' && sc === 'bleu-marine') {
      return { score: -25, tier: 'avoid', reason: 'Éviter chaussures marine avec un bas noir' };
    }
    if (bc === 'noir' && sc === 'marron-chocolat') {
      return { score: -20, tier: 'avoid', reason: 'Éviter marron foncé avec un bas noir' };
    }
    if (bc === 'marron-chocolat' && (sc === 'noir' || sc === 'bleu-marine')) {
      return { score: -20, tier: 'avoid', reason: 'Préfère écru, beige ou marron avec le marron chocolat' };
    }

    let score = 55;
    let reason = 'Polyvalent avec ta tenue';

    if (sc === 'blanc-casse') {
      score = 66;
      if (isMarineAnthracite) {
        score += 24;
        reason = 'Éclaire le duo marine + anthracite';
      } else if (bc === 'blanc-casse') {
        score -= 22;
        reason = 'Monochrome clair';
      } else {
        if (bc === 'bleu-marine') {
          score += 18;
          reason = 'Duo classique avec le bleu marine';
        } else if (bc === 'kaki') {
          score += 18;
          reason = 'Doux et lumineux avec le kaki';
        } else if (bc === 'marron-chocolat') {
          score += 18;
          reason = 'Contraste lumineux avec le marron chocolat';
        } else if (bc === 'beige-sable') {
          score += 16;
          reason = 'Lumineux et frais avec le beige';
        } else if (bc === 'noir') {
          score += 14;
          reason = 'Contraste net avec le noir';
        } else if (bc === 'gris-anthracite') {
          score += 12;
          reason = 'Contraste propre avec l’anthracite';
        }

        if (tc === 'blanc-casse') {
          score += 14;
          reason = 'Rappel du haut écru';
        } else if (isEarthyTop) {
          score += 14;
          reason = 'Doux avec tes tons terreux';
        } else if (tc === 'bordeaux' && bc === 'bleu-marine') {
          score += 8;
          reason = 'Illumine le bordeaux et le marine';
        }
      }
    } else if (sc === 'beige-sable') {
      score = 62;
      if (isMarineAnthracite) {
        score += 27;
        reason = 'Réchauffe le duo marine + anthracite';
      } else if (isDarkOutfit) {
        score += 26;
        if (bc === 'bleu-marine') score += 4;
        else if (bc === 'gris-anthracite' || bc === 'noir') score += 6;
        reason = 'Réchauffe ta tenue sombre';
      } else if (bc === 'bleu-marine') {
        score += 18;
        reason = 'Chaleureux avec le bleu marine';
      } else if (bc === 'marron-chocolat') {
        score += 18;
        reason = 'Camaïeu chaud avec le marron chocolat';
      } else if (bc === 'gris-anthracite') {
        score += 16;
        reason = 'Adoucit et réchauffe l’anthracite';
      } else if (bc === 'noir') {
        score += 16;
        reason = 'Contraste chaud avec le noir';
      } else if (bc === 'kaki') {
        score += 15;
        reason = 'Harmonie naturelle avec le kaki';
      } else if (bc === 'blanc-casse') {
        score += 18;
        reason = 'Harmonie douce avec l’écru';
      }

      if (tc === 'bordeaux' && !isDarkOutfit) {
        score += 8;
        reason = 'Réchauffe le bordeaux';
      } else if (isEarthyTop && bc !== 'kaki' && !isDarkOutfit) {
        score += 6;
      }
    } else if (sc === 'noir') {
      score = 58;
      if (bc === 'beige-sable') {
        score += 18;
        reason = 'Contraste net avec le beige';
      } else if (bc === 'kaki') {
        score += 13;
        reason = 'Contraste urbain avec le kaki';
      } else if (bc === 'gris-anthracite') {
        score += 13;
        reason = 'Sobre avec l’anthracite';
      } else if (bc === 'noir') {
        score += 12;
        reason = 'Silhouette allongée et sobre';
      } else if (bc === 'bleu-marine') {
        if (tc === 'noir') {
          score += 8;
          reason = 'Rappel du haut noir';
        } else {
          score -= 16;
          reason = 'Option sobre (écru ou beige préférés)';
        }
      }

      if (tc === 'noir' && bc !== 'bleu-marine') {
        score += 24;
        reason = bc === 'noir' ? 'Total look noir sobre' : 'Rappel du haut noir';
      } else if (tc === 'gris-anthracite' && (bc === 'noir' || bc === 'gris-anthracite')) {
        score += 12;
        reason = 'Classique urbain avec le gris anthracite';
      } else if (tc === 'blanc-casse' && (bc === 'gris-anthracite' || bc === 'noir' || bc === 'kaki')) {
        score += 10;
        reason = 'Contraste chic avec le haut écru';
      }

      // En Quotidien, privilégier les sneakers confort plutôt que les Skechers boulot
      if (ctxId === 'quotidien') {
        if (shoe.id === 'shoe-sneaker-noir') score += 4;
        else if (shoe.id === 'shoe-boulot-noir') score -= 4;
      }
    } else if (sc === 'bleu-marine') {
      score = 50;
      if (bc === 'beige-sable') {
        score += 18;
        reason = 'Doux avec le beige';
      } else if (bc === 'gris-anthracite') {
        score += 8;
        reason = 'Alternance sobre';
      } else if (bc === 'kaki') {
        score -= 4;
        reason = 'Alternative discrète';
      }
      if (tc === 'bleu-marine') {
        score += 12;
        reason = 'Rappel du haut bleu marine';
      }
    } else if (sc === 'marron-chocolat' || sc === 'camel') {
      score = 62;
      if (bc === 'bleu-marine' || bc === 'beige-sable' || bc === 'gris-anthracite' || bc === 'kaki' || bc === 'blanc-casse' || bc === 'marron-chocolat' || (sc === 'camel' && bc === 'noir')) {
        score += 18;
        reason = 'Très chic avec cette palette';
      }
    }

    const tier = score >= 76 ? 'ideal' : 'good';
    return { score, tier, reason };
  }

  /**
   * Génère un SVG minimaliste et élégant pour chaque type de pièce
   * (Hauts, Bas, Vestes/Doudounes, Chaussures), coloré fidèlement selon sa nuance.
   */
  function renderGarmentSVG(category, typeId, colorId, sizeClass) {
    const color = getColor(colorId);
    const fill = color.hex;
    const stroke = color.stroke;
    const detail = color.isLight ? 'rgba(28,27,25,0.24)' : 'rgba(255,255,255,0.30)';
    const cls = sizeClass ? ` class="${sizeClass}"` : '';

    if (category === 'top') {
      switch (typeId) {
        case 'chemise':
          return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <path d="M24 14L32 10L40 16L48 10L56 14L70 28L62 52L56 49L57 32L56 68H24L23 32L24 49L18 52L10 28L24 14Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M32 10L40 21L48 10" stroke="${detail}" stroke-width="1.6" stroke-linejoin="round"/>
            <line x1="40" y1="21" x2="40" y2="67" stroke="${detail}" stroke-width="1.4"/>
            <circle cx="40" cy="30" r="1.2" fill="${detail}"/><circle cx="40" cy="40" r="1.2" fill="${detail}"/><circle cx="40" cy="50" r="1.2" fill="${detail}"/>
          </svg>`;

        case 'hoodie':
          return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <path d="M27 16C29 9 34 7 40 7C46 7 51 9 53 16L58 18L70 32L63 55L56 52L57 34L56 68H24L23 34L24 52L17 55L10 32L22 18L27 16Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M30 16C33 21 47 21 50 16" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
            <line x1="36" y1="19" x2="36" y2="30" stroke="${detail}" stroke-width="1.3" stroke-linecap="round"/>
            <line x1="44" y1="19" x2="44" y2="30" stroke="${detail}" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M30 48H50L52 59H28L30 48Z" stroke="${detail}" stroke-width="1.3" stroke-linejoin="round"/>
            <line x1="24.5" y1="63.5" x2="55.5" y2="63.5" stroke="${detail}" stroke-width="1.4"/>
          </svg>`;

        case 'pull':
          return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <path d="M25 14L33 11C35.5 14.5 44.5 14.5 47 11L55 14L70 30L63 54L56 51L57 33L56 68H24L23 33L24 51L17 54L10 30L25 14Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M32 12C35 17 45 17 48 12" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="24.5" y1="63" x2="55.5" y2="63" stroke="${detail}" stroke-width="1.4"/>
          </svg>`;

        case 'polo':
          return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <path d="M24 15L32 11L40 16L48 11L56 15L68 27L60 36L55 32V68H25V32L20 36L12 27L24 15Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M32 11L40 20L48 11" stroke="${detail}" stroke-width="1.5" stroke-linejoin="round"/>
            <line x1="40" y1="20" x2="40" y2="33" stroke="${detail}" stroke-width="1.5"/>
          </svg>`;

        case 'tshirt':
        default:
          return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <path d="M24 15L32 12C35 16 45 16 48 12L56 15L68 27L60 37L55 33V68H25V33L20 37L12 27L24 15Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M31.5 13C35 18 45 18 48.5 13" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
          </svg>`;
      }
    }

    if (category === 'outerwear') {
      if (typeId === 'doudoune') {
        return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M28 11H52L56 16L71 31L64 56L56 53L57 35L56 68H24L23 35L24 53L16 56L9 31L24 16L28 11Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="40" y1="12" x2="40" y2="68" stroke="${detail}" stroke-width="1.6"/>
          <line x1="24" y1="27" x2="56" y2="27" stroke="${detail}" stroke-width="1.3"/>
          <line x1="23.5" y1="40" x2="56.5" y2="40" stroke="${detail}" stroke-width="1.3"/>
          <line x1="24" y1="53" x2="56" y2="53" stroke="${detail}" stroke-width="1.3"/>
        </svg>`;
      }
      // Veste chic / casual
      return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path d="M24 13L33 10L40 24L47 10L56 13L70 29L63 54L56 51L57 33L56 68H24L23 33L24 51L17 54L10 29L24 13Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M33 10L30 22L40 31L50 22L47 10" stroke="${detail}" stroke-width="1.5" stroke-linejoin="round"/>
        <line x1="40" y1="31" x2="40" y2="68" stroke="${detail}" stroke-width="1.5"/>
        <line x1="28" y1="48" x2="36" y2="48" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="44" y1="48" x2="52" y2="48" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`;
    }

    if (category === 'shoes') {
      // Sneakers (confort, boulot, sport)
      return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path d="M16 31L29 31L36 38C44 41 53 43 64 45C68 46 70 49.5 69 54H14V34C14 32 15 31 16 31Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M13 54H70V59C70 60.5 68.5 61 66 61H16C14 61 13 60 13 58.5V54Z" fill="${color.id === 'noir' ? '#18181A' : '#ECE8E0'}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>
        <line x1="34" y1="36" x2="40" y2="38" stroke="${detail}" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="39" y1="39" x2="45" y2="41" stroke="${detail}" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M22 44C28 45 34 49 38 54" stroke="${detail}" stroke-width="1.4" stroke-linecap="round"/>
      </svg>`;
    }

    // Bottoms
    switch (typeId) {
      case 'short':
        return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M22 16H58L63 54H44L40 38L36 54H17L22 16Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="22" y1="22" x2="58" y2="22" stroke="${detail}" stroke-width="1.4"/>
          <line x1="40" y1="22" x2="40" y2="34" stroke="${detail}" stroke-width="1.3"/>
        </svg>`;

      case 'jogging':
        return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M24 12H56L59 64L55 68H45L40 36L35 68H25L21 64L24 12Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="24" y1="18" x2="56" y2="18" stroke="${detail}" stroke-width="1.5"/>
          <line x1="37" y1="18" x2="36" y2="26" stroke="${detail}" stroke-width="1.3" stroke-linecap="round"/>
          <line x1="43" y1="18" x2="44" y2="26" stroke="${detail}" stroke-width="1.3" stroke-linecap="round"/>
          <line x1="22.5" y1="63" x2="35.5" y2="63" stroke="${detail}" stroke-width="1.4"/>
          <line x1="44.5" y1="63" x2="57.5" y2="63" stroke="${detail}" stroke-width="1.4"/>
        </svg>`;

      case 'pyjama':
        return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M23 12H57L60 68H44L40 35L36 68H20L23 12Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="23" y1="18" x2="57" y2="18" stroke="${detail}" stroke-width="1.5"/>
          <path d="M36 18C38 22 42 22 44 18" stroke="${detail}" stroke-width="1.3" stroke-linecap="round"/>
        </svg>`;

      case 'pantalon':
      default:
        return `<svg${cls} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path d="M24 12H56L58.5 68H44L40 34L36 68H21.5L24 12Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="24" y1="18" x2="56" y2="18" stroke="${detail}" stroke-width="1.4"/>
          <line x1="40" y1="18" x2="40" y2="31" stroke="${detail}" stroke-width="1.3"/>
        </svg>`;
    }
  }

  // Couleurs officielles évaluées dans Shopping (7 couleurs haut / 7 couleurs bas)
  const SHOPPING_CONTEXT_IDS = ['date', 'boulot', 'quotidien'];
  const SHOPPING_TOP_COLORS = [...PRIMARY_TOP_COLORS];
  const SHOPPING_BOTTOM_COLORS = [...PRIMARY_BOTTOM_COLORS];

  function getContextTargets(contextId) {
    return CONTEXT_TARGETS[contextId] || [];
  }

  /**
   * Calcule en amont les pièces manquantes à acheter (Hauts, Bas, et accessoires
   * clés si manquants) à partir des règles officielles, classées par ordre
   * d'importance : nombre de vêtements déjà possédés avec lesquels chaque couleur matche.
   */
  function computeShoppingRecommendations(wardrobe, ctxId) {
    const scope = SHOPPING_CONTEXT_IDS.includes(ctxId) ? ctxId : 'all';
    const ctxObj = scope === 'all' ? null : getContext(scope);
    const scopedItems = (Array.isArray(wardrobe) ? wardrobe : []).filter((item) => {
      const ctxs = Array.isArray(item.contexts) ? item.contexts : [];
      if (scope === 'all') {
        return ctxs.some((c) => SHOPPING_CONTEXT_IDS.includes(c));
      }
      return ctxs.includes(scope);
    });

    const tops = scopedItems.filter((i) => i.category === 'top');
    const bottoms = scopedItems.filter((i) => i.category === 'bottom');
    const outerwear = scopedItems.filter((i) => i.category === 'outerwear');
    const shoes = scopedItems.filter((i) => i.category === 'shoes');

    const ownedTopColors = new Set(tops.map((i) => normalizeColorId(i.colorId)));
    const ownedBottomColors = new Set(bottoms.map((i) => normalizeColorId(i.colorId)));

    const defaultSuggestions = {
      date: {
        top: { type: 'pull', hint: 'Polo, pull mérinos ou chemise lin' },
        bottom: { type: 'pantalon', hint: 'Pantalon barrel' },
      },
      boulot: {
        top: { type: 'chemise', hint: 'T-shirt sobre, pull pro ou chemise pro' },
        bottom: { type: 'pantalon', hint: 'Pantalon pro' },
      },
      quotidien: {
        top: { type: 'tshirt', hint: 'Hoodie ou t-shirt oversize' },
        bottom: { type: 'jogging', hint: 'Jogging ou short' },
      },
      all: {
        top: { type: 'pull', hint: 'Haut polyvalent' },
        bottom: { type: 'pantalon', hint: 'Bas polyvalent' },
      },
    };
    const sug = defaultSuggestions[scope] || defaultSuggestions.all;

    const buildEntry = (category, colorId, order) => {
      const ownedItems = (category === 'top' ? tops : bottoms).filter(
        (i) => normalizeColorId(i.colorId) === colorId
      );
      const ownedCount = ownedItems.length;
      const isOwned = ownedCount > 0;

      const rawRules = category === 'top'
        ? getMatchingBottomRules(colorId)
        : getMatchingTopRules(colorId);
      const primaryOppositeList = category === 'top' ? SHOPPING_BOTTOM_COLORS : SHOPPING_TOP_COLORS;
      const primaryRules = rawRules.filter((r) => r.isPrimary !== false);
      const allowedColors = new Set(rawRules.map((r) => normalizeColorId(r.colorId)));
      const paletteAllowedIds = primaryOppositeList.filter((cid) =>
        primaryRules.some((r) => normalizeColorId(r.colorId) === cid)
      );
      const blockedColorIds = primaryOppositeList.filter((cid) => !paletteAllowedIds.includes(cid));

      const oppositeItems = category === 'top' ? bottoms : tops;
      const matchedItems = oppositeItems.filter((i) => allowedColors.has(normalizeColorId(i.colorId)));

      const matchedColorIds = [];
      const seenColors = new Set();
      for (const item of matchedItems) {
        const cid = normalizeColorId(item.colorId);
        if (!seenColors.has(cid)) {
          seenColors.add(cid);
          matchedColorIds.push(cid);
        }
      }

      const totalOpposite = oppositeItems.length;
      const matchesCount = matchedItems.length;
      const paletteTotal = primaryOppositeList.length;
      const paletteMatchesCount = paletteAllowedIds.length;
      const palettePct = paletteTotal > 0 ? Math.round((paletteMatchesCount / paletteTotal) * 100) : 0;
      const coveragePct = totalOpposite > 0
        ? Math.round((matchesCount / totalOpposite) * 100)
        : palettePct;
      const ruleBreadth = paletteMatchesCount;

      let accessoryNote = null;
      if ((scope === 'date' || scope === 'boulot') && category === 'bottom' && colorId === 'noir') {
        accessoryNote = 'À éviter avec veste marine ou marron foncé';
      }

      return {
        category,
        colorId,
        isOwned,
        ownedCount,
        matchesCount,
        totalOpposite,
        coveragePct,
        matchedColorIds,
        paletteAllowedIds,
        blockedColorIds,
        paletteMatchesCount,
        paletteTotal,
        palettePct,
        ruleBreadth,
        accessoryNote,
        isTopBuy: false,
        isSwapCandidate: false,
        swapScope: null,
        prefillType: sug[category].type,
        typeHint: sug[category].hint,
        order,
      };
    };

    const sortByImpact = (a, b) => {
      if (a.totalOpposite > 0 || b.totalOpposite > 0) {
        return (
          (b.matchesCount - a.matchesCount) ||
          (b.coveragePct - a.coveragePct) ||
          (b.paletteMatchesCount - a.paletteMatchesCount) ||
          (a.order - b.order)
        );
      }
      return (b.paletteMatchesCount - a.paletteMatchesCount) || (a.order - b.order);
    };

    const SWAP_MAX_COVERAGE_PCT = 50;

    const annotateCategoryRanking = (entries) => {
      entries.sort(sortByImpact);
      const topBuy = entries.find((e) => !e.isOwned && (e.totalOpposite === 0 || e.matchesCount > 0));
      if (topBuy) topBuy.isTopBuy = true;

      const ownedEntries = entries.filter((e) => e.isOwned);
      if (ownedEntries.length > 0) {
        const worstOwned = ownedEntries[ownedEntries.length - 1];
        if (worstOwned.coveragePct <= SWAP_MAX_COVERAGE_PCT) {
          worstOwned.isSwapCandidate = true;
          worstOwned.swapScope = 'owned';
        }
      } else if (entries.length > 0) {
        const worstPalette = entries[entries.length - 1];
        if (worstPalette.coveragePct <= SWAP_MAX_COVERAGE_PCT) {
          worstPalette.isSwapCandidate = true;
          worstPalette.swapScope = 'palette';
        }
      }
      return entries;
    };

    const topRanking = annotateCategoryRanking(
      SHOPPING_TOP_COLORS.map((cid, idx) => buildEntry('top', cid, idx))
    );
    const bottomRanking = annotateCategoryRanking(
      SHOPPING_BOTTOM_COLORS.map((cid, idx) => buildEntry('bottom', cid, 100 + idx))
    );

    const essential = [...topRanking, ...bottomRanking]
      .filter((e) => !e.isOwned && (e.totalOpposite === 0 || e.matchesCount > 0))
      .sort(sortByImpact);

    // Calcul du nombre de tenues valides actuelles (pour les accessoires manquants)
    const validPairs = [];
    for (const top of tops) {
      for (const bottom of bottoms) {
        if (top.season && bottom.season && top.season !== bottom.season) continue;
        if (getPairingRule(top.colorId, bottom.colorId)) {
          validPairs.push({ top, bottom });
        }
      }
    }

    // Accessoires manquants uniquement si absents des repères clés (Chaussures / Vestes)
    const missingAccessories = [];
    const shoeScope = scope === 'all'
      ? SHOES_GUIDE.filter((g) => SHOPPING_CONTEXT_IDS.includes(g.contextId))
      : SHOES_GUIDE.filter((g) => g.contextId === scope);
    const ownedShoeColors = new Set(shoes.map((s) => normalizeColorId(s.colorId)));
    const seenShoeMissing = new Set();
    for (const group of shoeScope) {
      for (const item of group.items) {
        const cid = normalizeColorId(item.colorId);
        if (ownedShoeColors.has(cid) || seenShoeMissing.has(cid)) continue;
        seenShoeMissing.add(cid);
        const evalCtx = scope === 'all' ? group.contextId : scope;
        const fakeShoe = { id: 'sim', category: 'shoes', type: 'sneakers', colorId: cid };
        let compatibleOutfits = 0;
        let idealOutfits = 0;
        for (const pair of validPairs) {
          const ev = evaluateShoeForOutfit(fakeShoe, pair.top, pair.bottom, evalCtx);
          if (ev.tier !== 'avoid') compatibleOutfits += 1;
          if (ev.tier === 'ideal') idealOutfits += 1;
        }
        missingAccessories.push({
          category: 'shoes',
          colorId: cid,
          prefillType: 'sneakers',
          label: item.name,
          matchesCount: compatibleOutfits,
          idealCount: idealOutfits,
          totalOutfits: validPairs.length,
          contextId: group.contextId,
        });
      }
    }

    const wantsOuterwear = scope === 'all' || (ctxObj && ctxObj.hasOuterwear);
    if (wantsOuterwear) {
      const ownedOuterColors = new Set(outerwear.map((o) => normalizeColorId(o.colorId)));
      const missingOuterColors = PRIMARY_OUTERWEAR_COLORS.filter((cid) => !ownedOuterColors.has(cid));
      if ((scope === 'all' && missingOuterColors.length > 0) || (scope !== 'all' && outerwear.length === 0)) {
        missingOuterColors.forEach((cid) => {
          missingAccessories.push({
            category: 'outerwear',
            colorId: cid,
            prefillType: cid === 'noir' || cid === 'kaki' ? 'doudoune' : 'veste',
            label: `${cid === 'noir' || cid === 'kaki' ? 'Doudoune / Veste' : 'Veste'} · ${getColor(cid).shortLabel}`,
            matchesCount: validPairs.length,
            idealCount: validPairs.length,
            totalOutfits: validPairs.length,
            contextId: scope === 'all' ? 'date' : scope,
          });
        });
      }
    }

    missingAccessories.sort((a, b) => (b.idealCount - a.idealCount) || (b.matchesCount - a.matchesCount));

    return {
      contextId: scope,
      ownedTopCount: tops.length,
      ownedBottomCount: bottoms.length,
      totalValidOutfits: validPairs.length,
      topRanking,
      bottomRanking,
      essential,
      missingAccessories,
    };
  }

  // =========================================================================
  // Guide Parfums (100 % sur les habits, zéro contact peau)
  // =========================================================================
  const MAX_OWNED_PERFUMES = 2;

  const PERFUME_GUIDE = {
    ruleTitle: '100 % sur les habits · Zéro contact peau',
    ruleSub: 'Tenue encore plus longue sur tissu et zéro risque de réaction au soleil l’été.',
    ruleSummary: 'Comme le tissu retient beaucoup mieux le parfum que la peau (il ne s’évapore pas avec la chaleur du corps), la règle 2 pschitts en été / 3 en hiver reste idéale.',
    houses: [
      {
        id: 'ysl',
        rank: 1,
        name: 'Yves Saint Laurent',
        shortName: 'YSL',
        tagline: 'Le plus performant & moderne',
        accent: '#1E2430',
        daily: {
          id: 'ysl-daily',
          name: 'Y Eau de Parfum',
          shortName: 'Y EDP',
          defaultOwned: true,
          summerBadge: '2 max',
          summerText: '2 pschitts max sur le t-shirt/chemise (sur tissu, il tient toute la journée, ne dépasse pas 2 par forte chaleur).',
          winterBadge: '3',
          winterText: '3 pschitts sur les habits.',
        },
        date: {
          id: 'ysl-date',
          name: 'MYSLF Eau de Parfum',
          shortName: 'MYSLF EDP',
          url: 'https://www.sephora.fr/p/my-ysl---eau-de-parfum-pour-homme-P10052153.html',
          caution: 'Flacon noir classique — évite MYSLF Le Parfum',
          summerBadge: '2',
          summerText: '2 pschitts sur le haut.',
          winterBadge: '3',
          winterText: '3 pschitts sur les habits.',
        },
      },
      {
        id: 'chanel',
        rank: 2,
        name: 'Chanel',
        shortName: 'Chanel',
        tagline: 'Le meilleur équilibre & classe intemporelle',
        accent: '#232834',
        daily: {
          id: 'chanel-daily',
          name: 'Allure Homme Sport Eau de Toilette',
          shortName: 'Allure Homme Sport EDT',
          url: 'https://www.sephora.fr/p/allure-homme-sport---eau-de-toilette-P96086.html',
          summerBadge: '2–3',
          summerText: '2 à 3 pschitts sur le haut.',
          winterBadge: '3–4',
          winterText: '3 à 4 pschitts sur le pull et le manteau (sur tissu, sa tenue en hiver devient excellente).',
        },
        date: {
          id: 'chanel-date',
          name: 'Bleu de Chanel Eau de Parfum',
          shortName: 'Bleu de Chanel EDP',
          url: 'https://www.sephora.fr/p/bleu-de-chanel---eau-de-parfum-P1922003.html',
          summerBadge: '2',
          summerText: '2 pschitts sur le haut.',
          winterBadge: '3',
          winterText: '3 pschitts sur les habits.',
        },
      },
    ],
    placement: [
      {
        season: 'ete',
        title: 'En été (2 pschitts)',
        temp: '25–35 °C',
        text: '1 sur l’épaule/clavicule gauche + 1 sur l’épaule/clavicule droite (sur ton t-shirt ou ta chemise). Ça diffuse naturellement autour de toi quand tu bouges.',
      },
      {
        season: 'hiver',
        title: 'En hiver (3 pschitts)',
        temp: '1–15 °C',
        text: '2 sur le haut du pull/chemise (épaules ou torse) + 1 sur l’intérieur de ta veste/manteau (ou l’écharpe).',
      },
    ],
    reflexes: [
      {
        title: 'Vaporise toujours à 20–25 cm de distance',
        text: 'Pour créer un nuage large et éviter toute tache ou auréole (surtout sur un haut blanc ou clair avec une Eau de Parfum).',
      },
      {
        title: 'Matières OK vs matières à éviter',
        text: 'Coton, laine, lin, cachemire = parfait. Ne pschitte jamais directement sur du cuir, du daim ou de la soie.',
      },
      {
        title: 'Attention au lendemain',
        text: 'Sur un pull en laine ou une veste, le parfum reste souvent 24 à 48 h — vérifie l’odeur avant de remettre 3 pschitts sur le même vêtement le jour suivant.',
      },
    ],
  };

  function getPerfumeSlots() {
    const slots = [];
    for (const house of PERFUME_GUIDE.houses) {
      if (house.daily) slots.push({ ...house.daily, houseId: house.id, houseName: house.name, houseShortName: house.shortName, occasion: 'daily' });
      if (house.date) slots.push({ ...house.date, houseId: house.id, houseName: house.name, houseShortName: house.shortName, occasion: 'date' });
    }
    return slots;
  }

  function getPerfumeSlotById(slotId) {
    return getPerfumeSlots().find((s) => s.id === slotId) || null;
  }

  function getDefaultOwnedPerfumes() {
    return getPerfumeSlots()
      .filter((s) => s.defaultOwned)
      .map((s) => s.id)
      .slice(0, MAX_OWNED_PERFUMES);
  }

  global.ClothesPalette = {
    CONTEXTS,
    CONTEXT_TARGETS,
    CATEGORIES,
    COLORS,
    SHOPPING_CONTEXT_IDS,
    GARMENT_TYPES,
    DEFAULT_WARDROBE,
    MAX_OWNED_PERFUMES,
    PERFUME_GUIDE,
    getPerfumeSlots,
    getPerfumeSlotById,
    getDefaultOwnedPerfumes,
    normalizeColorId,
    getContext,
    getContextLabel,
    getContextTargets,
    getCategoryLabel,
    getColor,
    getColorLabel,
    getPrimaryColors,
    getSecondaryColors,
    getTypeLabel,
    getTypePluralLabel,
    getMatchingBottomRules,
    getMatchingTopRules,
    getPairingRule,
    evaluateShoeForOutfit,
    computeShoppingRecommendations,
    renderGarmentSVG,
  };
})(window);
