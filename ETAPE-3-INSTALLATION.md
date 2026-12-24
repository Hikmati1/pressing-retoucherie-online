# Étape 3 — Limitation centralisée des inscriptions

Cette archive contient les modifications locales. Rien n'a été envoyé à Supabase ou Vercel.

## Ce qui change

- La limite de 5 requêtes d'inscription par heure est maintenant partagée entre les instances du serveur grâce à PostgreSQL.
- L'adresse IP est transformée en empreinte HMAC avant stockage ; l'IP en clair n'est pas enregistrée.
- La table et la fonction SQL sont réservées au rôle serveur `service_role`.
- Si le limiteur n'est pas configuré, la route refuse temporairement l'inscription plutôt que de fonctionner sans protection.

## Configuration nécessaire avant un test local complet

1. Dans un terminal, générer un secret indépendant : `openssl rand -hex 32`.
2. Copier le résultat dans le fichier local `.env.local` sous la forme `RATE_LIMIT_SECRET=...` (ne jamais le mettre dans Git, dans le code client ou dans un message).
3. Dans un projet Supabase de test, exécuter uniquement le nouveau bloc de `supabase/schema.sql` qui crée `signup_rate_limits` et `consume_signup_rate_limit`.
4. Vérifier que `.env.local` contient les variables serveur Supabase habituelles, notamment `SUPABASE_SERVICE_ROLE_KEY`.
5. Lancer `npm ci`, puis `npx tsc --noEmit` et `npm run build`.
6. Tester six inscriptions valides avec la même IP de test : les cinq premières doivent être autorisées par le limiteur, la sixième doit recevoir HTTP 429. Attendre la fin de la fenêtre d'une heure ou utiliser une base de test réinitialisée pour refaire le test.

Ne pas exécuter le SQL sur la base de production et ne pas modifier les variables Vercel avant autorisation explicite.
