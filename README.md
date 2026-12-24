# Pressing & Retoucherie — base de déploiement

Ce dépôt est un **socle de démarrage**, pas encore une application de production complète. Il contient une page publique, un schéma de base de données fermé par défaut et les instructions de déploiement. N'importez pas de données clients avant d'avoir finalisé l'authentification, les règles d'accès et les tests.

## Choix techniques
- Next.js pour le site.
- Supabase (PostgreSQL) pour les données et l'authentification.
- Vercel pour l'hébergement.
- La clé publishable peut être côté navigateur, mais jamais une clé `service_role` ou un secret.

## Étapes de mise en ligne
1. Créez un projet Supabase sur https://database.new.
2. Dans **SQL Editor**, exécutez `supabase/schema.sql`. La table est volontairement inaccessible aux rôles publics tant que les règles d'accès ne sont pas configurées.
3. Récupérez l'URL du projet et la clé publishable dans le panneau **Connect** de Supabase.
4. Importez ce dossier dans un dépôt GitHub, puis importez ce dépôt dans https://vercel.com/new.
5. Dans Vercel → Settings → Environment Variables, ajoutez `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Redéployez.
6. Vérifiez la page publique, le HTTPS et les paramètres d'authentification avant toute utilisation réelle.

## À compléter avant la mise en production
- Authentification du commerçant et contrôle de rôle.
- Portail client à accès individuel et QR code signé (ne jamais exposer les coordonnées personnelles dans un QR).
- Fonctions serveur transactionnelles pour incrémenter les commandes et consommer la remise de 10 % sans double utilisation.
- Politiques RLS par utilisateur/boutique et tests positifs/négatifs.
- Mentions légales, politique de confidentialité, durée de conservation et procédure d'exercice des droits RGPD.
- Sauvegardes, journalisation, tests mobile et tests de sécurité.

## Développement local
```bash
npm install
cp .env.example .env.local
# Remplir les deux variables avec les valeurs Supabase
npm run dev
```
Ouvrir http://localhost:3000.

## Déploiements
- 05/11/2026 : Séparation des clients (En cours / Tout rendu) sur le tableau de bord.
