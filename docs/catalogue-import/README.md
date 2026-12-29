# LIVZOO — préparation des catalogues réels

Périmètre validé : **Delle (90100) et communes voisines**. Catégories : généraliste (alimentation, restaurants, boulangeries, boucheries, fleurs, mode, optique, maison, beauté, bricolage et autres commerces).

## État technique après création du socle catalogue

Le projet Supabase dispose maintenant de quatre tables privées de préparation :

- `catalog_products` : identité produit, GTIN, marque, format, catégorie et statut de validation.
- `catalog_product_sources` : provenance, identifiant source, licence, attribution et enregistrement brut.
- `catalog_retail_locations` : points de vente physiques, sans les transformer en boutiques partenaires.
- `catalog_offers` : prix localisés, type de prix, dates de validité, preuve, statut de stock et date de vérification.

Les quatre tables ont RLS activé, aucune policy client et aucun privilège accordé à `anon` ou `authenticated`. Elles restent donc invisibles depuis l'application mobile jusqu'à la création d'un parcours d'administration et de lecture contrôlé. Aucune ligne produit, aucun prix et aucun stock n'ont été ajoutés.

Le SQL de référence est dans `catalogue-foundation.sql`. La taxonomie généraliste est dans `catalogue-taxonomy.csv` (86 catégories et sous-catégories : familles alimentaires, boissons, hygiène, entretien, animaux, maison, bricolage, mode, bébé, fleurs, loisirs et services). Supabase contient les 86 entrées dans `catalog_categories`.

Onze points de vente de Delle ont été préchargés dans `catalog_retail_locations` comme pistes non vérifiées : Intermarché, Lidl, ALDI, Bricomarché, Action, D’Elle Au Naturel, Maral et David, Des Racines et des Fleurs, Pharmacie des Cariatides, Les Halles Nature et DESTOCK’LAND. Ce référencement ne crée aucun partenariat et ne confirme aucun assortiment.

## État technique constaté avant import

Projet Supabase : `fgiblwnwmrhjvepbqedn`.

- `public.stores` : 0 boutique.
- `public.products` : 0 produit.
- `public.categories` : 5 catégories actives (Repas, Courses, Boulangerie, Fleurs et cadeaux, Commerces).
- RLS est activé sur les tables consultées.
- La lecture publique des boutiques est limitée aux boutiques `active`; les produits publics doivent être disponibles et rattachés à une boutique active.
- `store.js` désactive le paiement si `accepts_orders` est faux.
- Le schéma produit actuel contient notamment `store_id`, `category_id`, `name`, `description`, `price_cents`, `photo_url`, `is_available`, `stock_quantity`. Il ne conserve pas encore suffisamment de provenance, de GTIN, d'unité/format, de validité tarifaire ou de licence d'image pour un catalogue multi-sources fiable.

**Conséquence :** aucun produit ni commerce n'a été importé. Les commerces repérés sur le Web sont des pistes de référencement, pas des partenaires LIVZOO.

## Règles d'import non négociables

1. Ne jamais inventer un produit, un menu, un prix, un stock, une photo, une boutique partenaire ou une disponibilité.
2. Chaque ligne doit avoir une source précise, une date/heure de vérification, un identifiant de source (GTIN/EAN/SKU si disponible) et une unité/quantité explicite.
3. Un prix doit être localisé au point de vente concerné et marqué comme prix catalogue, prix promotionnel, prix en magasin ou prix Drive. Ne pas mélanger ces types.
4. Les prix doivent avoir une date de début/fin ou une date de dernière vérification. Les prix expirés sont masqués du parcours de commande.
5. Les photos et descriptions ne sont importées que si LIVZOO détient les droits nécessaires ou une licence de réutilisation compatible. Une URL d'image n'est pas une preuve de droit.
6. Les commerces repérés dans le registre ne deviennent pas des boutiques LIVZOO et ne prennent aucune commande sans validation explicite du statut commercial et des conditions de vente/livraison.
7. Importer d'abord en zone de prévisualisation/staging, dédoublonner, vérifier les prix, les formats et les droits, puis publier après contrôle. Ne pas écrire directement dans `stores` ou `products` depuis un fichier non vérifié.

## Sources et licences

### Enseignes

- **Intermarché Delle** : la page officielle du magasin confirme le Drive et la livraison locale. Le portail fournisseur Salsify/Intermarché décrit les canaux de partage de données produits. Les CGU Intermarché protègent ses textes, images, marques et bases de données et demandent une autorisation écrite expresse et préalable pour leur réutilisation commerciale. En conséquence, ne pas aspirer/republier en masse les fiches, photos ou descriptions sans accord/licence écrite. Commencer par demander un accès partenaire ou un export autorisé.
- **Lidl Delle, Aldi Delle, Netto Delle** : les catalogues publics servent à découvrir les offres et périodes, mais ne constituent pas une autorisation de réutiliser en masse leurs photos, textes ou bases produits. Pour les données complètes et les images, utiliser un flux autorisé ou une autorisation écrite. Les catalogues promotionnels ne sont pas un catalogue exhaustif du magasin.
- **Restaurants et commerces indépendants** : les cartes et prix doivent être relevés sur une source publique vérifiable et datée. Les photos et textes descriptifs ne sont pas copiés en bloc sans droits. À défaut, LIVZOO peut créer des descriptions factuelles originales et utiliser des photos prises/licenciées pour LIVZOO, après vérification des prix.

### Données ouvertes

- **Open Food Facts** : API v3 et exports pour les données produit alimentaires. Base sous ODbL, contenus individuels sous Database Contents License, images sous CC BY-SA. Il faut afficher l'attribution et respecter le partage à l'identique. Ne pas fusionner cette base ODbL avec un catalogue propriétaire fermé sans analyse de compatibilité : isoler le jeu de données et sa licence.
- **Open Prices** : API publique de prix, preuves photo et points de vente. Les prix sont contributifs et doivent être accompagnés de leur preuve, de leur date et du magasin exact. Utiliser les exports/API en respectant ODbL, attribution, limites de débit et User-Agent identifié. Une observation communautaire ne prouve pas le stock actuel.

## Ordre de travail

1. Registre des points de vente locaux et des sources publiques (fichier `sources.csv`).
2. Obtenir les flux/exportations autorisés des enseignes ou extraire uniquement les offres ponctuelles autorisées.
3. Préparer les cartes de restaurants et commerces à partir de menus publics vérifiables ; noter chaque date de relevé.
4. Utiliser Open Food Facts pour enrichir séparément les produits alimentaires (GTIN, nom, marque, format, allergènes/nutrition si présents, image sous licence).
5. Utiliser Open Prices comme référence complémentaire de prix, en gardant la preuve et l'horodatage.
6. Étendre le modèle produit pour la provenance et les licences, puis importer en staging.
7. Publier uniquement les produits vérifiés et les commerces validés, puis contrôler le rendu client et le total panier.

## Modèle de données à prévoir avant un import massif

Champs à ajouter ou à modéliser dans une table de provenance séparée : `source_type`, `source_name`, `source_url`, `source_record_id`, `gtin`, `sku`, `brand`, `net_quantity`, `unit`, `price_type`, `price_valid_from`, `price_valid_until`, `price_checked_at`, `stock_checked_at`, `image_license`, `image_attribution`, `reuse_permission_reference`, `import_batch_id`, `review_status`.

Les données issues d'Open Food Facts/Open Prices doivent rester séparables et clairement attribuées afin de respecter leurs licences.

## Fichiers

- `sources.csv` : registre des points de vente et sources repérés. Il ne crée aucun partenariat.
- `products-template.csv` : modèle de ligne produit.
- `menus-template.csv` : modèle de ligne carte/menu.
- Les modèles sont volontairement vides : aucune donnée commerciale n'est inventée.

## Import automatisé Open Food Facts

L'importeur utilise l'API de recherche v2 (la lecture produit reste disponible en v3, mais la recherche structurée est encore documentée en v2). Il limite chaque lot à 5 pages par catégorie, 100 références par page et espace les appels pour respecter les limites API.

Pour activer l'import depuis GitHub Actions, configurer dans les secrets du dépôt :
- `LIVZOO_SUPABASE_URL`
- `LIVZOO_SUPABASE_SERVICE_ROLE_KEY`

Puis lancer l'action **Importer le catalogue alimentaire LIVZOO**. Les lignes arrivent uniquement dans `catalog_products` et `catalog_product_sources`, avec le statut `needs_review`. Rien n'est publié dans `public.products`. Les données Open Food Facts restent identifiées sous `openfoodfacts_odbl`, avec attribution et obligation de partage à l'identique. Les images gardent une licence séparée et exigent une revue individuelle de l'attribution avant publication.

Le mode aperçu local n'écrit rien :
`node scripts/catalogue/import-open-food-facts.mjs`

Le mode import nécessite les variables d'environnement Supabase et l'option explicite :
`node scripts/catalogue/import-open-food-facts.mjs --apply`

## Classement en rayons LIVZOO

Les produits du staging possèdent désormais un `category_id` relié à `catalog_categories`. Le classement initial des 794 produits Open Food Facts a été appliqué en base et vérifié : aucun produit sans catégorie et aucun lien invalide. L'importeur renseigne également `category_id` pour les prochains imports. La taxonomie comporte des rayons et sous-rayons (alimentation, boissons, hygiène, entretien, animaux, maison, bricolage, mode, bébé, fleurs, loisirs et services).

Important : ce classement est une préparation du catalogue privé. Il ne rend pas les produits visibles ou commandables dans l'application. Les fiches restent `needs_review`; les prix et stocks locaux ne sont pas renseignés. L'affichage client doit utiliser une lecture publique contrôlée des catégories et ne proposer à la commande que les références validées et disponibles.
