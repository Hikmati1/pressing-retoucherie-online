-- ---------------------------------------------------------------------------
-- T256 — Numéros de reçus permanents
-- Exécution : éditeur SQL de Supabase (https://supabase.com/dashboard → SQL Editor)
--
-- Avant : le N° de reçu était une POSITION recalculée dans la liste chronologique.
-- Supprimer un dépôt décalait d'un cran les numéros suivants, et un numéro
-- pouvait être réutilisé : les reçus déjà imprimés ou envoyés devenaient faux.
--
-- Après : le numéro est STOCKÉ sur chaque dépôt (orders.recu_num), attribué une
-- seule fois à la création. Il ne change plus jamais et n'est jamais réutilisé,
-- même après une suppression (compteur monotone dans settings).
--
-- SANS DANGER pour les fiches clients : noms, téléphones, e-mails et fidélité
-- ne sont pas touchés — ce script ajoute une colonne aux dépôts, remplit les
-- numéros manquants et crée un index. Rejouable sans effet secondaire.
-- À exécuter de préférence à un moment calme (quelques secondes de verrou sur
-- les dépôts le temps du remplissage).
-- ---------------------------------------------------------------------------

BEGIN;

alter table public.orders add column if not exists recu_num integer;

-- Remplissage : le rang chronologique déjà affiché (ordre de création, tous
-- clients confondus) — les numéros déjà connus des clients restent identiques.
update public.orders o set recu_num = r.rn
from (select id, row_number() over (order by created_at, id) as rn from public.orders) r
where o.id = r.id and o.recu_num is null;

-- Un numéro = un dépôt, pour toujours (doublon impossible)
create unique index if not exists orders_recu_num_unique
  on public.orders (recu_num) where recu_num is not null;

-- Compteur du prochain numéro : initialisé une seule fois au maximum actuel ;
-- l'application l'augmente à chaque dépôt et ne le diminue jamais → un numéro
-- libéré par une suppression n'est pas réutilisé.
insert into public.settings (key, value)
select 'recu_num_dernier', coalesce((select max(recu_num) from public.orders), 0)::text
where not exists (select 1 from public.settings where key = 'recu_num_dernier');

COMMIT;
