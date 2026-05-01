import { useState, useEffect, useCallback } from "react";
import { supabase } from "./supabase";

const CATEGORIES = ["Tous", "Texte", "Image", "Vidéo", "Audio", "Code"];
const CAT_COLORS = {
  Texte: { bg: "#0d2818", text: "#4ade80", border: "#1a5c35" },
  Image: { bg: "#1f0d2e", text: "#c084fc", border: "#4a1d7a" },
  Vidéo: { bg: "#2e0d0d", text: "#fb7185", border: "#7a1d1d" },
  Audio: { bg: "#0d1a2e", text: "#60a5fa", border: "#1d3a7a" },
  Code: { bg: "#2e1f0d", text: "#fbbf24", border: "#7a5a1d" },
};
const CAT_EMOJI = { Texte: "✍️", Image: "🖼️", Vidéo: "🎥", Audio: "🔊", Code: "⌨️" };

function Badge({ categorie, small }) {
  const c = CAT_COLORS[categorie] || { bg: "#222", text: "#aaa", border: "#444" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: small ? "2px 8px" : "4px 10px", borderRadius: 20,
      fontSize: small ? 10 : 11, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase",
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
    }}>{CAT_EMOJI[categorie]} {categorie}</span>
  );
}

function StatusDot({ statut }) {
  const map = {
    "Publié": { color: "#22c55e" }, "En attente": { color: "#f59e0b" },
    "Rejeté": { color: "#ef4444" }, "Vérification...": { color: "#6366f1" },
  };
  const s = map[statut] || map["En attente"];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: s.color }}>
      <span style={{
        width: 7, height: 7, borderRadius: "50%", background: s.color,
        boxShadow: `0 0 8px ${s.color}50`,
        animation: statut === "Vérification..." ? "pulse 1.2s ease infinite" : "none",
      }} />{statut}
    </span>
  );
}

function ScoreBar({ score }) {
  const color = score >= 75 ? "#22c55e" : score >= 50 ? "#f59e0b" : "#ef4444";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${score}%`, borderRadius: 3, background: `linear-gradient(90deg, ${color}88, ${color})`, transition: "width 1s ease" }} />
      </div>
      <span style={{ fontSize: 13, fontWeight: 700, color, minWidth: 36, textAlign: "right" }}>{score}%</span>
    </div>
  );
}

function VerificationPanel({ report }) {
  if (!report) return null;
  const checks = [
    { label: "Format URL", ok: report.url_valide, icon: "🔗" },
    { label: "Outil IA vérifié", ok: report.est_outil_ia, icon: "🤖" },
    { label: "Sécurité du lien", ok: report.securite_ok, icon: "🛡️" },
  ];
  return (
    <div style={{ background: "#080816", borderRadius: 10, border: "1px solid rgba(255,255,255,0.05)", padding: 16, display: "flex", flexDirection: "column", gap: 12, animation: "fadeUp 0.3s ease" }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#7b7fa0", textTransform: "uppercase", letterSpacing: "0.08em" }}>Rapport de l'Agent IA</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {checks.map((c) => (
          <div key={c.label} style={{
            display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7,
            background: c.ok ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
            border: `1px solid ${c.ok ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)"}`,
            fontSize: 11, fontWeight: 600, color: c.ok ? "#4ade80" : "#fb7185",
          }}>{c.icon} {c.label} {c.ok ? "✓" : "✕"}</div>
        ))}
      </div>
      <div>
        <div style={{ fontSize: 10, color: "#444466", marginBottom: 3, fontWeight: 600 }}>Score de confiance</div>
        <ScoreBar score={report.score_confiance} />
      </div>
      {report.alerte_securite && (
        <div style={{ padding: "8px 12px", borderRadius: 7, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", fontSize: 11, color: "#fb7185" }}>⚠️ {report.alerte_securite}</div>
      )}
      <div style={{ padding: "8px 12px", borderRadius: 7, background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.1)", fontSize: 12, color: "#8b8fad", lineHeight: 1.5 }}>📝 {report.resume_verification}</div>
      {report.description && (
        <p style={{ margin: 0, fontSize: 12, color: "#9b9fbd", lineHeight: 1.5, fontStyle: "italic" }}>"{report.description}"</p>
      )}
    </div>
  );
}

function ToolCard({ tool, index }) {
  const [hov, setHov] = useState(false);
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      onClick={() => window.open(tool.url, "_blank")}
      style={{
        background: hov ? "linear-gradient(145deg, #12122e, #151535)" : "linear-gradient(145deg, #0c0c20, #0e0e28)",
        borderRadius: 14, border: hov ? "1px solid rgba(99,102,241,0.35)" : "1px solid rgba(255,255,255,0.05)",
        padding: 22, cursor: "pointer", transition: "all 0.35s cubic-bezier(0.4,0,0.2,1)",
        transform: hov ? "translateY(-4px)" : "none",
        boxShadow: hov ? "0 16px 40px rgba(0,0,0,0.35)" : "0 2px 8px rgba(0,0,0,0.15)",
        animation: `fadeUp 0.45s ease ${index * 0.06}s both`,
        display: "flex", flexDirection: "column", gap: 14, position: "relative", overflow: "hidden",
      }}>
      <div style={{
        position: "absolute", top: -20, right: -20, width: 80, height: 80, borderRadius: "50%",
        background: `radial-gradient(circle, ${CAT_COLORS[tool.categorie]?.bg || "#222"}99 0%, transparent 70%)`,
        pointerEvents: "none",
      }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{
          width: 48, height: 48, borderRadius: 12,
          background: "linear-gradient(135deg, #161636, #1e1e44)",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24,
          border: "1px solid rgba(255,255,255,0.06)",
        }}>{tool.logo || CAT_EMOJI[tool.categorie] || "🔧"}</div>
        <Badge categorie={tool.categorie} />
      </div>
      <div>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#ededff", fontFamily: "'Outfit', sans-serif" }}>{tool.nom}</h3>
        <span style={{ fontSize: 11, color: "#555580", fontWeight: 500 }}>{tool.annee}</span>
      </div>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "#7b7fa0", flex: 1 }}>{tool.apropos}</p>
      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: hov ? "#818cf8" : "#3e4268", fontWeight: 600, transition: "color 0.3s" }}>
        Visiter <span style={{ transition: "transform 0.3s", transform: hov ? "translateX(3px)" : "none" }}>→</span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════
export default function App() {
  const [tools, setTools] = useState([]);
  const [pendingTools, setPendingTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Tous");
  const [page, setPage] = useState("home");
  const [formData, setFormData] = useState({ nom: "", url: "", categorie: "Texte" });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [adminView, setAdminView] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [expandedReport, setExpandedReport] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  // --- Charger les outils publiés ---
  const fetchPublished = useCallback(async () => {
    const { data } = await supabase
      .from("outils_ia")
      .select("*")
      .eq("statut", "Publié")
      .order("created_at", { ascending: false });
    setTools(data || []);
    setLoading(false);
  }, []);

  // --- Charger les outils en attente (admin) ---
  const fetchPending = useCallback(async () => {
    const { data } = await supabase
      .from("outils_ia")
      .select("*")
      .in("statut", ["En attente", "Rejeté"])
      .order("created_at", { ascending: false });
    setPendingTools(data || []);
  }, []);

  useEffect(() => {
    fetchPublished();
    fetchPending();
  }, [fetchPublished, fetchPending]);

  // --- Écouter les changements en temps réel ---
  useEffect(() => {
    const channel = supabase
      .channel("outils_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "outils_ia" }, () => {
        fetchPublished();
        fetchPending();
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [fetchPublished, fetchPending]);

  const filtered = tools.filter((t) => {
    const ms = t.nom.toLowerCase().includes(search.toLowerCase());
    const mc = catFilter === "Tous" || t.categorie === catFilter;
    return ms && mc;
  });

  // --- Soumettre un outil ---
  const handleSubmit = async () => {
    if (!formData.nom || !formData.url || submitting) return;
    setSubmitting(true);
    setSubmitted(false);
    const urlFixed = formData.url.startsWith("http") ? formData.url : `https://${formData.url}`;

    // 1. Insérer dans Supabase
    const { data, error } = await supabase
      .from("outils_ia")
      .insert({
        nom: formData.nom,
        url: urlFixed,
        categorie: formData.categorie,
        logo: CAT_EMOJI[formData.categorie] || "🔧",
        statut: "En attente",
        annee: new Date().getFullYear(),
        apropos: "Vérification en cours par l'agent IA...",
      })
      .select()
      .single();

    if (error) {
      console.error("Insert error:", error);
      setSubmitting(false);
      return;
    }

    // 2. Lancer la vérification IA (en arrière-plan)
    fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: data.id, nom: formData.nom, url: urlFixed, categorie: formData.categorie }),
    }).then(() => {
      fetchPending();
    }).catch(console.error);

    setFormData({ nom: "", url: "", categorie: "Texte" });
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 6000);
  };

  // --- Actions admin ---
  const adminAction = async (action, id) => {
    setActionLoading(id);
    setAdminError("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, password: adminPassword }),
      });
      const result = await res.json();
      if (!res.ok) {
        setAdminError(result.error || "Erreur");
        if (res.status === 401) setAdminLoggedIn(false);
      } else {
        fetchPublished();
        fetchPending();
      }
    } catch (err) {
      setAdminError("Erreur réseau");
    }
    setActionLoading(null);
  };

  const handleAdminLogin = () => {
    if (adminPassword.length >= 4) {
      setAdminLoggedIn(true);
      setAdminError("");
      fetchPending();
    }
  };

  const catCounts = {};
  CATEGORIES.forEach((c) => {
    catCounts[c] = c === "Tous" ? tools.length : tools.filter((t) => t.categorie === c).length;
  });

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(175deg, #060614 0%, #0a0a20 45%, #080818 100%)",
      color: "#ddddf8", fontFamily: "'Outfit', -apple-system, sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap');
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}
        @keyframes spin{to{transform:rotate(360deg)}}
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#1e1e3a;border-radius:3px}
        input:focus{outline:none}
      `}</style>

      {/* BG */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -180, left: -80, width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)", animation: "pulse 9s ease-in-out infinite" }} />
      </div>

      {/* NAV */}
      <header style={{ position: "sticky", top: 0, zIndex: 50, backdropFilter: "blur(24px)", background: "rgba(6,6,20,0.82)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <div style={{ maxWidth: 1160, margin: "0 auto", padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
            onClick={() => { setPage("home"); setAdminView(false); }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⚡</div>
            <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.03em", fontFamily: "'JetBrains Mono', monospace" }}>Mon Annuaire IA</span>
          </div>
          <nav style={{ display: "flex", gap: 3, alignItems: "center" }}>
            {[{ key: "home", label: "Catalogue", icon: "◆" }, { key: "submit", label: "Soumettre", icon: "+" }].map((item) => (
              <button key={item.key} onClick={() => { setPage(item.key); setAdminView(false); }}
                style={{
                  padding: "7px 14px", borderRadius: 8, border: "none",
                  background: page === item.key && !adminView ? "rgba(99,102,241,0.14)" : "transparent",
                  color: page === item.key && !adminView ? "#818cf8" : "#555580",
                  fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
                  fontFamily: "'Outfit', sans-serif", display: "flex", alignItems: "center", gap: 5,
                }}><span style={{ fontSize: 9 }}>{item.icon}</span>{item.label}</button>
            ))}
            <button onClick={() => { setAdminView(!adminView); setPage("home"); }}
              style={{
                padding: "7px 14px", borderRadius: 8, border: "none",
                background: adminView ? "rgba(251,191,36,0.12)" : "transparent",
                color: adminView ? "#fbbf24" : "#555580",
                fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit', sans-serif",
                display: "flex", alignItems: "center", gap: 5,
              }}>
              <span style={{ fontSize: 9 }}>⚙</span>Admin
              {pendingTools.length > 0 && (
                <span style={{ background: "#ef4444", color: "#fff", fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 8 }}>{pendingTools.length}</span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1160, margin: "0 auto", padding: "0 20px", position: "relative", zIndex: 1 }}>

        {/* ═══ ADMIN ═══ */}
        {adminView && (
          <div style={{ padding: "36px 0 60px", animation: "fadeUp 0.4s ease" }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, margin: "0 0 6px", fontFamily: "'JetBrains Mono', monospace" }}>⚙ Modération</h2>
            <p style={{ color: "#555580", fontSize: 13, margin: "0 0 24px" }}>Outils vérifiés par l'agent IA — en attente de votre validation.</p>

            {!adminLoggedIn ? (
              <div style={{ maxWidth: 380, animation: "fadeUp 0.3s ease" }}>
                <div style={{ background: "#0c0c1e", borderRadius: 12, border: "1px solid rgba(255,255,255,0.05)", padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ fontSize: 13, color: "#7b7fa0" }}>🔒 Entrez votre mot de passe admin pour accéder à la modération.</div>
                  <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()}
                    placeholder="Mot de passe admin"
                    style={{
                      padding: "11px 14px", borderRadius: 9, border: "1px solid rgba(255,255,255,0.06)",
                      background: "#080816", color: "#ddddf8", fontSize: 13, fontFamily: "'Outfit', sans-serif",
                    }} />
                  {adminError && <div style={{ fontSize: 12, color: "#fb7185" }}>❌ {adminError}</div>}
                  <button onClick={handleAdminLogin}
                    style={{
                      padding: "10px 20px", borderRadius: 9, border: "none",
                      background: "linear-gradient(135deg, #fbbf24, #f59e0b)", color: "#000",
                      fontSize: 13, fontWeight: 700, cursor: "pointer",
                    }}>Accéder</button>
                </div>
              </div>
            ) : pendingTools.length === 0 ? (
              <div style={{ textAlign: "center", padding: 50, background: "#0c0c1e", borderRadius: 14, border: "1px solid rgba(255,255,255,0.04)" }}>
                <div style={{ fontSize: 36, marginBottom: 14 }}>✅</div>
                <p style={{ color: "#555580", fontSize: 14 }}>File d'attente vide. Tout est à jour !</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {adminError && <div style={{ padding: "10px 16px", borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", fontSize: 12, color: "#fb7185" }}>❌ {adminError}</div>}
                {pendingTools.map((tool) => {
                  const report = tool.rapport_ia;
                  const expanded = expandedReport === tool.id;
                  const isLoading = actionLoading === tool.id;
                  return (
                    <div key={tool.id} style={{ background: "#0c0c1e", borderRadius: 14, border: "1px solid rgba(255,255,255,0.05)", overflow: "hidden" }}>
                      <div style={{ padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 180 }}>
                          <div style={{ width: 40, height: 40, borderRadius: 10, background: "#111130", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{tool.logo || "🔧"}</div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{tool.nom}</div>
                            <div style={{ fontSize: 11, color: "#444466", wordBreak: "break-all" }}>{tool.url}</div>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <Badge categorie={tool.categorie} small />
                          <StatusDot statut={tool.statut} />
                          {tool.score_ia != null && <ScoreBar score={tool.score_ia} />}
                          {report && (
                            <button onClick={() => setExpandedReport(expanded ? null : tool.id)}
                              style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid rgba(99,102,241,0.2)", background: "rgba(99,102,241,0.08)", color: "#818cf8", fontSize: 10, fontWeight: 600, cursor: "pointer" }}>
                              {expanded ? "Masquer" : "Rapport IA"} 🔍
                            </button>
                          )}
                          <div style={{ display: "flex", gap: 5 }}>
                            <button onClick={() => adminAction("publish", tool.id)} disabled={isLoading}
                              style={{ padding: "5px 14px", borderRadius: 7, border: "none", background: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#fff", fontSize: 11, fontWeight: 600, cursor: "pointer", opacity: isLoading ? 0.5 : 1 }}>
                              {isLoading ? "..." : "✓ Publier"}
                            </button>
                            <button onClick={() => adminAction("reject", tool.id)} disabled={isLoading}
                              style={{ padding: "5px 14px", borderRadius: 7, border: "1px solid rgba(239,68,68,0.25)", background: "rgba(239,68,68,0.08)", color: "#ef4444", fontSize: 11, fontWeight: 600, cursor: "pointer", opacity: isLoading ? 0.5 : 1 }}>
                              ✕ Supprimer
                            </button>
                          </div>
                        </div>
                      </div>
                      {expanded && report && <div style={{ padding: "0 20px 18px" }}><VerificationPanel report={report} /></div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══ HOME ═══ */}
        {page === "home" && !adminView && (
          <div style={{ padding: "44px 0 60px" }}>
            <div style={{ textAlign: "center", marginBottom: 44, animation: "fadeUp 0.5s ease" }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 13px", borderRadius: 18,
                background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.18)",
                fontSize: 11, color: "#818cf8", fontWeight: 600, marginBottom: 18,
              }}><span style={{ animation: "pulse 2s ease infinite" }}>●</span>{tools.length} outils référencés</div>
              <h1 style={{
                fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 800, margin: "0 0 10px",
                fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-0.04em",
              }}>
                Trouvez l'outil IA<br />
                <span style={{ background: "linear-gradient(90deg, #6366f1, #a855f7, #ec4899)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>parfait pour vous</span>
              </h1>
              <p style={{ color: "#555580", fontSize: 15, maxWidth: 440, margin: "0 auto", lineHeight: 1.6 }}>
                Bibliothèque centralisée des meilleurs outils IA, vérifiés par notre agent intelligent.
              </p>
            </div>

            {/* Search */}
            <div style={{ position: "relative", marginBottom: 16, animation: "fadeUp 0.5s ease 0.1s both" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: "#3e4268", pointerEvents: "none" }}>🔍</span>
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un outil..."
                style={{ width: "100%", padding: "11px 16px 11px 38px", borderRadius: 11, border: "1px solid rgba(255,255,255,0.05)", background: "#0a0a1c", color: "#ddddf8", fontSize: 13, fontFamily: "'Outfit', sans-serif" }} />
            </div>

            {/* Category pills */}
            <div style={{ display: "flex", gap: 6, marginBottom: 28, flexWrap: "wrap", animation: "fadeUp 0.5s ease 0.15s both" }}>
              {CATEGORIES.map((cat) => (
                <button key={cat} onClick={() => setCatFilter(cat)} style={{
                  padding: "7px 14px", borderRadius: 9,
                  border: catFilter === cat ? "1px solid rgba(99,102,241,0.35)" : "1px solid rgba(255,255,255,0.05)",
                  background: catFilter === cat ? "rgba(99,102,241,0.1)" : "#0c0c1e",
                  color: catFilter === cat ? "#818cf8" : "#555580",
                  fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit', sans-serif",
                  display: "flex", alignItems: "center", gap: 5,
                }}>
                  {cat !== "Tous" && <span style={{ fontSize: 11 }}>{CAT_EMOJI[cat]}</span>}
                  {cat}
                  <span style={{ fontSize: 10, opacity: 0.5, background: "rgba(255,255,255,0.04)", padding: "1px 5px", borderRadius: 5 }}>{catCounts[cat]}</span>
                </button>
              ))}
            </div>

            <div style={{ fontSize: 12, color: "#3e4268", marginBottom: 18, fontWeight: 500 }}>
              {loading ? "Chargement..." : `${filtered.length} résultat${filtered.length > 1 ? "s" : ""}${search ? ` pour "${search}"` : ""}${catFilter !== "Tous" ? ` dans ${catFilter}` : ""}`}
            </div>

            {filtered.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 16 }}>
                {filtered.map((tool, i) => <ToolCard key={tool.id} tool={tool} index={i} />)}
              </div>
            ) : !loading && (
              <div style={{ textAlign: "center", padding: 50, background: "#0c0c1e", borderRadius: 14, border: "1px solid rgba(255,255,255,0.04)" }}>
                <div style={{ fontSize: 36, marginBottom: 14 }}>🔎</div>
                <p style={{ color: "#555580", fontSize: 14 }}>
                  Aucun outil trouvé.{" "}
                  <span style={{ color: "#818cf8", cursor: "pointer", textDecoration: "underline" }} onClick={() => setPage("submit")}>Proposer un outil ?</span>
                </p>
              </div>
            )}
          </div>
        )}

        {/* ═══ SUBMIT ═══ */}
        {page === "submit" && !adminView && (
          <div style={{ maxWidth: 520, margin: "0 auto", padding: "44px 0 60px", animation: "fadeUp 0.5s ease" }}>
            <div style={{ textAlign: "center", marginBottom: 32 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 14 }}>+</div>
              <h2 style={{ fontSize: 24, fontWeight: 700, margin: "0 0 6px", fontFamily: "'JetBrains Mono', monospace" }}>Soumettre un outil</h2>
              <p style={{ color: "#555580", fontSize: 13, margin: 0 }}>Chaque lien est vérifié automatiquement par notre agent IA</p>
            </div>

            {submitted && (
              <div style={{
                padding: "14px 18px", borderRadius: 11, background: "rgba(34,197,94,0.08)",
                border: "1px solid rgba(34,197,94,0.2)", color: "#4ade80", fontSize: 13,
                marginBottom: 20, display: "flex", alignItems: "center", gap: 8, animation: "fadeUp 0.3s ease", fontWeight: 500,
              }}>✅ Merci ! Votre outil est en cours de vérification par notre agent IA.</div>
            )}

            <div style={{ background: "#0c0c1e", borderRadius: 14, border: "1px solid rgba(255,255,255,0.05)", padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#8b8fad", textTransform: "uppercase", letterSpacing: "0.08em" }}>Nom de l'outil <span style={{ color: "#818cf8" }}>*</span></label>
                <input type="text" value={formData.nom} onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  placeholder="ex: ChatGPT, Midjourney..." disabled={submitting}
                  style={{ padding: "11px 14px", borderRadius: 9, border: "1px solid rgba(255,255,255,0.06)", background: "#080816", color: "#ddddf8", fontSize: 13, fontFamily: "'Outfit', sans-serif", opacity: submitting ? 0.5 : 1 }} />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#8b8fad", textTransform: "uppercase", letterSpacing: "0.08em" }}>URL <span style={{ color: "#818cf8" }}>*</span></label>
                <input type="url" value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://..." disabled={submitting}
                  style={{ padding: "11px 14px", borderRadius: 9, border: "1px solid rgba(255,255,255,0.06)", background: "#080816", color: "#ddddf8", fontSize: 13, fontFamily: "'Outfit', sans-serif", opacity: submitting ? 0.5 : 1 }} />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#8b8fad", textTransform: "uppercase", letterSpacing: "0.08em" }}>Catégorie <span style={{ color: "#818cf8" }}>*</span></label>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {CATEGORIES.filter((c) => c !== "Tous").map((cat) => (
                    <button key={cat} disabled={submitting} onClick={() => setFormData({ ...formData, categorie: cat })}
                      style={{
                        padding: "9px 14px", borderRadius: 9,
                        border: formData.categorie === cat ? `1px solid ${CAT_COLORS[cat].border}` : "1px solid rgba(255,255,255,0.05)",
                        background: formData.categorie === cat ? CAT_COLORS[cat].bg : "#080816",
                        color: formData.categorie === cat ? CAT_COLORS[cat].text : "#555580",
                        fontSize: 12, fontWeight: 600, cursor: submitting ? "not-allowed" : "pointer",
                        fontFamily: "'Outfit', sans-serif", display: "flex", alignItems: "center", gap: 5,
                      }}>{CAT_EMOJI[cat]} {cat}</button>
                  ))}
                </div>
              </div>

              <div style={{ padding: "12px 14px", borderRadius: 9, background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.1)", fontSize: 12, color: "#7b7fa0", lineHeight: 1.5, display: "flex", gap: 8 }}>
                <span style={{ fontSize: 16 }}>🤖</span>
                <span>L'agent IA vérifiera automatiquement le lien, générera une description et attribuera un score de confiance.</span>
              </div>

              <button onClick={handleSubmit} disabled={!formData.nom || !formData.url || submitting}
                style={{
                  padding: "13px 24px", borderRadius: 11, border: "none",
                  background: !formData.nom || !formData.url || submitting ? "#1a1a2e" : "linear-gradient(135deg, #6366f1, #a855f7)",
                  color: !formData.nom || !formData.url || submitting ? "#444" : "#fff",
                  fontSize: 14, fontWeight: 700, cursor: !formData.nom || !formData.url || submitting ? "not-allowed" : "pointer",
                  fontFamily: "'Outfit', sans-serif",
                  boxShadow: formData.nom && formData.url && !submitting ? "0 6px 20px rgba(99,102,241,0.2)" : "none",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                {submitting ? (
                  <><span style={{ display: "inline-block", width: 16, height: 16, border: "2px solid #fff", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />Envoi en cours...</>
                ) : "Soumettre & vérifier →"}
              </button>
            </div>
          </div>
        )}
      </main>

      <footer style={{ textAlign: "center", padding: "28px 20px", borderTop: "1px solid rgba(255,255,255,0.03)", fontSize: 11, color: "#2a2a44" }}>
        Mon Annuaire IA — Vérifié par Agent IA · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
