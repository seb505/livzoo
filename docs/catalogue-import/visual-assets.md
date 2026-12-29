# LIVZOO — bibliothèque de visuels produits

## Objectif

Créer une identité visuelle homogène pour le catalogue LIVZOO, sans dépendre des photographies commerciales des enseignes. Les visuels générés servent à illustrer les fiches ; ils ne doivent jamais faire croire qu'ils représentent exactement un article, un emballage ou une portion réellement vendue lorsque ce n'est pas le cas.

## Trois types de visuels

| Type | Usage | Règle d'affichage |
|---|---|---|
| Photo LIVZOO | Produit réellement photographié par LIVZOO | Peut représenter l'article photographié ; conserver la date et l'auteur |
| Image sous licence | Image fournisseur ou base ouverte avec droits compatibles | Conserver licence, attribution, source et éventuelles obligations de partage |
| Illustration générée | Visuel original créé pour illustrer une catégorie ou un produit générique | Afficher « Illustration » ; ne pas présenter comme preuve de l'emballage, du contenu ou de la disponibilité |

## Règles de fidélité

- Ne jamais générer un faux emballage portant une marque réelle, un faux logo de magasin, un faux label qualité ou une certification.
- Pour un article de marque, utiliser le nom, le format et le code-barres vérifiés dans les champs textuels. Le visuel généré reste générique et ne doit pas imiter l'emballage exact.
- Ne pas générer d'allégations alimentaires, nutritionnelles, bio, origine, allergènes ou poids non vérifiés.
- Pour les plats, préciser qu'une image est illustrative si la recette, le dressage ou la portion ne sont pas garantis.
- Ne pas utiliser une image générée pour faire croire qu'un produit est en stock.
- Ne jamais réutiliser une photographie de catalogue ou de site marchand sans licence ou autorisation appropriée.

## Direction artistique

- Format principal : carré 1:1, adapté aux cartes mobiles.
- Fond clair, neutre et constant ; lumière douce de studio.
- Produit isolé, centré, entièrement visible, sans texte décoratif ni prix incrusté.
- Cadrage et échelle cohérents au sein d'une même catégorie.
- Images légères au format WebP/AVIF après validation, avec texte alternatif descriptif.
- Les bannières et visuels de catégorie peuvent avoir un format paysage distinct.

## Métadonnées à conserver pour chaque fichier

- `asset_id`
- `product_id` ou `category_id`
- `asset_type` : `livzoo_photo`, `licensed_image` ou `generated_illustration`
- `storage_path`
- `source_name` et `source_url`, si applicable
- `license_name`, `license_url` et `attribution_text), si applicable
- `creator` et `created_at`
- `review_status` : `pending`, `approved`, `rejected`
- `alt_text`
- `illustrative_disclaimer` : booléen

## Contrôle avant publication

1. Vérifier que le visuel correspond à la catégorie et ne comporte pas de texte ou marque inventés.
2. Comparer les informations factuelles visibles avec la fiche produit.
3. Vérifier les droits et conserver la preuve de licence ou d'autorisation.
4. Vérifier le rendu sur téléphone : recadrage, lisibilité, poids et contraste.
5. Pour une illustration, afficher clairement la mention « Illustration non contractuelle » sur la fiche produit.
6. Refuser toute image trompeuse ou dont la provenance/droits sont inconnus.

## Processus de production

1. Constituer une liste de produits prioritaires avec nom, marque, format et GTIN vérifiés.
2. Choisir le type de visuel autorisé pour chaque fiche.
3. Générer les illustrations génériques par lots homogènes, sans marque ni emballage inventé.
4. Faire valider chaque image avant son ajout à la bibliothèque.
5. Stocker les fichiers et métadonnées séparément des prix et des stocks.
6. Publier les visuels approuvés uniquement après contrôle du rendu mobile.

Aucun visuel de démonstration n'est automatiquement associé à un produit réel. Aucun prix, stock ou partenariat ne peut être déduit d'une image.
