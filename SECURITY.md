# Politique de sécurité

## Règles obligatoires

- Ne jamais placer un jeton Meta, un secret d'application, un mot de passe ou une clé privée dans le navigateur, dans un fichier suivi par Git ou dans une capture d'écran publique.
- Ne jamais envoyer de message à un contact sans consentement explicite et traçable.
- Respecter immédiatement toute demande de désinscription et exclure le numéro de toute campagne future.
- Ne pas utiliser d'automatisation WhatsApp Web, de scraping ou de contournement des limites Meta.
- Ne pas activer l'envoi réel avant les tests en environnement contrôlé et une validation explicite du propriétaire.

## Gestion des secrets

Les secrets seront ajoutés uniquement dans le gestionnaire de secrets de l'hébergeur backend. Le fichier `.env.example` ne contient que des noms de variables et des valeurs fictives.

Variables prévues :
- `META_ACCESS_TOKEN`
- `META_PHONE_NUMBER_ID`
- `META_WABA_ID`
- `META_APP_SECRET`
- `META_WEBHOOK_VERIFY_TOKEN`

Ne jamais partager leurs vraies valeurs dans une conversation ou un dépôt GitHub.

## Signalement

En cas de découverte d'un secret publié, révoquer ou renouveler immédiatement le secret dans Meta, puis supprimer la valeur de l'historique Git selon la procédure appropriée.