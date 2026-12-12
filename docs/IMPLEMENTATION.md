# Plan technique — WhatsApp Diffusion AI

## État actuel

Le dépôt contient une interface de démonstration statique. Les contacts et brouillons sont enregistrés dans le stockage local du navigateur. Ce stockage n'est ni un compte utilisateur, ni une base de données synchronisée, ni une sauvegarde. L'interface ne transmet aucun message.

## Architecture cible

1. **Interface web** : authentification, carnet de contacts, groupes, campagnes, aperçu et historique.
2. **API backend** : contrôle de session, validation des données, règles de consentement, création de campagnes et file d'envoi.
3. **Base de données** : utilisateurs, contacts, preuves de consentement, désinscriptions, groupes, campagnes, destinataires et événements de statut.
4. **Worker d'envoi** : traite une file avec limitation de débit, idempotence et reprises contrôlées.
5. **WhatsApp Business Platform Cloud API** : envoi via l'API officielle Meta.
6. **Webhook** : réception et validation des événements de statut et des messages entrants.

Le navigateur ne communique jamais directement avec Graph API et ne reçoit jamais le jeton Meta.

## Modèle de données prévu

- `profiles` : compte propriétaire et paramètres.
- `contacts` : nom, numéro normalisé E.164, statut actif ou désinscrit.
- `consents` : contact, finalité, source, date et preuve de l'accord.
- `groups` et `group_members` : segmentation des contacts.
- `campaigns` : nom, contenu ou modèle Meta, statut, date planifiée et créateur.
- `campaign_recipients` : destinataire, statut, identifiant Meta et clé d'idempotence.
- `message_events` : événements envoyés, livrés, lus ou échoués.
- `suppressions` : numéros exclus après désinscription ou demande de blocage.

Les numéros seront uniques par propriétaire après normalisation. Les preuves de consentement et les événements d'envoi seront conservés séparément pour audit.

## Garde-fous avant tout envoi

Un destinataire est éligible uniquement si :
- le numéro est valide et normalisé ;
- le consentement correspondant à la finalité de la campagne est présent ;
- le contact n'est pas désinscrit, bloqué ou supprimé ;
- le destinataire n'a pas déjà reçu cette campagne selon sa clé d'idempotence ;
- le contenu respecte les règles de la plateforme et, lorsque requis, utilise un modèle approuvé ;
- les limites et règles de qualité de Meta permettent l'envoi.

Un arrêt d'urgence doit pouvoir suspendre toutes les campagnes. Chaque campagne doit être prévisualisée et confirmée par l'utilisateur avant son lancement.

## Intégration Meta

L'API cible est WhatsApp Business Platform Cloud API. Les requêtes d'envoi utilisent le point d'accès Graph API `/{PHONE_NUMBER_ID}/messages` avec le jeton détenu exclusivement côté serveur. La version Graph API doit être choisie et vérifiée au moment du déploiement, et non supposée à partir de cet exemple.

Les modèles de messages sont gérés et approuvés dans les outils Meta. Les statuts seront mis à jour à partir des webhooks après validation cryptographique de la signature de requête. Le jeton de vérification du webhook et le secret de l'application seront stockés dans les secrets de l'hébergeur.

Référence officielle : https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/

## Phases restantes

1. Ajouter authentification et base de données avec règles d'accès par propriétaire.
2. Ajouter import CSV robuste, groupes et sélection individuelle.
3. Ajouter consentement détaillé, désinscription et liste d'exclusion.
4. Ajouter campagnes planifiées, file d'attente et historique.
5. Ajouter le backend Meta en mode test, sans diffusion de masse.
6. Ajouter webhook signé et statuts réels.
7. Réaliser les tests de sécurité, de doublons, d'échec et de reprise.
8. Activer l'envoi réel uniquement après validation explicite.

## Limites de cette version

Ne pas considérer les compteurs de l'interface comme des statistiques réelles. Ne pas ajouter de vrais identifiants Meta dans le dépôt. Ne pas fusionner ou déployer une version qui active un envoi réel sans revue dédiée.