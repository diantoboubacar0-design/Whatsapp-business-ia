# Assistant IA — WhatsApp Diffusion AI

## Architecture
- Le tableau de bord appelle la fonction Supabase `ai-assistant` avec la session de l'utilisateur.
- La fonction vérifie le JWT avec Supabase Auth avant d'accepter la demande.
- La clé `OPENAI_API_KEY` reste dans les secrets du projet Supabase; elle n'est jamais exposée au navigateur ni à Git.
- Les requêtes utilisent l'API Responses officielle avec `store: false`.
- L'assistant rédige et conseille; il ne déclenche aucun envoi WhatsApp.

## Configuration requise
Ajouter dans Supabase Dashboard > Edge Functions > Secrets :
- `OPENAI_API_KEY` : clé API créée sur la plateforme OpenAI.
- `OPENAI_MODEL` : facultatif, par défaut `gpt-6.2-astra`.

L'abonnement ChatGPT et la facturation API OpenAI sont distincts. Un abonnement ChatGPT ne fournit pas automatiquement une clé API ni un crédit API.

## Déploiement
Déployer le dossier `supabase/functions/ai-assistant` dans le projet Supabase WhatsApp-Diffusion-AI. Garder la vérification JWT activée. Après ajout du secret, tester depuis le tableau de bord avec une session utilisateur connectée.

## Limites de cette phase
- L'assistant ne lit pas les contacts ni les conversations WhatsApp.
- Il ne peut pas envoyer, programmer ou lancer une campagne.
- La connexion Meta/WhatsApp et la coexistence du numéro restent une étape distincte, soumise à l'éligibilité Meta.
