import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  ShoppingBag,
  Check,
  Layers,
  Ruler,
  Palette,
  UserCheck
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { stylistService } from "../services/stylistService";
import { useCart } from "../context/CartContext";
import ErrorMessage from "../components/ErrorMessage";

const SVG_FALLBACK =
  "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22360%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22300%22%20height%3D%22360%22%20fill%3D%22%23f3f0e8%22/%3E%3C/svg%3E";

const BODY_TYPES = [
  { id: "Slim", label: "Slim / Lean", desc: "Narrow shoulders & lean frame" },
  { id: "Athletic", label: "Athletic", desc: "Broader shoulders & tapered waist" },
  { id: "Regular", label: "Regular / Balanced", desc: "Even proportions throughout" },
  { id: "Curvy", label: "Curvy", desc: "Defined waist with fuller hips/bust" },
  { id: "Broad", label: "Broad / Relaxed", desc: "Fuller chest & midsection comfort" }
];

const SKIN_TONES = [
  { id: "Fair-Cool", label: "Fair Cool", swatch: "#F5DFD5" },
  { id: "Light-Neutral", label: "Light Neutral", swatch: "#E8CBB1" },
  { id: "Wheatish-Warm", label: "Wheatish Warm", swatch: "#D1A379" },
  { id: "Olive-Tan", label: "Olive / Tan", swatch: "#B58357" },
  { id: "Deep-Rich", label: "Deep Rich", swatch: "#6E472B" }
];

const OCCASIONS = ["All", "Casual", "Smart-Casual", "Streetwear", "Elevated Chic"];

export default function PersonalStylist() {
  const { addToCart } = useCart();

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem("rewear_style_profile");
      if (saved) return JSON.parse(saved);
    } catch {
      // Fall back to defaults
    }
    return {
      gender: "Men",
      heightCm: 174,
      weightKg: 72,
      bodyType: "Regular",
      skinTone: "Wheatish-Warm",
      occasion: "All"
    };
  });

  const [bundleAdded, setBundleAdded] = useState(false);
  const [selectedLookTab, setSelectedLookTab] = useState("primary"); // "primary" | "alt"

  const recommendMutation = useMutation({
    mutationFn: async (inputProfile) => {
      const res = await stylistService.getRecommendations(inputProfile);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || "Could not generate style recommendations.");
      }
      return res.data;
    }
  });

  const handleFieldChange = (field, value) => {
    setProfile((prev) => {
      const next = { ...prev, [field]: value };
      try {
        localStorage.setItem("rewear_style_profile", JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setBundleAdded(false);
    setSelectedLookTab("primary");
    recommendMutation.mutate(profile);
  };

  const result = recommendMutation.data;

  const activeOutfitItems =
    selectedLookTab === "alt" && result?.alternativeOutfit?.length > 0
      ? result.alternativeOutfit
      : result?.curatedOutfit || [];

  const activeOutfitSummary =
    selectedLookTab === "alt" && result?.alternativeOutfit?.length > 0
      ? result.alternativeOutfitSummary
      : result?.outfitSummary;

  const handleAddFullOutfit = () => {
    if (!activeOutfitItems.length) return;
    let added = 0;
    activeOutfitItems.forEach((item) => {
      if (addToCart(item.product, 1)) added += 1;
    });
    if (added > 0) {
      setBundleAdded(true);
      setTimeout(() => setBundleAdded(false), 2400);
    }
  };

  return (
    <div className="container" style={{ paddingTop: "2.5rem", paddingBottom: "5rem" }}>
      {/* Header */}
      <div style={{ maxWidth: "740px", marginBottom: "2rem" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            background: "var(--color-primary-light)",
            color: "var(--color-primary)",
            padding: "0.3rem 0.8rem",
            borderRadius: "999px",
            fontSize: "0.78rem",
            fontWeight: 700,
            marginBottom: "0.75rem"
          }}
        >
          <Sparkles size={14} /> PERSONAL FIT & COLOR STYLIST
        </div>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "2.2rem",
            fontWeight: 700,
            marginBottom: "0.5rem"
          }}
        >
          Clothes Tailored to Your Build & Skin Tone
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.98rem", lineHeight: 1.6 }}>
          Enter your height, body weight, build, and skin tone below. We calculate your ideal top
          and waist sizes, match your most flattering color palette, and assemble a complete
          head-to-toe outfit from in-stock ReWear listings.
        </p>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-lg)",
          padding: "2rem",
          boxShadow: "var(--shadow-sm)",
          marginBottom: "2.75rem"
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "1.5rem",
            marginBottom: "1.75rem"
          }}
        >
          {/* Gender */}
          <div>
            <label className="form-label">1. Department *</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
              {["Men", "Women"].map((g) => {
                const active = profile.gender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleFieldChange("gender", g)}
                    style={{
                      padding: "0.75rem",
                      borderRadius: "var(--radius-md)",
                      border: `2px solid ${
                        active ? "var(--color-primary)" : "var(--border-color)"
                      }`,
                      background: active ? "var(--color-primary-light)" : "var(--bg-card)",
                      color: active ? "var(--color-primary)" : "var(--text-main)",
                      fontWeight: 700,
                      cursor: "pointer"
                    }}
                  >
                    {g}'s Wardrobe
                  </button>
                );
              })}
            </div>
          </div>

          {/* Height */}
          <div>
            <label htmlFor="stylist-height" className="form-label">
              2. Height: <strong>{profile.heightCm} cm</strong>
            </label>
            <input
              id="stylist-height"
              type="range"
              min="145"
              max="205"
              value={profile.heightCm}
              onChange={(e) => handleFieldChange("heightCm", Number(e.target.value))}
              style={{ width: "100%", accentColor: "var(--color-primary)", marginTop: "0.55rem" }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.75rem",
                color: "var(--text-muted)"
              }}
            >
              <span>145 cm (4'9")</span>
              <span>175 cm (5'9")</span>
              <span>205 cm (6'8")</span>
            </div>
          </div>

          {/* Weight */}
          <div>
            <label htmlFor="stylist-weight" className="form-label">
              3. Body Weight: <strong>{profile.weightKg} kg</strong>
            </label>
            <input
              id="stylist-weight"
              type="range"
              min="42"
              max="140"
              value={profile.weightKg}
              onChange={(e) => handleFieldChange("weightKg", Number(e.target.value))}
              style={{ width: "100%", accentColor: "var(--color-primary)", marginTop: "0.55rem" }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.75rem",
                color: "var(--text-muted)"
              }}
            >
              <span>42 kg</span>
              <span>75 kg</span>
              <span>140 kg</span>
            </div>
          </div>
        </div>

        {/* Body Type */}
        <div style={{ marginBottom: "1.75rem" }}>
          <label className="form-label">4. Body Type / Build *</label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
              gap: "0.75rem"
            }}
          >
            {BODY_TYPES.map((bt) => {
              const active = profile.bodyType === bt.id;
              return (
                <button
                  key={bt.id}
                  type="button"
                  onClick={() => handleFieldChange("bodyType", bt.id)}
                  style={{
                    textAlign: "left",
                    padding: "0.85rem 1rem",
                    borderRadius: "var(--radius-md)",
                    border: `2px solid ${
                      active ? "var(--color-primary)" : "var(--border-color)"
                    }`,
                    background: active ? "var(--color-primary-light)" : "var(--bg-card)",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--text-main)" }}>
                    {bt.label}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    {bt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skin Tone Swatches */}
        <div style={{ marginBottom: "1.75rem" }}>
          <label className="form-label">5. Skin Tone & Undertone *</label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "0.75rem"
            }}
          >
            {SKIN_TONES.map((st) => {
              const active = profile.skinTone === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleFieldChange("skinTone", st.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "var(--radius-md)",
                    border: `2px solid ${
                      active ? "var(--color-primary)" : "var(--border-color)"
                    }`,
                    background: active ? "var(--color-primary-light)" : "var(--bg-card)",
                    cursor: "pointer"
                  }}
                >
                  <span
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: st.swatch,
                      border: "1px solid rgba(0,0,0,0.18)",
                      flexShrink: 0
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: "0.86rem", color: "var(--text-main)" }}>
                    {st.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Occasion + Submit */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "1.25rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border-color)"
          }}
        >
          <div>
            <label className="form-label" style={{ fontSize: "0.82rem" }}>
              6. Preferred Style Vibe
            </label>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
              {OCCASIONS.map((occ) => {
                const active = profile.occasion === occ;
                return (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => handleFieldChange("occasion", occ)}
                    className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                    style={{ borderRadius: "999px" }}
                  >
                    {occ === "All" ? "All Vibes" : occ}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={recommendMutation.isPending}
            className="btn btn-primary btn-lg"
          >
            <Sparkles size={18} />
            {recommendMutation.isPending
              ? "Styling Your Wardrobe..."
              : "Suggest Clothes For Me"}
          </button>
        </div>
      </form>

      {recommendMutation.isError && (
        <ErrorMessage
          message={
            recommendMutation.error?.message || "Could not generate personalized suggestions."
          }
        />
      )}

      {/* Results Area */}
      {result && (
        <div>
          {/* Fit & Color Diagnosis Summary Card */}
          <div
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-lg)",
              padding: "1.75rem",
              marginBottom: "2.5rem",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: "1.5rem"
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "var(--color-primary)",
                  marginBottom: "0.4rem"
                }}
              >
                <Ruler size={15} /> Estimated Size Fit
              </div>
              <div style={{ fontSize: "1.3rem", fontWeight: 700 }}>
                Tops: {result.profileSummary.recommendedTopSize} &bull; Waist:{" "}
                {result.profileSummary.recommendedWaistSize}
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                Based on {result.profileSummary.heightCm} cm, {result.profileSummary.weightKg} kg (
                {result.profileSummary.bodyType})
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "var(--color-primary)",
                  marginBottom: "0.4rem"
                }}
              >
                <Palette size={15} /> Best Colors For {result.profileSummary.skinToneLabel}
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {result.profileSummary.flatteringColors.map((col) => (
                  <span
                    key={col}
                    className="badge"
                    style={{
                      background: "#fff",
                      border: "1px solid var(--border-color)",
                      fontWeight: 600
                    }}
                  >
                    {col}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "var(--color-primary)",
                  marginBottom: "0.4rem"
                }}
              >
                <UserCheck size={15} /> Silhouette Advice
              </div>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.5 }}>
                {result.profileSummary.stylingTip}
              </p>
            </div>
          </div>

          {/* Curated Head-to-Toe Outfit (With Look 1 / Look 2 Switcher) */}
          {activeOutfitItems.length > 0 && (
            <div
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius-lg)",
                padding: "2rem",
                marginBottom: "3rem",
                boxShadow: "var(--shadow-sm)"
              }}
            >
              {result.alternativeOutfit?.length > 0 && (
                <div style={{ display: "flex", gap: "0.6rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLookTab("primary");
                      setBundleAdded(false);
                    }}
                    className={`btn btn-sm ${
                      selectedLookTab === "primary" ? "btn-primary" : "btn-secondary"
                    }`}
                  >
                    {result.outfitSummary?.title || "Look 1 — Signature Outfit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLookTab("alt");
                      setBundleAdded(false);
                    }}
                    className={`btn btn-sm ${
                      selectedLookTab === "alt" ? "btn-primary" : "btn-secondary"
                    }`}
                  >
                    {result.alternativeOutfitSummary?.title || "Look 2 — Alternative Outfit"}
                  </button>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "1rem",
                  marginBottom: "1.5rem",
                  paddingBottom: "1rem",
                  borderBottom: "1px solid var(--border-color)"
                }}
              >
                <div>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "1.65rem",
                      fontWeight: 700
                    }}
                  >
                    Your Personalized {activeOutfitSummary?.pieceCount}-Piece Outfit
                  </h2>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
                    Coordinated with balanced color contrast for {result.profileSummary.gender}'s
                    sizing, {result.profileSummary.bodyType.toLowerCase()} build, and undertone harmony.
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      Complete Look Total
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "1.2rem", color: "var(--color-primary)" }}>
                      Rs. {Number(activeOutfitSummary?.totalPrice || 0).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddFullOutfit}
                    className="btn btn-primary"
                    style={{
                      backgroundColor: bundleAdded ? "var(--color-success)" : undefined
                    }}
                  >
                    {bundleAdded ? (
                      <>
                        <Check size={16} /> Look Added to Bag!
                      </>
                    ) : (
                      <>
                        <Layers size={16} /> Add Complete Look to Bag
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))",
                  gap: "1.25rem"
                }}
              >
                {activeOutfitItems.map((item) => (
                  <div
                    key={item.product.id}
                    style={{
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "var(--radius-md)",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between"
                    }}
                  >
                    <div>
                      <div style={{ position: "relative", aspectRatio: "4 / 4.4", background: "#eee" }}>
                        <Link to={`/products/${item.product.id}`}>
                          <img
                            src={item.product.imageUrl || SVG_FALLBACK}
                            alt={item.product.title}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            onError={(e) => {
                              e.target.src = SVG_FALLBACK;
                            }}
                          />
                        </Link>
                        <span
                          style={{
                            position: "absolute",
                            top: "10px",
                            left: "10px",
                            background: "rgba(24,27,26,0.85)",
                            color: "#fff",
                            padding: "0.2rem 0.55rem",
                            borderRadius: "999px",
                            fontSize: "0.72rem",
                            fontWeight: 700
                          }}
                        >
                          {item.slot}
                        </span>
                        <span
                          style={{
                            position: "absolute",
                            top: "10px",
                            right: "10px",
                            background: "var(--color-primary)",
                            color: "#fff",
                            padding: "0.2rem 0.55rem",
                            borderRadius: "999px",
                            fontSize: "0.72rem",
                            fontWeight: 700
                          }}
                        >
                          {item.matchScore}% Match
                        </span>
                      </div>

                      <div style={{ padding: "1rem" }}>
                        <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
                          {item.product.category} &bull; Size {item.product.size}
                        </div>
                        <Link
                          to={`/products/${item.product.id}`}
                          style={{
                            fontWeight: 700,
                            fontSize: "0.95rem",
                            color: "var(--text-main)",
                            display: "block",
                            marginBottom: "0.4rem"
                          }}
                        >
                          {item.product.title}
                        </Link>
                        <p style={{ fontSize: "0.77rem", color: "var(--text-muted)", lineHeight: 1.45 }}>
                          {item.whyItFitsYou}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        padding: "0.85rem 1rem",
                        borderTop: "1px solid var(--border-color)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: "var(--bg-card)"
                      }}
                    >
                      <span style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                        Rs. {Number(item.product.price).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(item.product, 1)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: "0.75rem", padding: "0.3rem 0.65rem" }}
                      >
                        <ShoppingBag size={13} /> Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* More Wardrobe Pieces For You */}
          {result.moreForYou?.length > 0 && (
            <div>
              <h2
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.55rem",
                  fontWeight: 700,
                  marginBottom: "1.25rem"
                }}
              >
                More Pieces Ranked For Your Build & Tone
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "1.25rem"
                }}
              >
                {result.moreForYou.map((item) => (
                  <div
                    key={item.product.id}
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "var(--radius-md)",
                      padding: "1rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "0.85rem"
                    }}
                  >
                    <div style={{ display: "flex", gap: "0.9rem" }}>
                      <Link
                        to={`/products/${item.product.id}`}
                        style={{
                          width: "76px",
                          height: "92px",
                          borderRadius: "6px",
                          overflow: "hidden",
                          background: "var(--bg-secondary)",
                          flexShrink: 0
                        }}
                      >
                        <img
                          src={item.product.imageUrl || SVG_FALLBACK}
                          alt={item.product.title}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          onError={(e) => {
                            e.target.src = SVG_FALLBACK;
                          }}
                        />
                      </Link>
                      <div>
                        <span
                          className="badge"
                          style={{
                            background: "var(--color-primary-light)",
                            color: "var(--color-primary)",
                            fontWeight: 700,
                            fontSize: "0.7rem",
                            marginBottom: "0.3rem"
                          }}
                        >
                          {item.matchScore}% Fit Match &bull; Size {item.product.size}
                        </span>
                        <Link
                          to={`/products/${item.product.id}`}
                          style={{
                            fontWeight: 700,
                            fontSize: "0.92rem",
                            color: "var(--text-main)",
                            display: "block"
                          }}
                        >
                          {item.product.title}
                        </Link>
                        <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                          {item.whyItFitsYou}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        paddingTop: "0.65rem",
                        borderTop: "1px solid var(--border-color)"
                      }}
                    >
                      <span style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                        Rs. {Number(item.product.price).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(item.product, 1)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: "0.75rem" }}
                      >
                        <ShoppingBag size={13} /> Add to Bag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
