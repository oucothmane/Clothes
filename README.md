# Atelier Tenues — Ma Garde-Robe par Contexte & Associations de Couleurs

Application web mobile-first (HTML / CSS / JS Vanilla, sans dépendance) pour choisir ta tenue complète (**Haut + Bas + Chaussures + Veste/Doudoune**) selon le contexte (**Date / Casual**, **Boulot**, **Quotidien**, **Maison**, **Sport**) et ta charte d’associations de couleurs.

## Fonctionnalités

- **Choix du contexte (« Je m’habille pour… »)** : bascule instantanément entre **Date / Casual**, **Boulot**, **Quotidien**, **Maison**, **Sport** (ou **Tout**) pour n’afficher que les pièces adaptées.
- **Composer une tenue complète** : associe **Haut ↔ Bas** selon tes règles de couleurs, avec recommandation intelligente et sélection en 1 clic des **Chaussures** et **Vestes / Doudounes** adaptées au contexte.
- **Idée du jour** : génère une tenue complète cohérente dans le contexte actif (en respectant les saisons hiver / été).
- **Mon Dressing (32 pièces de base + objectifs Date / Casual & Boulot)** : Quotidien, Maison, Sport, Vestes/Doudounes et Chaussures pré-remplis, et Date / Casual (16 pièces) + Boulot (12 pièces) libres à compléter ; filtre par contexte, par catégorie (**Hauts**, **Bas**, **Vestes**, **Chaussures**) et par couleur avec sauvegarde locale (`localStorage`).
- **Shopping priorisé** : suit l’avancement de tes objectifs Date / Casual et Boulot et identifie automatiquement les hauts, bas et accessoires manquants selon le contexte (ou globalement), classés par ordre d’importance (nombre d’habits déjà possédés avec lesquels chaque couleur matche).
- **Export / Import JSON** : sauvegarde ou transfère facilement ton dressing d’un appareil à l’autre.

## Associations de couleurs configurées (7 hauts / 7 bas)

| Haut | Bas compatibles |
| --- | --- |
| **Blanc Cassé / Écru** | Marine foncé, Gris Anthracite, Noir, Kaki Foncé, Marron Chocolat, Beige Sable *(camaïeu clair / été)* |
| **Marron Chocolat** | Écru, Beige Sable, Gris Anthracite, Marine foncé |
| **Vert Kaki** | Écru, Beige Sable, Noir, Gris Anthracite, Marine foncé |
| **Bordeaux / Bourgogne** | Gris Anthracite, Noir, Marine foncé, Beige Sable, Écru |
| **Bleu Marine foncé** | Beige Sable, Écru, Kaki Foncé, Gris Anthracite *(chaussures claires ou marron)*, Marron Chocolat *(chic italien)* |
| **Gris Anthracite** | Écru, Beige Sable, Noir, Marine foncé, Kaki Foncé, Marron Chocolat |
| **Noir** | Beige Sable *(réchauffe le noir)*, Écru, Gris Anthracite, Kaki Foncé |

**Mariages bloqués automatiquement** : même couleur haut + bas *(y compris Noir + Noir et Gris + Gris)*, Noir + Marine foncé, Noir + Marron Chocolat, Bordeaux + Kaki Foncé, Bordeaux + Marron Chocolat, Kaki + Marron Chocolat.

## Lancer ou installer sur téléphone

- **En local** : ouvre directement `index.html` dans ton navigateur, ou lance `python3 -m http.server 8080`.
- **Sur téléphone (GitHub Pages)** :
  1. Push ce dépôt sur GitHub.
  2. Dans **Settings → Pages**, sélectionne la branche `main` et le dossier `/ (root)`.
  3. Ouvre l’URL GitHub Pages sur ton téléphone puis fais **Partager → Sur l’écran d’accueil** (iOS) ou **Ajouter à l’écran d’accueil** (Android).
