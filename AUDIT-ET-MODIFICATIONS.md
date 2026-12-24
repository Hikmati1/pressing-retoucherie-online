# Assib — audit et corrections locales de sécurité

## Périmètre
- Travail effectué sur une copie de l'archive remise dans la conversation.
- Aucun accès à Vercel, aucune commande de déploiement, aucune modification de Supabase.
- Identité visuelle vert foncé et or conservée.

## Première correction appliquée
Fichier : `app/admin/page.tsx`

- Suppression de l'option « Rester connecté sur cet appareil » qui enregistrait le mot de passe administrateur en clair dans `localStorage`.
- Suppression de la reprise automatique de connexion depuis cette valeur persistante.
- Nettoyage automatique de l'ancienne clé `pw-remember` à l'ouverture de l'administration, afin d'effacer une éventuelle ancienne valeur stockée par une version précédente.
- Cette première étape a ensuite été remplacée par une session serveur signée en cookie HttpOnly (voir deuxième étape ci-dessous).

## Transition entre les deux étapes
La première correction seule ne suffisait pas : le mot de passe restait dans `sessionStorage` et transitait en Bearer. La deuxième étape ci-dessous remplace ce mécanisme par un cookie HttpOnly sur l'ensemble des routes administratives.

## Vérifications
- Lecture et modification du code source effectuées.
- `npm ci --no-audit --no-fund` n'a pas terminé dans le temps disponible.
- L'installation a expiré puis le mode hors ligne a signalé un paquet absent du cache (`zip-stream`).
- Le compilateur TypeScript global a été lancé, mais les dépendances du projet (`next`, `react`, Supabase, types Node, etc.) étaient absentes : la vérification complète n'est donc pas concluante.
- Une transpilation syntaxique des sept fichiers modifiés a réussi. Un test isolé avec Supabase simulé valide la création/validation de session, le rejet d’un jeton modifié, l’invalidation après changement de mot de passe, le rejet de l’ancien Bearer et le contrôle d’origine. Cela ne remplace pas un build Next.js ni des tests d’intégration.

## À faire ensuite
1. Remplacer la limitation d'inscriptions en mémoire dans `app/api/signup/route.ts` par une solution persistante/centralisée.
2. Optimiser progressivement la page publique et le SEO, sans modifier les données clients.
3. Effectuer les tests locaux complets et vérifier les parcours de l'administration avec une base de test.
4. Le déploiement reste à la seule initiative du propriétaire.


## Deuxième étape — migration vers une session HttpOnly
- Ajout de `app/api/admin/session/route.ts` pour ouvrir et fermer une session.
- Les routes `/api/admin`, `/api/admin/stats`, `/api/admin/export` et `/api/admin/password` n'acceptent plus le mot de passe en Bearer : elles exigent le cookie signé `assib_admin_session`.
- Cookie `HttpOnly`, `SameSite=Strict`, `Secure` lorsque la requête est en HTTPS, durée maximale de 8 heures.
- La signature dépend du hash du mot de passe administrateur actuel ; un changement de mot de passe invalide les anciennes sessions.
- Les requêtes qui modifient les données contrôlent aussi l'origine HTTP.
- Le navigateur ne stocke plus le mot de passe dans `localStorage` ni `sessionStorage`.
- Secret de signature : `ADMIN_SESSION_SECRET` si défini ; à défaut, la clé serveur `SUPABASE_SERVICE_ROLE_KEY` est utilisée. Il est recommandé de définir un `ADMIN_SESSION_SECRET` aléatoire d'au moins 32 octets dans l'environnement serveur, sans jamais l'exposer au navigateur ni le committer. Exemple de génération locale : `openssl rand -hex 32`.
- Aucun accès à Vercel, aucune commande de déploiement, aucune modification de Supabase ou des données clients.

## Tests à exécuter avant toute utilisation
- Installation des dépendances puis `npx tsc --noEmit` et `npm run build`.
- Vérifier connexion, rechargement, déconnexion, expiration, changement du mot de passe et refus des anciens appels Bearer.
- Vérifier toutes les opérations de gestion clients, dépôts, paiements, exports et statistiques dans un environnement local relié à une base de test.
- Ne pas déployer cette archive avant validation complète.

## Étape suivante — limitation centralisée des inscriptions

- Remplacement du compteur mémoire par une fonction PostgreSQL atomique `consume_signup_rate_limit`, partagée entre instances Vercel.
- Limite : 5 tentatives par empreinte IP sur une fenêtre d'une heure.
- L'adresse IP n'est pas conservée en clair : seule une empreinte HMAC est stockée, avec un secret serveur `RATE_LIMIT_SECRET` indépendant (32 caractères minimum).
- La table est inaccessible aux rôles `anon` et `authenticated`; seule la clé serveur (`service_role`) peut exécuter la fonction.
- En cas de secret ou de fonction SQL manquants, l'inscription échoue temporairement (503) au lieu de désactiver silencieusement l'anti-spam.
- Une purge des empreintes de plus de 24 heures est effectuée par la fonction SQL.
- À appliquer manuellement dans Supabase avant toute mise en service : le bloc SQL ajouté à `supabase/schema.sql`; ajouter `RATE_LIMIT_SECRET` aux variables d'environnement du déploiement seulement après validation locale.
- Aucun déploiement ni changement distant effectué.
