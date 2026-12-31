# Atelier Tenues — Ma Garde-Robe par Contexte & Associations de Couleurs

Application web mobile-first (HTML / CSS / JS Vanilla, sans dépendance) pour choisir ta tenue complète (**Haut + Bas + Chaussures + Veste/Doudoune**) selon le contexte (**Date / Casual**, **Boulot**, **Quotidien**, **Maison**, **Sport**) et ta charte d’associations de couleurs.

## Fonctionnalités

- **Choix du contexte (« Je m’habille pour… »)** : bascule instantanément entre **Date / Casual**, **Boulot**, **Quotidien**, **Maison**, **Sport** (ou **Tout**) pour n’afficher que les pièces adaptées.
- **Composer une tenue complète** : associe **Haut ↔ Bas** selon tes règles de couleurs, avec recommandation intelligente et sélection en 1 clic des **Chaussures** et **Vestes / Doudounes** adaptées au contexte.
- **Idée du jour** : génère une tenue complète cohérente dans le contexte actif (en respectant les saisons hiver / été).
- **Mon Dressing unifié (32 pièces de base + objectifs Date / Casual & Boulot)** : organisation directe par **contexte**, **catégorie** et **type de pièce** (ex. Date + Pull), vue instantanée des couleurs possédées (**J’ai**) et manquantes (**Manque**) avec filtre **Tout / J’ai / Manque**, et actions directes **Ajouter**, **Modifier** et **Supprimer** (sauvegarde locale `localStorage`).
- **Parfums (guide 100 % sur les habits, max 2 acquis)** : onglet dédié dans la barre de navigation regroupant les 2 maisons de référence (Yves Saint Laurent, Chanel) ainsi que la possibilité d’ajouter, modifier ou supprimer tes propres parfums (avec limite de 2 parfums acquis maximum), classés par occasion (**Boulot & sorties** / **Dates & intimité**) et saison (**☀️ Été** / **❄️ Hiver**), le mémo express, les zones où pschitter et les 3 réflexes spéciaux vêtements.
- **Export / Import JSON** : sauvegarde ou transfère facilement ton dressing d’un appareil à l’autre.

## Associations de couleurs configurées (7 bas / 7 hauts)

| Bas | Hauts compatibles |
| --- | --- |
| **Bleu nuit** | Ivoire, Azzurro, Tabac |
| **Sable** | Olive, Bleu nuit, Pétrole |
| **Crème** | Azzurro, Bordeaux, Pétrole |
| **Olive** | Ivoire, Tabac, Bleu nuit |
| **Chocolat** | Azzurro, Olive, Pétrole |
| **Anthracite** | Ivoire, Bordeaux, Olive |
| **Taupe** | Tabac, Bleu nuit, Bordeaux |

*Note : les anciennes couleurs déjà possédées (Quotidien, Maison, Sport) restent associables dans **Composer**.*

## Lancer ou installer sur téléphone

- **En local** : ouvre directement `index.html` dans ton navigateur, ou lance `python3 -m http.server 8080`.
- **Sur téléphone (GitHub Pages)** :
  1. Push ce dépôt sur GitHub.
  2. Dans **Settings → Pages**, sélectionne la branche `main` et le dossier `/ (root)`.
  3. Ouvre l’URL GitHub Pages sur ton téléphone puis fais **Partager → Sur l’écran d’accueil** (iOS) ou **Ajouter à l’écran d’accueil** (Android).
