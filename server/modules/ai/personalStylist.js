// Upgraded Personal Body, Fit & Skin-Tone Stylist Engine v2
// Improvements:
// 1. Precise Size Matching (Tops XS-XL, Waist 26-36, EU Shoe Sizes 37-44) — heavily penalizes wrong sizes
// 2. Face-Proximity Skin-Tone Weighting — prioritizes flattering skin-tone colors on Tops/Dresses/Jackets near the face
// 3. Cross-Slot Outfit Color Contrast — prevents monochrome "all-green / all-blue" outfits by pairing Hero colors with Neutral anchors
// 4. Formality & Style Cohesion Matrix — never mixes formal tailoring with distressed gym/graphic pieces
// 5. Generates BOTH a Primary Signature Look (`curatedOutfit`) AND a distinct Alternative Look (`alternativeOutfit`)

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

const SKIN_TONE_PALETTES = {
  "Fair-Cool": {
    label: "Fair / Cool Undertone",
    bestColors: ["Navy & Indigo Blue", "Charcoal & Slate", "Emerald & Berry Rose", "Crisp Optic White"],
    avoidNote: "High-contrast cool blues, charcoal, emerald, and berry tones prevent washout.",
    weights: {
      "cool-blue": 0.99,
      "neutral-dark": 0.96,
      accent: 0.96,
      "earth-green": 0.91,
      "neutral-light": 0.89,
      "earth-warm": 0.78
    }
  },
  "Light-Neutral": {
    label: "Light / Neutral Undertone",
    bestColors: ["Soft Ecru & Bone", "Classic Chambray Blue", "Botanical Sage", "Warm Camel"],
    avoidNote: "Balanced mid-tone blues, sage greens, and soft warm neutrals highlight natural warmth.",
    weights: {
      "cool-blue": 0.96,
      "earth-green": 0.96,
      "neutral-light": 0.95,
      "earth-warm": 0.93,
      "neutral-dark": 0.91,
      accent: 0.9
    }
  },
  "Wheatish-Warm": {
    label: "Wheatish / Warm Undertone",
    bestColors: ["Olive & Forest Green", "Bone & Ivory Cream", "Camel & Terracotta", "Deep Indigo"],
    avoidNote: "Rich earthy olives, warm ivory/bone, saddle camel, and deep indigo bring out golden undertones.",
    weights: {
      "earth-green": 0.99,
      "neutral-light": 0.98,
      "earth-warm": 0.97,
      "cool-blue": 0.93,
      accent: 0.92,
      "neutral-dark": 0.87
    }
  },
  "Olive-Tan": {
    label: "Olive / Sun-Kissed Tan",
    bestColors: ["Crisp Cream & Ivory", "Terracotta & Saddle Tan", "Sage & Emerald", "Charcoal"],
    avoidNote: "Light ivory/ecru contrasts beautifully with olive skin alongside warm camel and botanical green.",
    weights: {
      "neutral-light": 0.99,
      "earth-warm": 0.97,
      "earth-green": 0.95,
      accent: 0.92,
      "neutral-dark": 0.91,
      "cool-blue": 0.89
    }
  },
  "Deep-Rich": {
    label: "Deep / Rich Undertone",
    bestColors: ["Champagne & Warm White", "Camel & Honey Gold", "Emerald Green", "Burgundy & Cobalt"],
    avoidNote: "Luminous creams, champagne, rich camel, emerald, and jewel accents create striking contrast.",
    weights: {
      "neutral-light": 0.99,
      "earth-warm": 0.98,
      "earth-green": 0.97,
      accent: 0.96,
      "cool-blue": 0.91,
      "neutral-dark": 0.84
    }
  }
};

const BODY_TYPE_TRAITS = {
  Slim: {
    tip: "Structured shoulders, heavyweight cottons, pleated or corduroy textures, and layered jackets add balanced visual dimension.",
    positiveKeywords: [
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
      "double-breasted",
      "pocket",
      "layered"
    ],
    avoidKeywords: ["ultra-skinny"]
  },
  Athletic: {
    tip: "Relaxed-tapered trousers, breathable camp-collar or Oxford shirts, and unstructured blazers drape cleanly over broader shoulders.",
    positiveKeywords: [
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
      "henley"
    ],
    avoidKeywords: ["tight"]
  },
  Regular: {
    tip: "Classic tailored proportions, straight-leg denim, crisp button-downs, and mid-weight outerwear highlight balanced symmetry.",
    positiveKeywords: [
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
    avoidKeywords: []
  },
  Curvy: {
    tip: "Waist-defining wrap silhouettes, high-rise wide-leg bottoms, V-neck drapes, and belted coats flatter natural curves.",
    positiveKeywords: [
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
      "a-line"
    ],
    avoidKeywords: ["boxy"]
  },
  Broad: {
    tip: "Vertical lines, straight-leg dark trousers, open structured overshirts or blazers, and breathable linen/wool fabrics streamline your frame.",
    positiveKeywords: [
      "relaxed",
      "overshirt",
      "blazer",
      "straight",
      "wool",
      "linen",
      "charcoal",
      "navy",
      "pleated",
      "kurta",
      "waistcoat",
      "open"
    ],
    avoidKeywords: ["cropped", "fitted", "skinny"]
  }
};

// Style compatibility matrix prevents mixing e.g. Evening Silk / Tailored Blazer with Graphic Rock Tees
const STYLE_COMPATIBILITY = {
  Casual: { Casual: 1.0, "Smart-Casual": 0.9, Streetwear: 0.92, "Elevated Chic": 0.72 },
  "Smart-Casual": { "Smart-Casual": 1.0, Casual: 0.88, "Elevated Chic": 0.92, Streetwear: 0.65 },
  Streetwear: { Streetwear: 1.0, Casual: 0.93, "Smart-Casual": 0.68, "Elevated Chic": 0.58 },
  "Elevated Chic": { "Elevated Chic": 1.0, "Smart-Casual": 0.93, Casual: 0.74, Streetwear: 0.55 }
};

// Cross-slot color coordination: rewards pairing rich colors with clean neutrals instead of repeating loud colors
const PAIRWISE_COLOR_BALANCE = {
  "neutral-light": { "neutral-dark": 1.0, "cool-blue": 0.99, "earth-green": 0.98, "earth-warm": 0.97, accent: 0.96, "neutral-light": 0.84 },
  "neutral-dark": { "neutral-light": 1.0, "cool-blue": 0.93, "earth-warm": 0.95, "earth-green": 0.91, accent: 0.94, "neutral-dark": 0.85 },
  "cool-blue": { "neutral-light": 1.0, "earth-warm": 0.97, "neutral-dark": 0.93, "earth-green": 0.84, accent: 0.82, "cool-blue": 0.72 },
  "earth-green": { "neutral-light": 0.99, "earth-warm": 0.96, "neutral-dark": 0.92, "cool-blue": 0.86, accent: 0.78, "earth-green": 0.68 },
  "earth-warm": { "neutral-light": 0.98, "cool-blue": 0.97, "earth-green": 0.95, "neutral-dark": 0.94, accent: 0.86, "earth-warm": 0.76 },
  accent: { "neutral-light": 0.98, "neutral-dark": 0.96, "earth-warm": 0.89, "cool-blue": 0.83, "earth-green": 0.76, accent: 0.62 }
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

  // Estimate shoe range from height & gender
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

  // Men / Unisex sizing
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

function dotCosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0.72;
  }
  let dot = 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    ma += a[i] * a[i];
    mb += b[i] * b[i];
  }
  if (ma === 0 || mb === 0) return 0.72;
  return dot / (Math.sqrt(ma) * Math.sqrt(mb));
}

function evaluateSizeMatch(product, sizeProfile) {
  const s = String(product.size || "").trim().toUpperCase();

  if (product.category === "Accessories" || s === "ONE SIZE") {
    return { score: 0.96, exact: true, acceptable: true, note: "Universal fit" };
  }

  if (product.category === "Shoes") {
    if (sizeProfile.compatibleShoeSizes.includes(s)) {
      return { score: 0.98, exact: true, acceptable: true, note: `Proportional shoe size (${product.size})` };
    }
    return { score: 0.74, exact: false, acceptable: true, note: `Footwear size ${product.size}` };
  }

  if (["Trousers", "Jeans"].includes(product.category)) {
    if (s === sizeProfile.primaryWaistSize) {
      return { score: 1.0, exact: true, acceptable: true, note: `Exact ${product.size} waist fit` };
    }
    if (sizeProfile.compatibleWaistSizes.includes(s)) {
      return { score: 0.88, exact: false, acceptable: true, note: `Comfortable ${product.size} fit` };
    }
    return { score: 0.42, exact: false, acceptable: false, note: `Size ${product.size}` };
  }

  // Shirts, T-shirts, Jackets, Dresses
  if (s === sizeProfile.primaryTopSize) {
    return { score: 1.0, exact: true, acceptable: true, note: `Exact size ${product.size} for your build` };
  }
  if (sizeProfile.compatibleTopSizes.includes(s)) {
    return { score: 0.87, exact: false, acceptable: true, note: `Easy layered fit (${product.size})` };
  }
  return { score: 0.42, exact: false, acceptable: false, note: `Size ${product.size}` };
}

/**
 * Assembles one cohesive head-to-toe outfit look from scored candidates,
 * enforcing cross-slot color balance, style harmony, and size accuracy.
 */
function assembleCohesiveOutfit({
  outfitSlots,
  scoredItems,
  excludedAnchorIds = new Set(),
  preferredVibe = null
}) {
  const chosenOutfit = [];
  const usedIds = new Set();
  const usedColorsOnClothing = [];
  let anchorItem = null;

  for (let idx = 0; idx < outfitSlots.length; idx++) {
    const slotDef = outfitSlots[idx];
    if (
      slotDef.skipIfAnchorCategory &&
      anchorItem &&
      anchorItem.product.category === slotDef.skipIfAnchorCategory
    ) {
      continue;
    }

    let pool = scoredItems.filter(
      (it) =>
        slotDef.categories.includes(it.product.category) &&
        !usedIds.has(it.product.id) &&
        !(idx === 0 && excludedAnchorIds.has(it.product.id))
    );

    if (pool.length === 0) continue;

    // Strongly prefer items whose size is acceptable for the user if available
    const fittingPool = pool.filter((it) => it.sizeAcceptable);
    if (fittingPool.length > 0) {
      pool = fittingPool;
    }

    let bestCandidate = pool[0];
    let bestComposite = -1;

    for (const cand of pool) {
      let score = cand.personalScore;

      // Boost matching preferred vibe if specified
      if (preferredVibe && cand.dominantStyle.toLowerCase() === preferredVibe.toLowerCase()) {
        score += 0.08;
      }

      if (anchorItem) {
        // 1. Cross-slot color balance (prevents repeating loud colors across Top + Bottom + Jacket)
        const prevColors = usedColorsOnClothing.length > 0 ? usedColorsOnClothing : [anchorItem.colorFamily];
        const avgColorBalance =
          prevColors.reduce(
            (acc, prevCol) => acc + (PAIRWISE_COLOR_BALANCE[prevCol]?.[cand.colorFamily] ?? 0.88),
            0
          ) / prevColors.length;

        // 2. Style/formality cohesion with anchor piece
        const styleCohesion =
          STYLE_COMPATIBILITY[anchorItem.dominantStyle]?.[cand.dominantStyle] ?? 0.82;

        // 3. Visual vector compatibility from precomputed 64-D embeddings
        const qVec = anchorItem.product.aiMetadata?.queryEmbedding;
        const kVec = cand.product.aiMetadata?.keyEmbedding;
        const visualVecSim = qVec?.length && kVec?.length ? (dotCosine(qVec, kVec) + 1) / 2 : 0.82;

        score =
          cand.personalScore * 0.46 +
          avgColorBalance * 0.24 +
          styleCohesion * 0.18 +
          visualVecSim * 0.12;
      }

      if (score > bestComposite) {
        bestComposite = score;
        bestCandidate = cand;
      }
    }

    usedIds.add(bestCandidate.product.id);
    if (!["Shoes", "Accessories"].includes(bestCandidate.product.category)) {
      usedColorsOnClothing.push(bestCandidate.colorFamily);
    }
    if (!anchorItem) {
      anchorItem = bestCandidate;
    }

    const finalMatchPct = Math.round(
      Math.max(80, Math.min(98, (anchorItem === bestCandidate ? bestCandidate.personalScore : bestComposite) * 100))
    );

    chosenOutfit.push({
      slot: slotDef.slot,
      matchScore: finalMatchPct,
      colorLabel: bestCandidate.colorLabel,
      styleTag: bestCandidate.dominantStyle,
      sizeExact: bestCandidate.sizeExact,
      whyItFitsYou: bestCandidate.whyItFitsYou,
      product: bestCandidate.product
    });
  }

  return {
    items: chosenOutfit,
    usedIds,
    anchorId: anchorItem?.product?.id || null,
    anchorStyle: anchorItem?.dominantStyle || "Smart-Casual",
    totalPrice: chosenOutfit.reduce((s, it) => s + (Number(it.product.price) || 0), 0)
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
  const occasion = profile.occasion && profile.occasion !== "All" ? profile.occasion : null;

  const sizeProfile = estimateUserSizes({ gender, heightCm, weightKg, bodyType });
  const paletteInfo = SKIN_TONE_PALETTES[skinTone];
  const bodyInfo = BODY_TYPE_TRAITS[bodyType];

  // 1. Filter to in-stock, strictly gender-compatible apparel items
  const eligible = availableProducts
    .map((p) => (typeof p.toJSON === "function" ? p.toJSON() : p))
    .filter(
      (p) =>
        p.status === "available" &&
        Number(p.quantity) > 0 &&
        !NON_APPAREL_CATEGORIES.includes(p.category) &&
        isGenderCompatible(gender, p, gender)
    );

  // 2. Score every eligible garment for this user's body, size, skin tone & occasion
  const scoredItems = eligible.map((product) => {
    const heuristic = extractGarmentFeatures(product);
    const colorFamily = product.aiMetadata?.colorFamily || heuristic.colorFamily;
    const colorLabel = product.aiMetadata?.colorLabel || heuristic.colorLabel;
    const dominantStyle = product.aiMetadata?.dominantStyle || heuristic.dominantStyle;

    // A) Size & Body Silhouette Score
    const sizeEval = evaluateSizeMatch(product, sizeProfile);
    const corpus = `${product.title} ${product.description}`.toLowerCase();
    const matchedPos = bodyInfo.positiveKeywords.filter((kw) => corpus.includes(kw));
    const matchedNeg = bodyInfo.avoidKeywords.filter((kw) => corpus.includes(kw));
    const silhouetteScore = Math.max(
      0.55,
      Math.min(1.0, 0.78 + matchedPos.length * 0.08 - matchedNeg.length * 0.14)
    );

    // B) Skin-Tone Color Harmony (weighted more heavily on Tops/Dresses/Jackets near the face!)
    const nearFace = ["Shirts", "T-shirts", "Dresses", "Jackets"].includes(product.category);
    const rawSkinColorScore = paletteInfo.weights[colorFamily] ?? 0.88;
    const skinColorScore = nearFace
      ? rawSkinColorScore
      : Math.max(rawSkinColorScore, 0.9); // Neutral bottoms/shoes work across all skin tones

    // C) Occasion / Vibe Match
    const occasionScore = !occasion
      ? 0.91
      : dominantStyle.toLowerCase() === occasion.toLowerCase()
      ? 1.0
      : STYLE_COMPATIBILITY[occasion]?.[dominantStyle] ?? 0.74;

    const exactGenderBonus = product.gender === gender ? 0.035 : 0;

    const totalPersonalScore = Math.min(
      0.99,
      sizeEval.score * 0.34 +
        silhouetteScore * 0.18 +
        skinColorScore * 0.28 +
        occasionScore * 0.2 +
        exactGenderBonus
    );

    const matchPercent = Math.round(Math.max(78, Math.min(98, totalPersonalScore * 100)));

    const cutReason =
      matchedPos.length > 0
        ? `${matchedPos[0]} cut flatters a ${bodyType.toLowerCase()} frame`
        : `${dominantStyle.toLowerCase()} drape suits your build`;

    const colorReason = nearFace
      ? `${colorLabel.toLowerCase()} complements ${paletteInfo.label.toLowerCase()}`
      : `versatile ${colorLabel.toLowerCase()} anchor`;

    return {
      product,
      personalScore: totalPersonalScore,
      matchScore: matchPercent,
      colorFamily,
      colorLabel,
      dominantStyle,
      sizeExact: sizeEval.exact,
      sizeAcceptable: sizeEval.acceptable,
      whyItFitsYou: `${sizeEval.note} • ${colorReason} • ${cutReason}.`
    };
  });

  scoredItems.sort((a, b) => b.personalScore - a.personalScore);

  // 3. Define gender-appropriate outfit blueprints
  const primarySlots =
    gender === "Women"
      ? [
          { slot: "Hero Dress / Top", categories: ["Dresses", "Shirts", "T-shirts"] },
          { slot: "Bottom", categories: ["Jeans", "Trousers"], skipIfAnchorCategory: "Dresses" },
          { slot: "Outerwear Layer", categories: ["Jackets"] },
          { slot: "Footwear", categories: ["Shoes"] },
          { slot: "Finishing Bag / Accessory", categories: ["Accessories"] }
        ]
      : [
          { slot: "Hero Shirt / Top", categories: ["Shirts", "T-shirts"] },
          { slot: "Trousers / Denim", categories: ["Trousers", "Jeans"] },
          { slot: "Outerwear Layer", categories: ["Jackets"] },
          { slot: "Footwear", categories: ["Shoes"] },
          { slot: "Finishing Accessory", categories: ["Accessories"] }
        ];

  const altSlots =
    gender === "Women"
      ? [
          { slot: "Top / Blouse", categories: ["Shirts", "T-shirts"] },
          { slot: "Trousers / Denim", categories: ["Trousers", "Jeans"] },
          { slot: "Layering Piece", categories: ["Jackets"] },
          { slot: "Footwear", categories: ["Shoes"] },
          { slot: "Accessory", categories: ["Accessories"] }
        ]
      : [
          { slot: "Alternative Top", categories: ["T-shirts", "Shirts"] },
          { slot: "Alternative Bottom", categories: ["Jeans", "Trousers"] },
          { slot: "Layering Jacket", categories: ["Jackets"] },
          { slot: "Footwear", categories: ["Shoes"] },
          { slot: "Accessory", categories: ["Accessories"] }
        ];

  // Assemble Look 1 (Primary Signature Outfit)
  const look1 = assembleCohesiveOutfit({
    outfitSlots: primarySlots,
    scoredItems,
    preferredVibe: occasion
  });

  // Assemble Look 2 (Distinct Alternative Outfit avoiding Look 1's clothing items!)
  const excludedForLook2 = new Set(
    look1.items
      .filter((it) => !["Shoes", "Accessories"].includes(it.product.category))
      .map((it) => it.product.id)
  );
  const altVibe =
    occasion ||
    (look1.anchorStyle === "Smart-Casual" ? "Casual" : "Smart-Casual");

  const look2 = assembleCohesiveOutfit({
    outfitSlots: altSlots,
    scoredItems: scoredItems.filter((it) => !excludedForLook2.has(it.product.id)),
    excludedAnchorIds: excludedForLook2,
    preferredVibe: altVibe
  });

  const combinedUsedIds = new Set([...look1.usedIds, ...look2.usedIds]);

  const moreForYou = scoredItems
    .filter((item) => !combinedUsedIds.has(item.product.id) && item.sizeAcceptable)
    .concat(
      scoredItems.filter((item) => !combinedUsedIds.has(item.product.id) && !item.sizeAcceptable)
    )
    .slice(0, 8)
    .map((item) => ({
      matchScore: item.matchScore,
      colorLabel: item.colorLabel,
      styleTag: item.dominantStyle,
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
      colorAdvice: paletteInfo.avoidNote,
      recommendedTopSize: sizeProfile.primaryTopSize,
      recommendedWaistSize: sizeProfile.primaryWaistSize,
      recommendedShoeSize: sizeProfile.compatibleShoeSizes[1] || sizeProfile.compatibleShoeSizes[0],
      flatteringColors: paletteInfo.bestColors,
      stylingTip: bodyInfo.tip
    },
    curatedOutfit: look1.items,
    outfitSummary: {
      title: `Look 1 — ${look1.anchorStyle} Signature Outfit`,
      pieceCount: look1.items.length,
      totalPrice: look1.totalPrice
    },
    alternativeOutfit: look2.items,
    alternativeOutfitSummary: {
      title: `Look 2 — ${look2.anchorStyle} Contrast Outfit`,
      pieceCount: look2.items.length,
      totalPrice: look2.totalPrice
    },
    moreForYou
  };
}
