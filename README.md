# WhatsApp Diffusion AI

Tableau de bord web indépendant pour gérer des contacts ayant donné leur accord et préparer des campagnes via la WhatsApp Business Platform officielle de Meta.

## Fonctionnalités disponibles
- Inscription et connexion par e-mail et mot de passe.
- Stockage en ligne privé des contacts et campagnes avec Supabase.
- Ajout manuel, import CSV, export CSV et recherche des contacts.
- Enregistrement des consentements et désinscription avec liste d'exclusion.
- Création de groupes et ajout de contacts aux groupes.
- Création de campagnes en brouillon et aperçu du message.
- Interface responsive en français.

## Sécurité
- Chaque compte ne voit que ses propres données (RLS).
- La clé publishable Supabase est utilisée dans le navigateur; aucune clé service_role n'est exposée.
- Les consentements sont enregistrés et les désinscriptions sont exclues.
- Aucun jeton Meta n'est demandé dans le navigateur ou stocké dans Git.
- Aucun envoi WhatsApp réel n'est possible dans cette version.
- Pas d'automatisation WhatsApp Web, de scraping ni de contournement des règles Meta.

## Projet Supabase
Voir [docs/SUPABASE_BACKEND.md](docs/SUPABASE_BACKEND.md) et les migrations dans `supabase/migrations`.

## Démarrage
Le tableau de bord est statique. Ouvrir `index.html` via un serveur HTTP local ou un hébergement statique HTTPS. Les navigateurs doivent autoriser le chargement du module Supabase depuis jsDelivr.

## Prochaine phase
L'intégration Meta Cloud API, les webhooks et le worker d'envoi nécessitent un backend serveur et une configuration Meta Business vérifiée. L'envoi réel restera désactivé jusqu'à validation explicite.
