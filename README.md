# Atelier Tenues — Ma Garde-Robe par Contexte & Associations de Couleurs

Application web mobile-first (HTML / CSS / JS Vanilla, sans dépendance) pour choisir ta tenue complète (**Haut + Bas + Chaussures + Veste/Doudoune**) selon le contexte (**Date / Casual**, **Boulot**, **Quotidien**, **Maison**, **Sport**) et ta charte d’associations de couleurs.

## Fonctionnalités

- **Choix du contexte (« Je m’habille pour… »)** : bascule instantanément entre **Date / Casual**, **Boulot**, **Quotidien**, **Maison**, **Sport** (ou **Tout**) pour n’afficher que les pièces adaptées.
- **Composer une tenue complète** : associe **Haut ↔ Bas** selon tes règles de couleurs, avec recommandation intelligente et sélection en 1 clic des **Chaussures** et **Vestes / Doudounes** adaptées au contexte.
- **Idée du jour** : génère une tenue complète cohérente dans le contexte actif (en respectant les saisons hiver / été).
- **Mon Dressing (32 pièces de base + objectifs Date / Casual & Boulot)** : Quotidien, Maison, Sport, Vestes/Doudounes et Chaussures pré-remplis, et Date / Casual (16 pièces) + Boulot (12 pièces) libres à compléter ; filtre par contexte, par catégorie (**Hauts**, **Bas**, **Vestes**, **Chaussures**) et par couleur avec sauvegarde locale (`localStorage`).
- **Parfums (guide 100 % sur les habits, max 2 acquis)** : onglet dédié dans la barre de navigation regroupant les 2 maisons de référence (Yves Saint Laurent, Chanel) ainsi que la possibilité d’ajouter, modifier ou supprimer tes propres parfums (avec limite de 2 parfums acquis maximum), classés par occasion (**Boulot & sorties** / **Dates & intimité**) et saison (**☀️ Été** / **❄️ Hiver**), le mémo express, les zones où pschitter et les 3 réflexes spéciaux vêtements.
- **Shopping priorisé (accessible dans le menu principal)** : suit l’avancement de tes objectifs Date / Casual et Boulot et identifie automatiquement les hauts, bas et accessoires manquants selon le contexte (ou globalement), classés par ordre d’importance (nombre d’habits déjà possédés avec lesquels chaque couleur matche).
- **Export / Import JSON** : sauvegarde ou transfère facilement ton dressing d’un appareil à l’autre.

## Associations de couleurs configurées (7 hauts / 7 bas)

| Haut | Bas compatibles |
| --- | --- |
| **Blanc Cassé / Écru** | Marine foncé, Gris Anthracite, Noir, Kaki Foncé, Marron Chocolat, Beige Sable *(camaïeu clair / été)* |
| **Camel** | Marine foncé, Noir *(contraste chaud)*, Blanc Cassé / Écru, Gris Anthracite, Kaki Foncé, Marron Chocolat *(camaïeu terreux)* |
| **Marron Chocolat** | Blanc Cassé / Écru, Beige Sable, Gris Anthracite, Marine foncé |
| **Vert Kaki** | Blanc Cassé / Écru, Beige Sable, Noir, Gris Anthracite, Marine foncé |
| **Bordeaux** | Gris Anthracite, Noir, Marine foncé, Beige Sable, Blanc Cassé / Écru |
| **Bleu Marine foncé** | Beige Sable, Blanc Cassé / Écru, Kaki Foncé, Marron Chocolat *(chic italien)*, Gris Anthracite *(chaussures claires ou marron)* |
| **Noir** | Beige Sable *(réchauffe le noir)*, Blanc Cassé / Écru, Gris Anthracite, Kaki Foncé |

**Mariages bloqués automatiquement** : même couleur haut + bas *(y compris Noir + Noir)*, Noir + Marine foncé, Marron Chocolat + Noir, Marron Chocolat + Kaki Foncé, Bordeaux + Kaki Foncé, Bordeaux + Marron Chocolat, Camel + Beige Sable.

*Note : les anciennes pièces déjà possédées en **Gris Anthracite (haut)** restent associables dans **Composer** jusqu'à leur usure, mais sont retirées de la palette par défaut et des recommandations **Shopping**.*

## Lancer ou installer sur téléphone

- **En local** : ouvre directement `index.html` dans ton navigateur, ou lance `python3 -m http.server 8080`.
- **Sur téléphone (GitHub Pages)** :
  1. Push ce dépôt sur GitHub.
  2. Dans **Settings → Pages**, sélectionne la branche `main` et le dossier `/ (root)`.
  3. Ouvre l’URL GitHub Pages sur ton téléphone puis fais **Partager → Sur l’écran d’accueil** (iOS) ou **Ajouter à l’écran d’accueil** (Android).
