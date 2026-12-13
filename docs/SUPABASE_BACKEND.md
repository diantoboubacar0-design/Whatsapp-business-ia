# Backend Supabase — WhatsApp Diffusion AI

## Projet indépendant
- Projet : WhatsApp-Diffusion-AI
- Référence : zszmxbiflhdongidkgph
- Région : eu-west-1 (Europe, Irlande)
- Organisation : Coligo
- Offre relevée à la création : Free
- Devis de création du projet : 0 USD/mois

Le projet ne partage aucune table ni donnée avec ColiGo.

## Base de données
Tables créées : profiles, contacts, contact_groups, group_members, consent_events, suppressions, campaigns, campaign_recipients et message_events.

Toutes les tables publiques ont RLS activé. Les politiques filtrent par utilisateur connecté. Les tables d'audit et de suivi sont en lecture seule pour le navigateur, sauf ajout d'événements de consentement et de suppressions. Les numéros sont validés en format E.164 et uniques par propriétaire.

Un profil est créé automatiquement après inscription. Les changements de consentement sont inscrits automatiquement dans le journal d'audit. La sélection de destinataires d'un brouillon est limitée aux contacts du compte qui ont un consentement actif et ne figurent pas dans la liste d'exclusion. Les campagnes restent des brouillons; aucune file d'envoi ni aucun endpoint Meta n'est activé.

## Configuration navigateur
Le client utilise uniquement l'URL du projet et une clé publishable Supabase. Cette clé est conçue pour être publique; la sécurité repose sur Auth, les grants et RLS. Ne jamais exposer une clé secret/service_role.

## Authentification
L'application propose l'inscription et la connexion par e-mail et mot de passe. L'inscription utilise la confirmation par e-mail selon les paramètres Auth du projet. Aucun login par téléphone/SMS n'est implémenté.

## Limites et prochaines étapes
- Configurer le domaine final dans Auth > URL Configuration avant de publier.
- Vérifier l'envoi des e-mails d'authentification et, si nécessaire, configurer un SMTP personnalisé.
- Connecter Meta Cloud API uniquement côté serveur, avec secrets dans Edge Function Secrets.
- Vérifier signature webhook, consentement, désinscription, limites de débit, idempotence et arrêt d'urgence.
- Aucun message réel ne doit partir avant tests et approbation explicite du propriétaire.

## Référence SDK
Le navigateur charge @supabase/supabase-js 2.120.0 depuis jsDelivr avec version épinglée.
