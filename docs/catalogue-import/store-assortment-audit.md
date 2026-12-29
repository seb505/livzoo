# Recensement physique des produits LIVZOO

## Objectif
Construire progressivement un catalogue aussi complet que possible des références réellement rencontrées à Intermarché SUPER Delle et Lidl Delle. Le recensement est distinct du relevé de prix : un article peut être ajouté au catalogue sans prix, puis son prix peut être vérifié ultérieurement.

## Méthode de relevé en magasin
1. Parcourir le magasin rayon par rayon, sans supposer qu'un assortiment national est identique à celui de Delle.
2. Pour chaque référence, scanner le code-barres (GTIN/EAN) quand il existe.
3. Enregistrer le nom exact, la marque, le format/poids/volume et la variante (parfum, couleur, taille, modèle).
4. Indiquer le rayon et le magasin dans lequel l'article a été observé.
5. Le prix est facultatif lors du premier passage. S'il est saisi, noter la date et distinguer prix normal et promotion.
6. Ne pas prendre de photo d'étiquette, de personne ou de document privé. Pour les photos produit, utiliser uniquement des images dont les droits de réutilisation sont vérifiés.

## Règles de qualité
- Une variante ou un format différent constitue une référence distincte si le GTIN diffère.
- Ne pas inventer de GTIN. Si aucun code-barres n'est disponible, laisser le champ vide et documenter le produit dans notes.
- Ne pas fusionner deux produits simplement parce que leur nom se ressemble.
- Ne pas confondre « observé en magasin » avec « actuellement en stock » : l'observation prouve seulement que l'article a été vu à la date du relevé.
- Le prix doit toujours être accompagné d'une date d'observation. Les promotions doivent avoir une date de fin si elle est indiquée.
- Les articles issus d'Open Food Facts restent des références de base à vérifier localement, pas une preuve d'assortiment à Delle.

## Statuts recommandés
- needs_review : importé ou saisi, pas encore contrôlé.
- physically_seen : référence effectivement vue en rayon à la date notée.
- price_checked : prix relevé sur étiquette à la date notée.
- discontinued_or_not_seen : non retrouvé lors d'un passage ultérieur; ne pas supprimer automatiquement.
- image_rights_pending : photo présente mais droits/attribution pas encore validés.

## Fichier de saisie
Utiliser `store-assortment-scan-template.csv`. Une ligne correspond à une référence dans un magasin. Les deux magasins ont des assortiments distincts et doivent conserver leurs propres lignes.

## Limites à annoncer au client
Le catalogue peut être très vaste, mais il ne faut jamais promettre qu'il contient « tout le magasin » avant un inventaire physique complet et actualisé. Le catalogue ne garantit ni stock instantané ni prix final. La commande reste soumise à vérification et accord du client.
