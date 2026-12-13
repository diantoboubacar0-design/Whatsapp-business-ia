# État d'implémentation — WhatsApp Diffusion AI

## Architecture actuellement en place
- Interface statique responsive en français (index.html).
- Client Supabase avec clé publishable uniquement (src/supabase.js).
- Authentification e-mail/mot de passe et gestion de session (src/app.js).
- Base Supabase indépendante du projet ColiGo.
- Migrations SQL versionnées dans supabase/migrations/.

## Fonctionnalités déjà réalisées
- Inscription et connexion par e-mail.
- Contacts persistants : ajout, recherche, import CSV, export CSV.
- Validation et normalisation E.164, unicité par compte.
- Consentement par contact et journal automatique des changements.
- Désinscription et liste d'exclusion non supprimable par le client.
- Création de groupes et ajout de contacts aux groupes.
- Création de campagnes en brouillon.
- Sélection individuelle des destinataires consentants et non désinscrits.
- Enregistrement des destinataires du brouillon avec clé d'idempotence.
- RLS sur toutes les tables exposées, isolation par utilisateur.

## Non activé
- Aucun envoi de message WhatsApp réel.
- Aucun endpoint Graph API ni automatisation WhatsApp Web.
- Aucun worker, webhook Meta ou secret Meta configuré.
- Aucun paiement, abonnement ou fonctionnalité payante.

## Conditions avant la prochaine phase
1. Choisir le domaine public et le configurer dans Supabase Auth > URL Configuration.
2. Tester les e-mails de confirmation; configurer un SMTP externe si les limites du SMTP par défaut sont insuffisantes.
3. Obtenir et vérifier un compte Meta Business Platform et un numéro WhatsApp Business Platform.
4. Développer les fonctions serveur d'envoi et de webhook, avec secrets exclusivement côté serveur.
5. Tester les consentements, les exclusions, les doublons, les signatures webhook, les limites Meta et l'arrêt d'urgence.
6. Obtenir une validation explicite du propriétaire avant tout envoi réel ou publication.

## Environnement
- Supabase project ref : zszmxbiflhdongidkgph
- Région : eu-west-1
- SDK navigateur : @supabase/supabase-js@2.120.0
- Tests : npm test (syntaxe des modules et tests Node.js).
