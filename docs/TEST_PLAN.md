# Plan de tests et critères d'acceptation

## Contacts
- Refuser un numéro sans indicatif international.
- Refuser les numéros en double après normalisation.
- Importer un CSV avec en-têtes et champs vides sans planter.
- Ne jamais considérer un consentement vide comme un accord.
- Exporter les contacts sans perdre le statut de consentement.

## Campagnes
- Un brouillon ne déclenche aucun appel réseau.
- Une campagne destinée aux contacts autorisés exclut tous les autres.
- Une campagne sans destinataire autorisé ne peut pas être préparée pour envoi.
- Une confirmation explicite est exigée avant toute future mise en file.
- Une même campagne ne doit pas envoyer deux fois au même destinataire.

## Désinscription
- Une désinscription exclut immédiatement le numéro des nouvelles campagnes.
- Une désinscription reçue par webhook doit être enregistrée et auditée.
- Un import ultérieur ne doit pas réactiver automatiquement un numéro désinscrit.

## Sécurité backend
- Un utilisateur ne peut lire ou modifier que ses propres données.
- Les secrets Meta ne sont jamais retournés au navigateur.
- Les webhooks rejettent les signatures invalides.
- Les événements répétés ne créent pas de doublons.
- Les erreurs Meta ne doivent jamais exposer le jeton d'accès.

## Publication
- Aucun envoi réel pendant les tests automatisés.
- Les tests utilisent des numéros de test et l'environnement Meta prévu à cet effet.
- La mise en production exige une revue humaine et une approbation explicite du propriétaire.