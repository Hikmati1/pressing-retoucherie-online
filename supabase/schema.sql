-- Initialisation minimale. Ne contient aucune donnée client.
create table if not exists public.customers (
 id uuid primary key default gen_random_uuid(),
 full_name text not null,
 phone text,
 email text,
 orders_in_cycle integer not null default 0 check (orders_in_cycle between 0 and 5),
 rewards_redeemed integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.customers enable row level security;
-- Par défaut, aucune politique publique n'est créée : les visiteurs non autorisés
-- ne peuvent pas lire ni modifier les fiches. Ajouter ensuite des policies
-- strictement liées aux comptes commerçants authentifiés.
revoke all on public.customers from anon, authenticated;

-- Suivi détaillé des dépôts (novembre 2026)
alter table public.orders add column if not exists items jsonb;
alter table public.orders add column if not exists status text not null default 'depose';
alter table public.orders add column if not exists note text;

-- Récompense harmonisée -20 % (novembre 2026) : l'ancienne contrainte
-- n'acceptait que 10 ; on autorise 10 (historique) et 20 (offre en cours)
alter table public.rewards drop constraint if exists rewards_discount_percent_check;
alter table public.rewards add constraint rewards_discount_percent_check
  check (discount_percent in (10, 20));

-- Paiement des dépôts (novembre 2026) : montant total + statut payé
alter table public.orders add column if not exists montant numeric(10,2);
alter table public.orders add column if not exists paye boolean not null default false;
alter table public.orders add column if not exists paye_at timestamptz;

-- Suivi des paiements partiels (novembre 2026) : montant déjà reçu sur chaque dépôt
alter table public.orders add column if not exists montant_paye numeric(10,2) not null default 0;

-- Réglages de l'application (novembre 2026) : porte le hash scrypt du mot de passe admin
-- sous la clé 'admin_password' (bouton « Changer le mot de passe » de l'app admin).
-- Jamais de mot de passe en clair : uniquement "scrypt$<sel>$<empreinte>".
create table if not exists public.settings (
 key text primary key,
 value text not null,
 updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;

-- Anti-spam des inscriptions publiques : compteur partagé entre instances Vercel.
-- La clé est une empreinte HMAC de l'IP, jamais l'adresse IP en clair.
create table if not exists public.signup_rate_limits (
  key_hash text primary key check (length(key_hash) = 64),
  attempts integer not null default 0 check (attempts >= 0),
  window_started_at timestamptz not null default now()
);
create index if not exists signup_rate_limits_window_idx
  on public.signup_rate_limits (window_started_at);
alter table public.signup_rate_limits enable row level security;
revoke all on public.signup_rate_limits from public, anon, authenticated;

create or replace function public.consume_signup_rate_limit(
  p_key_hash text,
  p_limit integer default 5,
  p_window_seconds integer default 3600
)
returns table(allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_attempts integer;
  v_started_at timestamptz;
  v_now timestamptz := clock_timestamp();
begin
  if p_key_hash is null or length(p_key_hash) <> 64
     or p_limit < 1 or p_limit > 100
     or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters';
  end if;

  -- Nettoyage des empreintes inactives depuis plus de 24 h.
  delete from public.signup_rate_limits
   where window_started_at < v_now - interval '24 hours';

  insert into public.signup_rate_limits (key_hash, attempts, window_started_at)
  values (p_key_hash, 1, v_now)
  on conflict (key_hash) do update
    set attempts = case
          when public.signup_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then 1
          else least(public.signup_rate_limits.attempts + 1, p_limit + 1)
        end,
        window_started_at = case
          when public.signup_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then v_now
          else public.signup_rate_limits.window_started_at
        end
  returning public.signup_rate_limits.attempts, public.signup_rate_limits.window_started_at
       into v_attempts, v_started_at;

  return query select
    v_attempts <= p_limit,
    case when v_attempts <= p_limit then 0
         else greatest(1, ceil(extract(epoch from (v_started_at + make_interval(secs => p_window_seconds) - v_now)))::integer)
    end;
end;
$$;

revoke all on function public.consume_signup_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_signup_rate_limit(text, integer, integer) to service_role;

-- Remise fidélité −20 % déduite automatiquement (décembre 2026) : sur la commande
-- remisée, on conserve le prix AVANT remise et le pourcentage pour afficher le
-- détail (sous-total, remise, total à payer) sur le reçu imprimé, le SMS et la
-- carte fidélité du client. NULL = commande sans remise (cas général).
alter table public.orders add column if not exists montant_avant numeric(10,2);
alter table public.orders add column if not exists remise_pourcent integer;

-- Numéros de reçus PERMANENTS (décembre 2026) : le numéro est stocké sur chaque
-- dépôt ; supprimer un dépôt ne décale plus les suivants et ne réutilise jamais
-- un numéro (compteur monotone). Aucune donnée client n'est touchée.
alter table public.orders add column if not exists recu_num integer;
-- Attribution des numéros manquants : le rang chronologique déjà affiché (ordre
-- de création, tous clients confondus) — les reçus déjà imprimés restent justes.
update public.orders o set recu_num = r.rn
from (select id, row_number() over (order by created_at, id) as rn from public.orders) r
where o.id = r.id and o.recu_num is null;
create unique index if not exists orders_recu_num_unique
  on public.orders (recu_num) where recu_num is not null;
-- Compteur du prochain numéro : initialisé une seule fois au max actuel, jamais
-- diminué par la suite → un numéro libéré par une suppression n'est pas réutilisé.
insert into public.settings (key, value)
select 'recu_num_dernier', coalesce((select max(recu_num) from public.orders), 0)::text
where not exists (select 1 from public.settings where key = 'recu_num_dernier');
