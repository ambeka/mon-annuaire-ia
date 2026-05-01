-- ═══════════════════════════════════════════════════════
-- Mon Annuaire IA — Schéma de base de données
-- Collez ce code dans l'éditeur SQL de Supabase
-- ═══════════════════════════════════════════════════════

-- 1. Créer la table
CREATE TABLE outils_ia (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nom TEXT NOT NULL,
  annee INTEGER DEFAULT EXTRACT(YEAR FROM NOW()),
  apropos TEXT DEFAULT 'Description en attente...',
  url TEXT NOT NULL,
  logo TEXT DEFAULT '🔧',
  categorie TEXT NOT NULL CHECK (categorie IN ('Texte', 'Image', 'Vidéo', 'Audio', 'Code')),
  statut TEXT DEFAULT 'En attente' CHECK (statut IN ('En attente', 'Publié', 'Rejeté')),
  score_ia INTEGER,
  rapport_ia JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Activer la sécurité (Row Level Security)
ALTER TABLE outils_ia ENABLE ROW LEVEL SECURITY;

-- 3. Tout le monde peut lire les outils
CREATE POLICY "Lecture publique"
  ON outils_ia FOR SELECT
  USING (true);

-- 4. Tout le monde peut soumettre un outil (statut forcé à 'En attente')
CREATE POLICY "Soumission publique"
  ON outils_ia FOR INSERT
  WITH CHECK (statut = 'En attente');

-- 5. Activer les mises à jour en temps réel
ALTER PUBLICATION supabase_realtime ADD TABLE outils_ia;

-- 6. Ajouter les outils de départ
INSERT INTO outils_ia (nom, annee, apropos, url, logo, categorie, statut, score_ia) VALUES
  ('ChatGPT', 2022, 'Assistant conversationnel avancé développé par OpenAI. Capable de rédiger, analyser, coder et répondre à des questions complexes.', 'https://chat.openai.com', '🤖', 'Texte', 'Publié', 95),
  ('Midjourney', 2022, 'Générateur d''images par IA créant des visuels artistiques et photoréalistes à partir de descriptions textuelles via Discord.', 'https://midjourney.com', '🎨', 'Image', 'Publié', 95),
  ('Runway ML', 2023, 'Suite créative IA pour la génération et l''édition vidéo. Permet de créer des vidéos à partir de texte ou d''images.', 'https://runwayml.com', '🎬', 'Vidéo', 'Publié', 90),
  ('ElevenLabs', 2023, 'Plateforme de synthèse vocale ultra-réaliste. Clone des voix et génère de la parole naturelle en plusieurs langues.', 'https://elevenlabs.io', '🎙️', 'Audio', 'Publié', 92),
  ('GitHub Copilot', 2021, 'Assistant de programmation IA intégré aux éditeurs de code. Suggère du code en temps réel basé sur le contexte.', 'https://github.com/features/copilot', '💻', 'Code', 'Publié', 95),
  ('Claude', 2023, 'Assistant IA créé par Anthropic, conçu pour être utile et honnête. Excelle dans l''analyse de documents longs.', 'https://claude.ai', '🧠', 'Texte', 'Publié', 95),
  ('Suno AI', 2023, 'Générateur de musique par IA. Crée des chansons complètes avec voix et instruments à partir d''une description.', 'https://suno.ai', '🎵', 'Audio', 'Publié', 88),
  ('DALL·E 3', 2023, 'Modèle de génération d''images d''OpenAI intégré à ChatGPT. Produit des images détaillées et fidèles aux prompts.', 'https://openai.com/dall-e-3', '🖼️', 'Image', 'Publié', 93);
