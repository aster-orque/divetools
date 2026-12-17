# Orque Tools (divetools)

Site d'outils gratuits pour plongeurs, en ligne sur **https://tools.orque.co**.
Stack : Next.js 15 (App Router) + React 19 + TypeScript strict + Tailwind 3. Hébergé sur Vercel
(déploiement automatique depuis `master` sur github.com/aster-orque/divetools).
Aucune dépendance runtime en dehors de next/react : on n'en ajoute pas sans demander.

## Architecture

```
src/
  middleware.ts                 # redirige / → /fr et /slug → /fr/slug (pages connues lues dans lib/tools.ts)
  i18n/
    config.ts                   # LOCALES ['fr','en'], BASE_URL, getAlternates(path)
    get-dictionary.ts
    dictionaries/fr.ts, en.ts   # textes des outils, mêmes clés dans les deux langues
    dictionaries/cards.fr.ts, cards.en.ts # une fiche par outil (does, et ex : l'exemple affiché)
    dictionaries/site.fr.ts, site.en.ts # textes du site : accueil, navigation, à propos, pied de page
  lib/
    tools.ts                    # REGISTRE UNIQUE des outils : familles, « Et ensuite ? », parcours, outils populaires
    links.ts                    # liens vers les autres projets et réseaux
    <slug>/engine.ts            # moteur de calcul de l'outil
  app/
    sitemap.ts, robots.ts
    globals.css                 # variables couleur, slider, focus, .transition-lift / .hover-lift
    [locale]/
      layout.tsx                # <html>, metadata globale, Navbar, Footer, police Poppins (next/font)
      page.tsx                  # accueil : recherche, échelle de profondeur, parcours, familles, confiance, Maxime, FAQ
      outils/[famille]/page.tsx # page par famille (adresses : FAMILY_SLUGS dans lib/tools.ts), une ToolCard par outil
      a-propos/page.tsx         # qui fait les outils, #methode, #sources, #limites
      nitrox/page.tsx           # page outil de référence
      convertisseur/page.tsx    # page outil de référence (la plus récente, à copier)
  components/
    NitroxCalculator.tsx        # composant client de l'outil
    PressureConverter.tsx       # composant client de l'outil (StatCard, NumInput, onglets…)
    DisclaimerModal.tsx         # avertissement sécurité, à mettre sur chaque page outil
    Navbar.tsx, Footer.tsx, ToolSearch.tsx, ToolIcon.tsx, Brand.tsx
    ToolCard.tsx                # carte d'un outil : ToolVisual.tsx (dessin et exemple de résultat), question, ce qu'il permet
    ExperienceCard.tsx          # une expérience Aster (bandeau de l'accueil, pages par famille)
    ToolFrame.tsx               # ToolHeader et ToolOutro, en haut et en bas de chaque page outil
    home/Toolbox.tsx (ouverture : les 30 outils rangés par famille), home/Explorer.tsx (onglets par famille), home/DepthScrubber.tsx, home/Paths.tsx, home/useTabs.ts, home/AsterMarquee.tsx (expériences lues par src/lib/aster.ts, gardées 12 h), Aster.tsx, Team.tsx (Maxime et Étienne seulement)
public/
  og-<slug>.png                 # image Open Graph 1200×630 par outil
```

## Anatomie d'un outil (checklist d'intégration)

Un outil `<slug>` (slug en français, minuscules, tirets : `gas-blender`, `consommation`…) touche :

1. `src/components/<NomOutil>.tsx` : `'use client'`, logique de calcul pure en haut du fichier
   (fonctions sans état, constantes nommées), puis sous-composants, puis composant exporté.
   Tous les textes viennent d'une prop `labels` typée par le dictionnaire.
2. `src/app/[locale]/<slug>/page.tsx` : copie la structure de `convertisseur/page.tsx`
   (generateMetadata, JSON-LD WebApplication + BreadcrumbList + FAQPage, DisclaimerModal,
   fil d'Ariane, h1, composant, sections SEO).
3. `src/i18n/dictionaries/fr.ts` et `en.ts` : `metadata.<clé>`, bloc `<clé>` de l'outil,
   entrée dans `home.tools` (avec `id`), entrée dans `nav.links`.
4. `src/lib/tools.ts` : le slug dans sa famille (`FAMILIES`) et ses trois outils suivants (`NEXT`).
   L'accueil, le menu, la recherche, le middleware et le sitemap suivent tout seuls
   (ceci remplace les étapes `TOOLS_CONFIG`, `SLUGS`, `KNOWN_PAGES` citées dans `.claude/agents/`).
5. `src/components/ToolIcon.tsx` : une icône au trait pour le slug (pas d'emoji).
6. `cards.fr.ts` et `cards.en.ts` : la fiche de l'outil, et son dessin dans `ToolVisual.tsx`. `site.fr.ts` et `site.en.ts` : sa question dans `catalog.questions`, et des mots de recherche dans les alias si besoin.
7. `public/og-<slug>.png` (1200×630).

## Règles SEO (à respecter pour chaque outil)

- `metadata.<clé>.title` : le layout ajoute « | Orque Tools » (14 caractères). Viser **≤ 60 caractères au total**,
  mot-clé principal en tête (ex. « Gas blender plongée : calcul de gonflage nitrox »).
- `description` : **≤ 155 caractères**, avec le mot-clé et ce que l'outil donne concrètement.
- `alternates: getAlternates('/<slug>', locale)` : la canonical pointe vers la page **dans sa propre langue**.
- Partage : `...socialMeta(locale, '/<slug>', { title, description, image })` dans generateMetadata
  (Open Graph complet + Twitter/X ; sans ça, X affiche le titre et l'image de l'accueil).
- JSON-LD WebApplication + BreadcrumbList + FAQPage (FAQ identique au texte de la page).
- Contenu pédagogique et FAQ dans un `<details>` « Comprendre… », avec liens internes vers les autres outils.
- Après mise en ligne : vérifier sur tools.orque.co (titre, canonical FR/EN, og:image, sitemap, redirection /<slug>).

## Agents du projet (.claude/agents)

Pipeline pour publier un nouvel outil à partir d'un HTML brut : commande `/nouvel-outil`.

| Agent | Rôle |
|---|---|
| `optimiseur-code` | Porte le HTML/JS brut en composant React TS propre et performant |
| `verificateur-calculs` | Vérifie que les calculs de plongée du port donnent les mêmes résultats que l'original |
| `designer-orque` | Met en page au design Orque (tokens, composants, responsive, accessibilité) |
| `traducteur-i18n` | Extrait les textes, remplit fr.ts et en.ts, vérifie la parité des clés |
| `expert-seo` | Metadata, mots-clés, JSON-LD, contenu SEO, sitemap, image OG |
| `integrateur-site` | Branche l'outil partout (route, accueil, navbar, middleware, sitemap) |
| `controle-qualite` | tsc, lint, build, revue finale avant commit |

## Règles

- Les calculs sont liés à la sécurité des plongeurs : ne jamais changer une formule, une constante
  ou un arrondi sans le signaler explicitement.
- Langue par défaut : français. Les slugs d'URL restent en français dans les deux langues.
- Ne pas pousser sur `master` ni ouvrir de PR sans l'accord de Maxime ; travailler sur une branche `outil/<slug>`.
- Commandes : `npm run dev` (localhost:3000), `npm run build`, `npm run lint`, `npx tsc --noEmit`.
  ESLint (`eslint.config.mjs`, règles Next.js core-web-vitals + TypeScript) tourne aussi pendant
  `npm run build` : une erreur de lint fait échouer le déploiement Vercel.
