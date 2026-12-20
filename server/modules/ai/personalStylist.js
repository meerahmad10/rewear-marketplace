// Personal Body, Fit & Skin-Tone Stylist Engine
// Combines:
// 1. Anthropometric Size Estimation (Height + Weight + Body Type -> Top & Waist Size)
// 2. Seasonal Skin-Tone Color Harmony Matrix
// 3. Body-Type Silhouette & Fabric Drape Scoring
// 4. Strict Gender Filtering + Cohesive Head-to-Toe Outfit Assembly using stored visual vectors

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
    bestColors: ["Indigo & Classic Blue", "Charcoal & Slate", "Emerald & Berry Accents", "Crisp White"],
    weights: {
      "cool-blue": 0.99,
      "neutral-dark": 0.96,
      accent: 0.95,
      "neutral-light": 0.91,
      "earth-green": 0.88,
      "earth-warm": 0.8
    }
  },
  "Light-Neutral": {
    label: "Light / Neutral Undertone",
    bestColors: ["Soft Bone & Ecru", "Classic Indigo", "Botanical Sage", "Warm Camel"],
    weights: {
      "cool-blue": 0.96,
      "earth-green": 0.95,
      "neutral-light": 0.95,
      "earth-warm": 0.93,
      "neutral-dark": 0.91,
      accent: 0.89
    }
  },
  "Wheatish-Warm": {
    label: "Wheatish / Warm Undertone",
    bestColors: ["Olive & Emerald Green", "Bone & Ivory Cream", "Camel & Saddle Tan", "Deep Navy"],
    weights: {
      "earth-green": 0.99,
      "neutral-light": 0.98,
      "earth-warm": 0.97,
      "cool-blue": 0.92,
      accent: 0.91,
      "neutral-dark": 0.87
    }
  },
  "Olive-Tan": {
    label: "Olive / Sun-Kissed Tan",
    bestColors: ["Warm Cream & Ecru", "Camel & Terracotta", "Forest & Sage Green", "Charcoal"],
    weights: {
      "neutral-light": 0.98,
      "earth-warm": 0.98,
      "earth-green": 0.96,
      "neutral-dark": 0.91,
      accent: 0.9,
      "cool-blue": 0.88
    }
  },
  "Deep-Rich": {
    label: "Deep / Rich Undertone",
    bestColors: ["Champagne & Ivory", "Camel & Honey Tan", "Rich Emerald", "Vibrant Accents"],
    weights: {
      "neutral-light": 0.99,
      "earth-warm": 0.98,
      "earth-green": 0.96,
      accent: 0.95,
      "cool-blue": 0.9,
      "neutral-dark": 0.85
    }
  }
};

const BODY_TYPE_TRAITS = {
  Slim: {
    tip: "Structured shoulders, heavyweight cottons, pleated trousers, and textured layers add natural volume and proportion.",
    keywords: [
      "heavyweight",
      "trucker",
      "corduroy",
      "pleated",
      "flannel",
      "overshirt",
      "ribbed",
      "bomber",
      "chunky",
      "layered"
    ]
  },
  Athletic: {
    tip: "Relaxed-fit trousers, breathable camp-collar shirts, and unstructured jackets drape cleanly across athletic shoulders.",
    keywords: [
      "relaxed",
      "unstructured",
      "linen",
      "camp-collar",
      "straight",
      "hopsack",
      "gurkha",
      "poplin"
    ]
  },
  Regular: {
    tip: "Classic tailored proportions, straight-leg denim, and mid-weight layers complement a balanced frame effortlessly.",
    keywords: [
      "classic",
      "oxford",
      "straight",
      "tailored",
      "minimalist",
      "selvedge",
      "midi",
      "button"
    ]
  },
  Curvy: {
    tip: "Waist-defining wrap cuts, high-rise wide-leg silhouettes, and fluid belted outerwear highlight natural curves.",
    keywords: [
      "wrap",
      "high-waist",
      "wide-leg",
      "high-rise",
      "palazzo",
      "trench",
      "slip",
      "flowy",
      "tiered",
      "satin"
    ]
  },
  Broad: {
    tip: "Clean vertical lines, straight-leg dark trousers, and open overshirts or blazers create a sharp, streamlined silhouette.",
    keywords: [
      "relaxed",
      "overshirt",
      "blazer",
      "straight",
      "wool",
      "linen",
      "charcoal",
      "navy",
      "pleated",
      "oversized"
    ]
  }
};

/**
 * Estimates recommended garment sizes from height (cm), weight (kg), gender, and bodyType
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

  // Effective index adjusted slightly for height & broad/athletic build
  let score = bmi;
  if (h >= 182) score += 1.2;
  if (h <= 158) score -= 1.0;
  if (bodyType === "Broad") score += 1.5;
  if (bodyType === "Athletic") score += 0.6;
  if (bodyType === "Slim") score -= 0.8;

  if (gender === "Women") {
    if (score < 20.5) {
      return {
        primaryTopSize: "S",
        compatibleTopSizes: ["XS", "S"],
        primaryWaistSize: "28",
        compatibleWaistSizes: ["26", "28", "S"]
      };
    }
    if (score < 24.5) {
      return {
        primaryTopSize: "M",
        compatibleTopSizes: ["M", "S"],
        primaryWaistSize: "28",
        compatibleWaistSizes: ["28", "30", "M", "S"]
      };
    }
    if (score < 28.5) {
      return {
        primaryTopSize: "L",
        compatibleTopSizes: ["L", "M"],
        primaryWaistSize: "32",
        compatibleWaistSizes: ["30", "32", "L", "M"]
      };
    }
    return {
      primaryTopSize: "XL",
      compatibleTopSizes: ["XL", "L"],
      primaryWaistSize: "34",
      compatibleWaistSizes: ["32", "34", "XL", "L"]
    };
  }

  // Men / Unisex sizing
  if (score < 20.5) {
    return {
      primaryTopSize: "S",
      compatibleTopSizes: ["S", "M"],
      primaryWaistSize: "30",
      compatibleWaistSizes: ["28", "30", "S"]
    };
  }
  if (score < 24.2) {
    return {
      primaryTopSize: "M",
      compatibleTopSizes: ["M", "L"],
      primaryWaistSize: "32",
      compatibleWaistSizes: ["30", "32", "M"]
    };
  }
  if (score < 27.8) {
    return {
      primaryTopSize: "L",
      compatibleTopSizes: ["L", "M", "XL"],
      primaryWaistSize: "34",
      compatibleWaistSizes: ["32", "34", "L"]
    };
  }
  return {
    primaryTopSize: "XL",
    compatibleTopSizes: ["XL", "L"],
    primaryWaistSize: "34",
    compatibleWaistSizes: ["34", "36", "XL"]
  };
}

function dotCosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0.65;
  }
  let dot = 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    ma += a[i] * a[i];
    mb += b[i] * b[i];
  }
  if (ma === 0 || mb === 0) return 0.65;
  return dot / (Math.sqrt(ma) * Math.sqrt(mb));
}

function evaluateSizeMatch(product, sizeProfile) {
  const s = String(product.size || "").trim().toUpperCase();
  if (product.category === "Accessories" || s === "ONE SIZE") {
    return { score: 0.94, exact: true, note: "Universal fit" };
  }
  if (product.category === "Shoes") {
    return { score: 0.9, exact: false, note: `Available in size ${product.size}` };
  }
  if (["Trousers", "Jeans"].includes(product.category)) {
    if (s === sizeProfile.primaryWaistSize) {
      return { score: 1.0, exact: true, note: `Exact waist fit (${product.size})` };
    }
    if (sizeProfile.compatibleWaistSizes.includes(s)) {
      return { score: 0.9, exact: true, note: `Comfortable fit (${product.size})` };
    }
    return { score: 0.68, exact: false, note: `Listed in size ${product.size}` };
  }

  // Tops, Jackets, Dresses
  if (s === sizeProfile.primaryTopSize) {
    return { score: 1.0, exact: true, note: `Ideal size ${product.size} for your build` };
  }
  if (sizeProfile.compatibleTopSizes.includes(s)) {
    return { score: 0.89, exact: true, note: `Great relaxed/layered fit (${product.size})` };
  }
  return { score: 0.68, exact: false, note: `Listed in size ${product.size}` };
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

  // 1. Filter to in-stock, gender-compatible apparel items (never Books, never opposite gender!)
  const eligible = availableProducts
    .map((p) => (typeof p.toJSON === "function" ? p.toJSON() : p))
    .filter(
      (p) =>
        p.status === "available" &&
        Number(p.quantity) > 0 &&
        !NON_APPAREL_CATEGORIES.includes(p.category) &&
        isGenderCompatible(gender, p, gender)
    );

  // 2. Score every eligible garment for this person
  const scoredItems = eligible.map((product) => {
    const heuristic = extractGarmentFeatures(product);
    const colorFamily = product.aiMetadata?.colorFamily || heuristic.colorFamily;
    const colorLabel = product.aiMetadata?.colorLabel || heuristic.colorLabel;
    const dominantStyle = product.aiMetadata?.dominantStyle || heuristic.dominantStyle;

    // A) Size & Body Silhouette Score (42%)
    const sizeEval = evaluateSizeMatch(product, sizeProfile);
    const corpus = `${product.title} ${product.description}`.toLowerCase();
    const matchedTraitKeywords = bodyInfo.keywords.filter((kw) => corpus.includes(kw));
    const silhouetteScore = Math.min(1.0, 0.76 + matchedTraitKeywords.length * 0.09);
    const fitAndBodyScore = sizeEval.score * 0.58 + silhouetteScore * 0.42;

    // B) Skin-Tone Color Harmony Score (36%)
    const skinColorScore = paletteInfo.weights[colorFamily] ?? 0.88;

    // C) Style / Occasion & Exact Gender Affinity (22%)
    const occasionScore = !occasion
      ? 0.9
      : dominantStyle.toLowerCase().includes(occasion.toLowerCase())
      ? 1.0
      : 0.76;
    const genderBonus = product.gender === gender ? 0.03 : 0;

    const totalPersonalScore = Math.min(
      0.99,
      fitAndBodyScore * 0.42 + skinColorScore * 0.36 + occasionScore * 0.22 + genderBonus
    );

    const matchPercent = Math.round(Math.max(76, Math.min(98, totalPersonalScore * 100)));

    const whyParts = [
      sizeEval.note,
      `${colorLabel} flatters ${paletteInfo.label.toLowerCase()}`,
      matchedTraitKeywords.length > 0
        ? `cut suits a ${bodyType.toLowerCase()} build`
        : `${dominantStyle.toLowerCase()} silhouette`
    ];

    return {
      product,
      personalScore: totalPersonalScore,
      matchScore: matchPercent,
      colorLabel,
      dominantStyle,
      sizeExact: sizeEval.exact,
      whyItFitsYou: `${whyParts[0]} • ${whyParts[1]} (${whyParts[2]}).`
    };
  });

  scoredItems.sort((a, b) => b.personalScore - a.personalScore);

  // 3. Assemble a Cohesive Head-to-Toe Outfit tailored to this user
  const outfitSlots =
    gender === "Women"
      ? [
          { slot: "Statement Piece / Top", categories: ["Dresses", "Shirts", "T-shirts"] },
          { slot: "Bottom", categories: ["Jeans", "Trousers"], skipIfAnchorCategory: "Dresses" },
          { slot: "Outerwear Layer", categories: ["Jackets"] },
          { slot: "Footwear", categories: ["Shoes"] },
          { slot: "Finishing Accessory", categories: ["Accessories"] }
        ]
      : [
          { slot: "Shirt / Top", categories: ["Shirts", "T-shirts"] },
          { slot: "Trousers / Denim", categories: ["Trousers", "Jeans"] },
          { slot: "Outerwear Layer", categories: ["Jackets"] },
          { slot: "Footwear", categories: ["Shoes"] },
          { slot: "Finishing Accessory", categories: ["Accessories"] }
        ];

  const curatedOutfit = [];
  const usedIds = new Set();
  let anchorQueryVec = null;
  let anchorCat = null;

  for (const slotDef of outfitSlots) {
    if (slotDef.skipIfAnchorCategory && anchorCat === slotDef.skipIfAnchorCategory) {
      continue;
    }

    const candidates = scoredItems.filter(
      (item) => slotDef.categories.includes(item.product.category) && !usedIds.has(item.product.id)
    );
    if (candidates.length === 0) continue;

    let chosen = candidates[0];

    if (anchorQueryVec) {
      // Blend personal fit/skin score (70%) with visual outfit coherence against anchor piece (30%)
      let bestCombined = -1;
      for (const cand of candidates) {
        const keyVec = cand.product.aiMetadata?.keyEmbedding;
        const cos = keyVec?.length ? (dotCosine(anchorQueryVec, keyVec) + 1) / 2 : 0.85;
        const combined = cand.personalScore * 0.72 + cos * 0.28;
        if (combined > bestCombined) {
          bestCombined = combined;
          chosen = cand;
        }
      }
    }

    usedIds.add(chosen.product.id);
    if (!anchorQueryVec) {
      anchorQueryVec = chosen.product.aiMetadata?.queryEmbedding || null;
      anchorCat = chosen.product.category;
    }

    curatedOutfit.push({
      slot: slotDef.slot,
      matchScore: chosen.matchScore,
      colorLabel: chosen.colorLabel,
      styleTag: chosen.dominantStyle,
      whyItFitsYou: chosen.whyItFitsYou,
      product: chosen.product
    });
  }

  const outfitTotal = curatedOutfit.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0),
    0
  );

  const moreForYou = scoredItems
    .filter((item) => !usedIds.has(item.product.id))
    .slice(0, 6)
    .map((item) => ({
      matchScore: item.matchScore,
      colorLabel: item.colorLabel,
      styleTag: item.dominantStyle,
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
      flatteringColors: paletteInfo.bestColors,
      stylingTip: bodyInfo.tip
    },
    curatedOutfit,
    outfitSummary: {
      pieceCount: curatedOutfit.length,
      totalPrice: outfitTotal
    },
    moreForYou
  };
}
