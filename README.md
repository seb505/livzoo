# LIVZOO

Plateforme de livraison locale, prototype mobile-first.

## Publication
Le site est servi par GitHub Pages via GitHub Actions. Le workflow publie les fichiers statiques à chaque push sur `main`.

## État fonctionnel
- Interface web progressive installable (PWA) sur HTTPS.
- Catalogue connecté à Supabase.
- Authentification et gestion de profil/adresses.
- Panier local.
- La commande réelle reste à finaliser : déploiement de la RPC SQL, configuration des frais, paiement et tests opérationnels requis.

Ne jamais exposer une clé `service_role` dans le navigateur.