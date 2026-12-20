// Personal Body, Fit & Skin-Tone Stylist Engine v3
// Fixes & Precision Architecture:
// 1. True Multi-Tag Style & Formality Classifier (`classifyGarmentStyle`) — replaces noisy single-label
//    "Casual" tags so Blazers, Kurtas, Satin Dresses, Graphic Tees, and Hoodies have accurate formality (1-5) & vibes.
// 2. Strict Formality & Vibe Enforcement — picking "Streetwear", "Smart-Casual", "Casual", or "Elevated Chic"
//    strictly curates authentic outfits matching that exact aesthetic without cross-style clashing.
// 3. High-Contrast Skin-Tone Color Pairing — puts the user's most flattering colors on Tops/Dresses/Outerwear
//    near their face, and pairs them with clean Neutral Anchors on Bottoms/Shoes (never head-to-toe same loud color).
// 4. Size-First Ranking — strongly prioritizes exact & compatible Top, Waist, and Shoe sizes for Height + Weight + Build.

import {
  extractGarmentFeatures,
  isGenderCompatible,
  NON_APPAREL_CATEGORIES
} from "./outfitRecommender.js";

export const VALID_BODY_TYPES = ["Slim", "Athletic", "Regular", "Curvy", "Broad"];
export const VALID_SKIN_TONES = [
  "Fair-Cool",
  "Light-Neutral",
  "Wheatish-Warm",
  "Olive-Tan",
  "Deep-Rich"
];

// Wide-spread skin-tone color weights (0.48 - 1.0) so changing skin tone visibly shifts hero garment colors
const SKIN_TONE_PALETTES = {
  "Fair-Cool": {
    label: "Fair / Cool Undertone",
    bestColors: ["Navy & Cobalt Blue", "Charcoal & Slate", "Burgundy & Berry Rose", "Emerald Green"],
    weights: {
      "cool-blue": 1.0,
      accent: 0.97,
      "neutral-dark": 0.95,
      "earth-green": 0.88,
      "neutral-light": 0.68, // Pale beige/ecru can wash out fair-cool tones near the face
      "earth-warm": 0.56
    }
  },
  "Light-Neutral": {
    label: "Light / Neutral Undertone",
    bestColors: ["Chambray & Classic Blue", "Botanical Sage & Olive", "Soft Ecru & Bone", "Warm Camel"],
    weights: {
      "cool-blue": 0.98,
      "earth-green": 0.97,
      "neutral-light": 0.92,
      "earth-warm": 0.9,
      "neutral-dark": 0.86,
      accent: 0.84
    }
  },
  "Wheatish-Warm": {
    label: "Wheatish / Warm Undertone",
    bestColors: ["Olive & Emerald Green", "Warm Camel & Terracotta", "Bone & Ivory Cream", "Rich Burgundy"],
    weights: {
      "earth-green": 1.0,
      "earth-warm": 0.98,
      "neutral-light": 0.96,
      accent: 0.91,
      "cool-blue": 0.82,
      "neutral-dark": 0.7
    }
  },
  "Olive-Tan": {
    label: "Olive / Sun-Kissed Tan",
    bestColors: ["Crisp Ivory & Bone White", "Camel & Saddle Tan", "Terracotta & Berry", "Forest Green"],
    weights: {
      "neutral-light": 1.0,
      "earth-warm": 0.97,
      accent: 0.93,
      "earth-green": 0.89,
      "cool-blue": 0.78,
      "neutral-dark": 0.72
    }
  },
  "Deep-Rich": {
    label: "Deep / Rich Undertone",
    bestColors: ["Champagne & Luminous Ivory", "Burgundy & Cobalt Jewel Tones", "Warm Camel & Gold", "Emerald Green"],
    weights: {
      "neutral-light": 1.0,
      accent: 0.98,
      "earth-warm": 0.96,
      "earth-green": 0.94,
      "cool-blue": 0.84,
      "neutral-dark": 0.58 // Very dark charcoal/black tops create less pop than luminous creams/jewel tones
    }
  }
};

const BODY_TYPE_TRAITS = {
  Slim: {
    tip: "Structured shoulders, heavyweight cottons, textured knits/corduroy, and layered jackets add balanced visual dimension.",
    positive: [
      "heavyweight",
      "trucker",
      "structured",
      "corduroy",
      "pleated",
      "flannel",
      "overshirt",
      "ribbed",
      "bomber",
      "chunky",
      "boucle",
      "polo",
      "field jacket",
      "slim"
    ],
    negative: ["oversizedmaxi", "ultra-loose"]
  },
  Athletic: {
    tip: "Relaxed-tapered trousers, breathable camp-collar or Oxford shirts, and unstructured blazers drape cleanly over athletic shoulders.",
    positive: [
      "relaxed",
      "unstructured",
      "linen",
      "camp-collar",
      "straight",
      "hopsack",
      "gurkha",
      "poplin",
      "oxford",
      "tapered",
      "henley",
      "bomber"
    ],
    negative: ["skinny", "cropped"]
  },
  Regular: {
    tip: "Classic tailored proportions, straight-leg denim, crisp button-downs, and mid-weight outerwear highlight balanced symmetry.",
    positive: [
      "classic",
      "oxford",
      "straight",
      "tailored",
      "minimalist",
      "selvedge",
      "midi",
      "button",
      "chino",
      "crewneck"
    ],
    negative: []
  },
  Curvy: {
    tip: "Waist-defining wrap silhouettes, high-rise wide-leg bottoms, V-neck drapes, and belted coats flatter natural curves.",
    positive: [
      "wrap",
      "high-waist",
      "wide-leg",
      "high-rise",
      "palazzo",
      "trench",
      "belted",
      "flowy",
      "tiered",
      "midi",
      "flare",
      "bias-cut"
    ],
    negative: ["boxy", "drop-shoulder"]
  },
  Broad: {
    tip: "Vertical lines, straight-leg dark trousers, open structured overshirts or overcoats, and breathable linen/wool fabrics streamline your frame.",
    positive: [
      "vertical-stripe",
      "relaxed",
      "overshirt",
      "blazer",
      "overcoat",
      "straight",
      "wool",
      "linen",
      "kurta",
      "waistcoat",
      "tunic"
    ],
    negative: ["cropped", "fitted", "skinny", "slim-tapered", "petite"]
  }
};

// Cross-slot color coordination: strongly penalizes repeating the same non-neutral color across Top + Bottom + Outerwear
const PAIRWISE_COLOR_BALANCE = {
  "neutral-light": { "neutral-dark": 1.0, "cool-blue": 0.99, "earth-green": 0.98, "earth-warm": 0.96, accent: 0.97, "neutral-light": 0.72 },
  "neutral-dark": { "neutral-light": 1.0, "cool-blue": 0.92, "earth-warm": 0.96, "earth-green": 0.91, accent: 0.95, "neutral-dark": 0.74 },
  "cool-blue": { "neutral-light": 1.0, "earth-warm": 0.98, "neutral-dark": 0.93, "earth-green": 0.78, accent: 0.76, "cool-blue": 0.52 },
  "earth-green": { "neutral-light": 1.0, "earth-warm": 0.96, "neutral-dark": 0.93, "cool-blue": 0.82, accent: 0.65, "earth-green": 0.48 },
  "earth-warm": { "neutral-light": 0.99, "cool-blue": 0.98, "neutral-dark": 0.95, "earth-green": 0.92, accent: 0.82, "earth-warm": 0.55 },
  accent: { "neutral-light": 1.0, "neutral-dark": 0.97, "earth-warm": 0.88, "cool-blue": 0.82, "earth-green": 0.64, accent: 0.42 }
};

/**
 * Accurately determines a garment's real Fashion Vibes & Formality Level (1..5)
 * from its actual design, fabric, cut, and category (immune to noisy image-only "Casual" defaults!).
 */
export function classifyGarmentStyle(product) {
  const text = `${product.title || ""} ${product.description || ""}`.toLowerCase();
  const cat = product.category || "";

  const vibes = new Set();
  let formality = 2.5;

  // 1. Streetwear / Urban Edge (Formality 1 - 2)
  if (
    /\b(graphic|1994|rock|hoodie|fleece|trucker|cafe racer|biker|moto|carpenter|ripstop|utility|high-top|court sneaker|baseball cap|dad cap|duffle|mom jeans|heavyweight)\b/.test(
      text
    )
  ) {
    vibes.add("Streetwear");
    formality = 1.6;
  }

  // 2. Everyday Casual (Formality 2 - 2.5)
  if (
    /\b(t-shirt|tee|crewneck|henley|chambray|flannel|cardigan|denim|jeans|chino|corduroy|sneaker|canvas|tote|sunglasses|safari)\b/.test(
      text
    ) ||
    cat === "T-shirts" ||
    cat === "Jeans"
  ) {
    vibes.add("Casual");
    if (formality === 2.5) formality = 2.2;
  }

  // 3. Smart-Casual / Tailored Daywear (Formality 3 - 4)
  if (
    !text.includes("peshawari") &&
    /\b(oxford|poplin|linen|polo|blazer|trench|overcoat|field jacket|pleated|wool|gurkha|tailored|palazzo|loafer|brogue|ankle boot|belt|watch|scarf|check)\b/.test(
      text
    )
  ) {
    vibes.add("Smart-Casual");
    formality = Math.max(formality, 3.4);
  }

  // 4. Elevated Chic / Evening / Festive & Eastern Luxe (Formality 4 - 5)
  if (
    /\b(silk|satin|slip|wrap dress|maxi|midi dress|kurta|chikankari|embroidered|nehru|waistcoat|boucle|velvet|burgundy wool|overcoat|trench|peshawari|block-heel|mule|crossbody|watch|champagne|emerald)\b/.test(
      text
    ) ||
    cat === "Dresses"
  ) {
    vibes.add("Elevated Chic");
    if (/\b(silk|satin|slip|evening|kurta|nehru|waistcoat|boucle|mule|peshawari|wrap dress)\b/.test(text)) {
      formality = 4.4;
    } else {
      formality = Math.max(formality, 3.8);
    }
  }

  // Ensure every item belongs to at least one coherent vibe
  if (vibes.size === 0) {
    if (cat === "Shirts" || cat === "Trousers") {
      vibes.add("Smart-Casual");
      vibes.add("Casual");
      formality = 3.0;
    } else {
      vibes.add("Casual");
      formality = 2.3;
    }
  }

  // Primary display vibe
  let primaryVibe = "Casual";
  if (vibes.has("Elevated Chic") && formality >= 4.0) primaryVibe = "Elevated Chic";
  else if (vibes.has("Smart-Casual") && formality >= 3.2) primaryVibe = "Smart-Casual";
  else if (vibes.has("Streetwear") && formality <= 2.0) primaryVibe = "Streetwear";
  else primaryVibe = Array.from(vibes)[0];

  return {
    vibes: Array.from(vibes),
    primaryVibe,
    formality
  };
}

const VIBE_TARGET_FORMALITY = {
  Streetwear: { center: 1.7, min: 1.0, max: 2.7 },
  Casual: { center: 2.3, min: 1.4, max: 3.4 },
  "Smart-Casual": { center: 3.5, min: 2.6, max: 4.5 },
  "Elevated Chic": { center: 4.3, min: 3.2, max: 5.0 }
};

/**
 * Estimates Top Size, Bottom Waist Size, and EU Shoe Size from Height, Weight, Gender & Body Type
 */
export function estimateUserSizes({
  gender = "Men",
  heightCm = 172,
  weightKg = 70,
  bodyType = "Regular"
}) {
  const h = Math.min(215, Math.max(140, Number(heightCm) || 172));
  const w = Math.min(165, Math.max(38, Number(weightKg) || 70));
  const bmi = w / ((h / 100) * (h / 100));

  let score = bmi;
  if (h >= 183) score += 1.25;
  else if (h <= 158) score -= 1.0;

  if (bodyType === "Broad") score += 1.6;
  else if (bodyType === "Athletic") score += 0.65;
  else if (bodyType === "Slim") score -= 0.9;

  let shoeSizes = ["41", "42", "43"];
  if (gender === "Women") {
    if (h < 158) shoeSizes = ["36", "37", "38"];
    else if (h < 168) shoeSizes = ["38", "39", "40"];
    else shoeSizes = ["39", "40", "41"];
  } else {
    if (h < 168) shoeSizes = ["40", "41"];
    else if (h < 179) shoeSizes = ["41", "42", "43"];
    else shoeSizes = ["43", "44", "45"];
  }

  if (gender === "Women") {
    if (score < 19.2) {
      return {
        primaryTopSize: "XS",
        compatibleTopSizes: ["XS", "S"],
        primaryWaistSize: "26",
        compatibleWaistSizes: ["26", "28", "XS", "S"],
        compatibleShoeSizes: shoeSizes
      };
    }
    if (score < 21.8) {
      return {
        primaryTopSize: "S",
        compatibleTopSizes: ["S", "XS", "M"],
        primaryWaistSize: "28",
        compatibleWaistSizes: ["28", "26", "S"],
        compatibleShoeSizes: shoeSizes
      };
    }
    if (score < 25.2) {
      return {
        primaryTopSize: "M",
        compatibleTopSizes: ["M", "S", "L"],
        primaryWaistSize: "30",
        compatibleWaistSizes: ["30", "28", "M"],
        compatibleShoeSizes: shoeSizes
      };
    }
    if (score < 28.8) {
      return {
        primaryTopSize: "L",
        compatibleTopSizes: ["L", "M", "XL"],
        primaryWaistSize: "32",
        compatibleWaistSizes: ["32", "30", "34", "L"],
        compatibleShoeSizes: shoeSizes
      };
    }
    return {
      primaryTopSize: "XL",
      compatibleTopSizes: ["XL", "L"],
      primaryWaistSize: "34",
      compatibleWaistSizes: ["34", "36", "32", "XL", "L"],
      compatibleShoeSizes: shoeSizes
    };
  }

  if (score < 20.4) {
    return {
      primaryTopSize: "S",
      compatibleTopSizes: ["S", "M"],
      primaryWaistSize: "30",
      compatibleWaistSizes: ["28", "30", "S"],
      compatibleShoeSizes: shoeSizes
    };
  }
  if (score < 24.2) {
    return {
      primaryTopSize: "M",
      compatibleTopSizes: ["M", "L"],
      primaryWaistSize: "32",
      compatibleWaistSizes: ["32", "30", "M"],
      compatibleShoeSizes: shoeSizes
    };
  }
  if (score < 27.8) {
    return {
      primaryTopSize: "L",
      compatibleTopSizes: ["L", "XL", "M"],
      primaryWaistSize: "34",
      compatibleWaistSizes: ["34", "32", "L"],
      compatibleShoeSizes: shoeSizes
    };
  }
  return {
    primaryTopSize: "XL",
    compatibleTopSizes: ["XL", "L"],
    primaryWaistSize: "36",
    compatibleWaistSizes: ["36", "34", "XL"],
    compatibleShoeSizes: shoeSizes
  };
}

function evaluateSizeMatch(product, sizeProfile) {
  const s = String(product.size || "").trim().toUpperCase();

  if (product.category === "Accessories" || s === "ONE SIZE") {
    return { score: 0.96, exact: true, acceptable: true, note: "Universal fit" };
  }

  if (product.category === "Shoes") {
    if (sizeProfile.compatibleShoeSizes.includes(s)) {
      return { score: 1.0, exact: true, acceptable: true, note: `Proportional shoe size (${product.size})` };
    }
    return { score: 0.72, exact: false, acceptable: true, note: `Footwear size ${product.size}` };
  }

  if (["Trousers", "Jeans"].includes(product.category)) {
    if (s === sizeProfile.primaryWaistSize) {
      return { score: 1.0, exact: true, acceptable: true, note: `Exact ${product.size} waist fit` };
    }
    if (sizeProfile.compatibleWaistSizes.includes(s)) {
      return { score: 0.84, exact: false, acceptable: true, note: `Comfortable ${product.size} fit` };
    }
    return { score: 0.28, exact: false, acceptable: false, note: `Size ${product.size}` };
  }

  if (s === sizeProfile.primaryTopSize) {
    return { score: 1.0, exact: true, acceptable: true, note: `Exact size ${product.size} for your build` };
  }
  if (sizeProfile.compatibleTopSizes.includes(s)) {
    return { score: 0.83, exact: false, acceptable: true, note: `Easy layered fit (${product.size})` };
  }
  return { score: 0.28, exact: false, acceptable: false, note: `Size ${product.size}` };
}

/**
 * Style-Vibe Specific Outfit Blueprints!
 * Ensures Streetwear picks tees/hoodies/denim/sneakers, Smart-Casual picks button-downs/trousers/blazers/loafers,
 * and Elevated Chic picks kurtas/dresses/silk/waistcoats/heels/dress-shoes!
 */
function getBlueprintSlotsForVibe(gender, targetVibe) {
  if (gender === "Women") {
    if (targetVibe === "Elevated Chic") {
      return [
        { slot: "Statement Dress / Silk Top", categories: ["Dresses", "Shirts"] },
        { slot: "Tailored Bottom", categories: ["Trousers"], skipIfAnchorCategory: "Dresses" },
        { slot: "Evening Coat / Jacket", categories: ["Jackets"] },
        { slot: "Heels / Dress Footwear", categories: ["Shoes"] },
        { slot: "Bag / Accessory", categories: ["Accessories"] }
      ];
    }
    if (targetVibe === "Smart-Casual") {
      return [
        { slot: "Tailored Blouse / Shirt", categories: ["Shirts"] },
        { slot: "High-Rise Trousers / Denim", categories: ["Trousers", "Jeans"] },
        { slot: "Blazer / Trench", categories: ["Jackets"] },
        { slot: "Footwear", categories: ["Shoes"] },
        { slot: "Leather Bag / Accessory", categories: ["Accessories"] }
      ];
    }
    if (targetVibe === "Streetwear") {
      return [
        { slot: "Fitted / Graphic Top", categories: ["T-shirts", "Shirts"] },
        { slot: "Relaxed / Mom Denim", categories: ["Jeans", "Trousers"] },
        { slot: "Street Layer", categories: ["Jackets"] },
        { slot: "Sneakers", categories: ["Shoes"] },
        { slot: "Accessory", categories: ["Accessories"] }
      ];
    }
    // Casual
    return [
      { slot: "Everyday Top / Dress", categories: ["T-shirts", "Shirts", "Dresses"] },
      { slot: "Denim / Trousers", categories: ["Jeans", "Trousers"], skipIfAnchorCategory: "Dresses" },
      { slot: "Cardigan / Light Layer", categories: ["Jackets"] },
      { slot: "Everyday Footwear", categories: ["Shoes"] },
      { slot: "Accessory", categories: ["Accessories"] }
    ];
  }

  // Men's Blueprints
  if (targetVibe === "Streetwear") {
    return [
      { slot: "Streetwear Tee / Overshirt", categories: ["T-shirts", "Shirts"] },
      { slot: "Denim / Utility Trousers", categories: ["Jeans", "Trousers"] },
      { slot: "Trucker / Moto / Hoodie Layer", categories: ["Jackets"] },
      { slot: "Sneakers", categories: ["Shoes"] },
      { slot: "Cap / Shades / Duffle", categories: ["Accessories"] }
    ];
  }
  if (targetVibe === "Elevated Chic") {
    return [
      { slot: "Kurta / Linen Dress Shirt", categories: ["Shirts"] },
      { slot: "Tailored Trousers", categories: ["Trousers"] },
      { slot: "Waistcoat / Overcoat / Suede Layer", categories: ["Jackets"] },
      { slot: "Dress Loafers / Peshawari", categories: ["Shoes"] },
      { slot: "Timepiece / Leather Accessory", categories: ["Accessories"] }
    ];
  }
  if (targetVibe === "Smart-Casual") {
    return [
      { slot: "Oxford / Linen / Polo Shirt", categories: ["Shirts"] },
      { slot: "Pleated / Chino Trousers", categories: ["Trousers", "Jeans"] },
      { slot: "Blazer / Overcoat / Field Jacket", categories: ["Jackets"] },
      { slot: "Loafers / Brogue Boots", categories: ["Shoes"] },
      { slot: "Belt / Watch", categories: ["Accessories"] }
    ];
  }
  // Casual
  return [
    { slot: "Casual Tee / Henley / Shirt", categories: ["T-shirts", "Shirts"] },
    { slot: "Jeans / Chinos", categories: ["Jeans", "Trousers"] },
    { slot: "Casual Jacket", categories: ["Jackets"] },
    { slot: "Everyday Sneakers / Boots", categories: ["Shoes"] },
    { slot: "Accessory", categories: ["Accessories"] }
  ];
}

function scoreItemForTargetVibe(item, targetVibe, paletteInfo, sizeProfile, bodyInfo, gender) {
  const { product, styleMeta, colorFamily, colorLabel } = item;
  const sizeEval = evaluateSizeMatch(product, sizeProfile);

  // 1. Style & Formality Alignment (Strict!)
  const bounds = VIBE_TARGET_FORMALITY[targetVibe] || VIBE_TARGET_FORMALITY["Smart-Casual"];
  const hasExactVibeTag = styleMeta.vibes.includes(targetVibe);
  const formalityDist = Math.abs(styleMeta.formality - bounds.center);
  const outsideFormalityBounds =
    styleMeta.formality < bounds.min || styleMeta.formality > bounds.max;

  let styleAlignment = hasExactVibeTag ? 1.0 : Math.max(0.25, 0.85 - formalityDist * 0.28);
  if (outsideFormalityBounds && !hasExactVibeTag) {
    styleAlignment *= 0.45; // Heavily suppress clashing formality (e.g. Baseball Cap or Hoodie in Elevated Chic)
  }

  // 2. Body-Type Silhouette Fit
  const corpus = `${product.title} ${product.description}`.toLowerCase();
  const posHits = bodyInfo.positive.filter((kw) => corpus.includes(kw));
  const negHits = bodyInfo.negative.filter((kw) => corpus.includes(kw));
  const silhouetteScore = Math.max(
    0.4,
    Math.min(1.0, 0.76 + posHits.length * 0.1 - negHits.length * 0.22)
  );

  // 3. Skin-Tone Color Harmony (Crucial on Tops/Dresses/Jackets near face; neutral bottoms always welcome)
  const nearFace = ["Shirts", "T-shirts", "Dresses", "Jackets"].includes(product.category);
  const rawPaletteWeight = paletteInfo.weights[colorFamily] ?? 0.85;
  const skinColorScore = nearFace
    ? rawPaletteWeight
    : ["neutral-light", "neutral-dark", "cool-blue", "earth-warm"].includes(colorFamily)
    ? Math.max(rawPaletteWeight, 0.92)
    : rawPaletteWeight;

  const exactGenderBonus = product.gender === gender ? 0.04 : 0;

  // Weighted Total: 32% Style Vibe + 30% Size Fit + 24% Skin-Tone Color + 14% Body Silhouette
  const totalScore = Math.min(
    0.99,
    styleAlignment * 0.32 +
      sizeEval.score * 0.3 +
      skinColorScore * 0.24 +
      silhouetteScore * 0.14 +
      exactGenderBonus
  );

  const matchPct = Math.round(Math.max(76, Math.min(98, totalScore * 100)));

  const cutPhrase =
    posHits.length > 0
      ? `${posHits[0]} cut suits a ${bodyInfo.label.toLowerCase()} frame`
      : `clean ${targetVibe.toLowerCase()} proportion`;

  const colorPhrase = nearFace
    ? `${colorLabel.toLowerCase()} flatters ${paletteInfo.label.toLowerCase()}`
    : `versatile ${colorLabel.toLowerCase()} anchor`;

  return {
    ...item,
    vibeScore: totalScore,
    styleAlignment,
    hasExactVibeTag,
    outsideFormalityBounds,
    matchScore: matchPct,
    sizeExact: sizeEval.exact,
    sizeAcceptable: sizeEval.acceptable,
    whyItFitsYou: `${sizeEval.note} • ${colorPhrase} • ${cutPhrase}.`
  };
}

function buildOutfitForVibe({
  targetVibe,
  baseItems,
  paletteInfo,
  sizeProfile,
  bodyInfo,
  gender,
  excludedIds = new Set()
}) {
  const slots = getBlueprintSlotsForVibe(gender, targetVibe);
  const scoredForVibe = baseItems
    .map((it) => scoreItemForTargetVibe(it, targetVibe, paletteInfo, sizeProfile, bodyInfo, gender))
    .sort((a, b) => b.vibeScore - a.vibeScore);

  const chosen = [];
  const usedIds = new Set();
  const usedClothingColors = [];
  let anchorItem = null;

  for (let idx = 0; idx < slots.length; idx++) {
    const slotDef = slots[idx];
    if (
      slotDef.skipIfAnchorCategory &&
      anchorItem &&
      anchorItem.product.category === slotDef.skipIfAnchorCategory
    ) {
      continue;
    }

    let pool = scoredForVibe.filter(
      (it) =>
        slotDef.categories.includes(it.product.category) &&
        !usedIds.has(it.product.id) &&
        !excludedIds.has(it.product.id)
    );

    // Fallback without excludedIds only if slot would otherwise be empty
    if (pool.length === 0) {
      pool = scoredForVibe.filter(
        (it) => slotDef.categories.includes(it.product.category) && !usedIds.has(it.product.id)
      );
    }
    if (pool.length === 0) continue;

    // 1. Strictly prefer items that match the target vibe / formality bounds if any exist!
    const styleMatchedPool = pool.filter(
      (it) => it.hasExactVibeTag || !it.outsideFormalityBounds
    );
    if (styleMatchedPool.length > 0) {
      pool = styleMatchedPool;
    }

    // 2. Strongly prefer items in the user's exact or compatible size if in stock!
    const sizeMatchedPool = pool.filter((it) => it.sizeAcceptable);
    if (sizeMatchedPool.length > 0) {
      pool = sizeMatchedPool;
    }

    let best = pool[0];
    let bestComposite = -1;

    for (const cand of pool) {
      let composite = cand.vibeScore;

      if (anchorItem) {
        // Enforce cross-slot color contrast (hero color + neutral anchor instead of head-to-toe monochrome)
        const prevColors =
          usedClothingColors.length > 0 ? usedClothingColors : [anchorItem.colorFamily];
        const colorHarmony =
          prevColors.reduce(
            (sum, prevCol) => sum + (PAIRWISE_COLOR_BALANCE[prevCol]?.[cand.colorFamily] ?? 0.88),
            0
          ) / prevColors.length;

        // Formality closeness to anchor piece (max 1.3 gap)
        const formalityGap = Math.abs(anchorItem.styleMeta.formality - cand.styleMeta.formality);
        const formalityCohesion = Math.max(0.45, 1.0 - formalityGap * 0.22);

        composite = cand.vibeScore * 0.56 + colorHarmony * 0.26 + formalityCohesion * 0.18;
      }

      if (composite > bestComposite) {
        bestComposite = composite;
        best = cand;
      }
    }

    usedIds.add(best.product.id);
    if (!["Shoes", "Accessories"].includes(best.product.category)) {
      usedClothingColors.push(best.colorFamily);
    }
    if (!anchorItem) {
      anchorItem = best;
    }

    const displayPct = Math.round(
      Math.max(82, Math.min(98, (anchorItem === best ? best.vibeScore : bestComposite) * 100))
    );

    chosen.push({
      slot: slotDef.slot,
      matchScore: displayPct,
      colorLabel: best.colorLabel,
      styleTag: targetVibe,
      sizeExact: best.sizeExact,
      whyItFitsYou: best.whyItFitsYou,
      product: best.product
    });
  }

  return {
    vibe: targetVibe,
    items: chosen,
    usedIds,
    totalPrice: chosen.reduce((s, it) => s + (Number(it.product.price) || 0), 0)
  };
}

/**
 * Generates personalized outfit & wardrobe suggestions for a user's body weight, height,
 * body type, skin tone, gender, and preferred style vibe.
 */
export function generatePersonalStyleRecommendations(profile = {}, availableProducts = []) {
  const gender = ["Men", "Women"].includes(profile.gender) ? profile.gender : "Men";
  const heightCm = Math.min(215, Math.max(140, Number(profile.heightCm) || 172));
  const weightKg = Math.min(165, Math.max(38, Number(profile.weightKg) || 70));
  const bodyType = VALID_BODY_TYPES.includes(profile.bodyType) ? profile.bodyType : "Regular";
  const skinTone = VALID_SKIN_TONES.includes(profile.skinTone)
    ? profile.skinTone
    : "Wheatish-Warm";
  const requestedOccasion =
    profile.occasion &&
    ["Casual", "Smart-Casual", "Streetwear", "Elevated Chic"].includes(profile.occasion)
      ? profile.occasion
      : null;

  const sizeProfile = estimateUserSizes({ gender, heightCm, weightKg, bodyType });
  const paletteInfo = SKIN_TONE_PALETTES[skinTone];
  const bodyInfo = { ...BODY_TYPE_TRAITS[bodyType], label: bodyType };

  // 1. Pre-classify all eligible gender-safe apparel items
  const baseItems = availableProducts
    .map((p) => (typeof p.toJSON === "function" ? p.toJSON() : p))
    .filter(
      (p) =>
        p.status === "available" &&
        Number(p.quantity) > 0 &&
        !NON_APPAREL_CATEGORIES.includes(p.category) &&
        isGenderCompatible(gender, p, gender)
    )
    .map((product) => {
      const heuristic = extractGarmentFeatures(product);
      const styleMeta = classifyGarmentStyle(product);
      return {
        product,
        styleMeta,
        colorFamily: product.aiMetadata?.colorFamily || heuristic.colorFamily,
        colorLabel: product.aiMetadata?.colorLabel || heuristic.colorLabel
      };
    });

  // 2. Determine Primary Vibe & Secondary Contrast Vibe
  const primaryVibe = requestedOccasion || "Smart-Casual";
  const secondaryVibe = requestedOccasion
    ? requestedOccasion // When user asks for e.g. Streetwear, Look 2 is ALSO a fresh Streetwear outfit!
    : gender === "Women"
    ? "Elevated Chic"
    : "Casual";

  const look1 = buildOutfitForVibe({
    targetVibe: primaryVibe,
    baseItems,
    paletteInfo,
    sizeProfile,
    bodyInfo,
    gender
  });

  // Exclude Look 1's main garments so Look 2 is genuinely fresh and distinct!
  const look1GarmentIds = new Set(look1.items.map((it) => it.product.id));

  const look2 = buildOutfitForVibe({
    targetVibe: secondaryVibe,
    baseItems,
    paletteInfo,
    sizeProfile,
    bodyInfo,
    gender,
    excludedIds: look1GarmentIds
  });

  // 3. Rank additional individual pieces matching their requested vibe (or primary vibe)
  const usedInOutfits = new Set([...look1.usedIds, ...look2.usedIds]);
  const rankedRemainder = baseItems
    .filter((it) => !usedInOutfits.has(it.product.id))
    .map((it) => scoreItemForTargetVibe(it, primaryVibe, paletteInfo, sizeProfile, bodyInfo, gender))
    .filter((it) => (requestedOccasion ? it.hasExactVibeTag || !it.outsideFormalityBounds : true))
    .sort((a, b) => b.vibeScore - a.vibeScore);

  const fittingFirst = [
    ...rankedRemainder.filter((it) => it.sizeAcceptable),
    ...rankedRemainder.filter((it) => !it.sizeAcceptable)
  ].slice(0, 8);

  const moreForYou = fittingFirst.map((item) => ({
    matchScore: item.matchScore,
    colorLabel: item.colorLabel,
    styleTag: item.styleMeta.primaryVibe,
    sizeExact: item.sizeExact,
    whyItFitsYou: item.whyItFitsYou,
    product: item.product
  }));

  return {
    profileSummary: {
      gender,
      heightCm,
      weightKg,
      bodyType,
      skinTone,
      skinToneLabel: paletteInfo.label,
      recommendedTopSize: sizeProfile.primaryTopSize,
      recommendedWaistSize: sizeProfile.primaryWaistSize,
      recommendedShoeSize: sizeProfile.compatibleShoeSizes[1] || sizeProfile.compatibleShoeSizes[0],
      flatteringColors: paletteInfo.bestColors,
      stylingTip: bodyInfo.tip
    },
    curatedOutfit: look1.items,
    outfitSummary: {
      title: requestedOccasion
        ? `Look 1 — ${primaryVibe} Signature Look`
        : `Look 1 — ${primaryVibe} Tailored Look`,
      pieceCount: look1.items.length,
      totalPrice: look1.totalPrice
    },
    alternativeOutfit: look2.items,
    alternativeOutfitSummary: {
      title: requestedOccasion
        ? `Look 2 — ${secondaryVibe} Alternative Look`
        : `Look 2 — ${secondaryVibe} Contrast Look`,
      pieceCount: look2.items.length,
      totalPrice: look2.totalPrice
    },
    moreForYou
  };
}
