import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { id, nom, url, categorie } = req.body;
  if (!id || !nom || !url) return res.status(400).json({ error: 'Missing fields' });

  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  // --- Appel à l'agent IA (Anthropic) ---
  let report;
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `Tu es un agent de vérification pour un annuaire d'outils IA. On te donne le nom et l'URL d'un outil soumis par un visiteur. Effectue ces vérifications :

1. FORMAT URL : L'URL est-elle bien formatée ?
2. PERTINENCE IA : Est-ce un vrai outil d'intelligence artificielle ?
3. SÉCURITÉ : L'URL semble-t-elle suspecte (typosquatting, domaine bizarre) ?
4. DESCRIPTION : Rédige une description concise (2 phrases max) en français.
5. CATÉGORIE : Parmi [Texte, Image, Vidéo, Audio, Code], la plus adaptée.
6. SCORE : Score de confiance de 0 à 100.

Réponds UNIQUEMENT en JSON valide sans backticks :
{
  "url_valide": true,
  "est_outil_ia": true,
  "securite_ok": true,
  "alerte_securite": null,
  "description": "...",
  "categorie_suggeree": "Texte",
  "score_confiance": 85,
  "raison_rejet": null,
  "resume_verification": "..."
}`,
        messages: [
          {
            role: 'user',
            content: `Vérifie cet outil :\nNom : ${nom}\nURL : ${url}\nCatégorie déclarée : ${categorie}`,
          },
        ],
      }),
    });

    const data = await response.json();
    const text = data.content?.map((b) => (b.type === 'text' ? b.text : '')).join('') || '';
    report = JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch (err) {
    console.error('Agent IA error:', err);
    report = {
      url_valide: /^https?:\/\/.+\..+/.test(url),
      est_outil_ia: true,
      securite_ok: true,
      alerte_securite: null,
      description: 'Description en attente de vérification manuelle.',
      categorie_suggeree: categorie,
      score_confiance: 50,
      raison_rejet: null,
      resume_verification: 'Vérification automatique indisponible — analyse manuelle requise.',
    };
  }

  // --- Mise à jour dans Supabase ---
  const shouldReject = !report.url_valide || !report.securite_ok || report.score_confiance < 30;

  const { error } = await supabase
    .from('outils_ia')
    .update({
      apropos: report.description || 'Description en attente.',
      categorie: report.categorie_suggeree || categorie,
      statut: shouldReject ? 'Rejeté' : 'En attente',
      score_ia: report.score_confiance,
      rapport_ia: report,
    })
    .eq('id', id);

  if (error) {
    console.error('Supabase update error:', error);
    return res.status(500).json({ error: 'Database update failed' });
  }

  return res.status(200).json({ success: true, report });
}
