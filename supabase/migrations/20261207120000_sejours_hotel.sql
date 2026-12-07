-- Chantier Offre · Prompt 8 : les séjours hôtel (07/12/2026)
--
-- Uniquement des AJOUTS : aucune colonne existante n'est supprimée, renommée ni modifiée.
--  1. experiences2.offer_type ('package' par défaut / 'sejour') + contrôle du tarif petit-déjeuner.
--  2. hotels2.nearby_standalone_ids : les 2-3 expériences seules conseillées « Autour de l'hôtel ».
--  3. Crédit expérience = un code de promo_codes (kind = 'stay_credit'), paliers dans admin_settings.
--  4. validate_promo_code : un crédit n'est accepté qu'au paiement des expériences seules, par son titulaire.
--
-- Rien ici ne touche HyperGuest, le calcul des prix, la majoration, les commissions, le paiement,
-- le webhook Revolut ni la logique qui confirme une réservation.

begin;

-- ════════════════════════════════════════════════════════════════════════════
-- 1. Type d'offre « package » / « séjour »
-- ════════════════════════════════════════════════════════════════════════════

alter table public.experiences2
  add column if not exists offer_type text not null default 'package',
  -- Dernière vérification « tarif petit-déjeuner » sur les 30 prochains jours (back-office).
  add column if not exists breakfast_rate_found boolean,
  add column if not exists breakfast_rate_dates integer,
  add column if not exists breakfast_rate_checked_at timestamptz;

do $$ begin
  alter table public.experiences2
    add constraint experiences2_offer_type_check check (offer_type in ('package', 'sejour'));
exception when duplicate_object then null; end $$;

comment on column public.experiences2.offer_type is
  'package (défaut, hôtel + activité) ou sejour (chambre avec petit-déjeuner + crédit expérience).';

-- Un séjour vend toujours le tarif avec petit-déjeuner (mécanisme existant preferred_board_type,
-- mode strict : sans tarif BB pour une date, la date est indisponible, sans repli sur la chambre seule).
-- Et un séjour ne peut pas être mis en ligne tant qu'aucun tarif petit-déjeuner n'a été trouvé.
create or replace function public.experiences2_sejour_rules()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.offer_type = 'sejour' then
    new.preferred_board_type := 'BB';
    if new.status::text = 'published'
       and coalesce(new.breakfast_rate_found, false) = false
       and (tg_op = 'INSERT'
            or old.status::text is distinct from 'published'
            or old.offer_type is distinct from 'sejour') then
      raise exception 'SEJOUR_SANS_PETIT_DEJEUNER: aucun tarif avec petit-déjeuner trouvé sur les 30 prochains jours, le séjour ne peut pas être publié'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists experiences2_sejour_rules on public.experiences2;
create trigger experiences2_sejour_rules
  before insert or update on public.experiences2
  for each row execute function public.experiences2_sejour_rules();

-- ════════════════════════════════════════════════════════════════════════════
-- 2. « Autour de l'hôtel »
-- ════════════════════════════════════════════════════════════════════════════

alter table public.hotels2
  add column if not exists nearby_standalone_ids uuid[] not null default '{}';

comment on column public.hotels2.nearby_standalone_ids is
  'Expériences seules conseillées autour de l''hôtel, dans l''ordre choisi (2 à 3). Vide = même région.';

-- Source unique pour la page séjour ET le mail de confirmation :
-- les expériences choisies (publiées, dans l'ordre), sinon 3 expériences publiées de la même région.
create or replace function public.get_hotel_nearby_experiences(p_hotel_id uuid)
returns table (
  id uuid, slug text, title text, title_fr text, title_he text,
  image text, city text, city_fr text, city_he text, base_price numeric, currency text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
  v_region uuid;
begin
  select h.nearby_standalone_ids, h.region_id into v_ids, v_region
  from hotels2 h where h.id = p_hotel_id;

  if coalesce(array_length(v_ids, 1), 0) > 0 then
    return query
      select s.id, s.slug, s.title, s.title_fr, s.title_he,
             (case when coalesce(s.thumbnail_image, s.hero_image) like 'http%' then coalesce(s.thumbnail_image, s.hero_image) end), s.city, s.city_fr, s.city_he, s.base_price, s.currency
      from standalone_experiences s
      where s.id = any(v_ids) and s.status = 'published'
      order by array_position(v_ids, s.id)
      limit 3;
    if found then return; end if;
  end if;

  if v_region is null then return; end if;

  return query
    select s.id, s.slug, s.title, s.title_fr, s.title_he,
           (case when coalesce(s.thumbnail_image, s.hero_image) like 'http%' then coalesce(s.thumbnail_image, s.hero_image) end), s.city, s.city_fr, s.city_he, s.base_price, s.currency
    from standalone_experiences s
    where s.region_id = v_region and s.status = 'published'
    order by s.display_order nulls last, s.created_at desc
    limit 3;
end;
$$;

grant execute on function public.get_hotel_nearby_experiences(uuid) to anon, authenticated, service_role;

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Crédit expérience (codes promo existants, étendus)
-- ════════════════════════════════════════════════════════════════════════════

alter table public.promo_codes
  add column if not exists kind text not null default 'promo',
  add column if not exists scope text not null default 'all',
  add column if not exists owner_email text,
  add column if not exists source_booking_hg_id uuid references public.bookings_hg(id) on delete set null,
  add column if not exists credit_nights integer,
  add column if not exists credit_notified_at timestamptz,
  add column if not exists deactivated_reason text;

do $$ begin
  alter table public.promo_codes add constraint promo_codes_kind_check check (kind in ('promo', 'stay_credit'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.promo_codes add constraint promo_codes_scope_check check (scope in ('all', 'standalone'));
exception when duplicate_object then null; end $$;

-- Un seul crédit par réservation de séjour, même si l'émission est tentée deux fois en même temps.
create unique index if not exists promo_codes_one_stay_credit_per_booking
  on public.promo_codes (source_booking_hg_id) where kind = 'stay_credit';

comment on column public.promo_codes.kind is 'promo (code classique) ou stay_credit (crédit expérience offert avec un séjour)';
comment on column public.promo_codes.scope is 'all (tout le site) ou standalone (paiement des expériences seules uniquement)';
comment on column public.promo_codes.owner_email is 'Si rempli : seul ce client peut utiliser le code';

-- Paliers modifiables dans le back-office (Codes promo > Crédits séjour).
insert into public.admin_settings (key, value)
values ('stay_credit_tiers', '[{"min_nights":1,"amount":150},{"min_nights":2,"amount":300},{"min_nights":3,"amount":400}]')
on conflict (key) do nothing;

-- Lecture publique des paliers (affichés sur la page séjour), sans ouvrir la table admin_settings.
create or replace function public.get_stay_credit_tiers()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_raw text;
  v_tiers jsonb;
begin
  select value into v_raw from admin_settings where key = 'stay_credit_tiers';
  begin
    v_tiers := v_raw::jsonb;
  exception when others then
    v_tiers := null;
  end;
  if v_tiers is null or jsonb_typeof(v_tiers) <> 'array' or jsonb_array_length(v_tiers) = 0 then
    v_tiers := '[{"min_nights":1,"amount":150},{"min_nights":2,"amount":300},{"min_nights":3,"amount":400}]'::jsonb;
  end if;
  return (
    select jsonb_agg(t order by (t->>'min_nights')::int)
    from jsonb_array_elements(v_tiers) t
  );
end;
$$;

grant execute on function public.get_stay_credit_tiers() to anon, authenticated, service_role;

create or replace function public.stay_credit_amount(p_nights integer)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select (t->>'amount')::numeric
  from jsonb_array_elements(public.get_stay_credit_tiers()) t
  where (t->>'min_nights')::int <= greatest(coalesce(p_nights, 1), 1)
  order by (t->>'min_nights')::int desc
  limit 1;
$$;

grant execute on function public.stay_credit_amount(integer) to anon, authenticated, service_role;

-- Émission du crédit d'une réservation de séjour.
-- Appelée UNIQUEMENT par nos fonctions serveur, APRÈS avoir vérifié auprès de Revolut que la
-- commande de la réservation est réellement payée (on ne se fie pas au statut « paid » posé à la
-- création de la réservation). Idempotente : renvoie le crédit déjà émis s'il existe.
create or replace function public.issue_stay_credit(p_booking_id uuid)
returns public.promo_codes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking record;
  v_amount numeric;
  v_code text;
  v_row public.promo_codes;
  v_attempt int := 0;
begin
  select b.id, b.customer_email, b.nights, b.checkout, b.status, b.is_cancelled, b.payment_status,
         e.offer_type
    into v_booking
  from bookings_hg b
  join experiences2 e on e.id = b.experience_id
  where b.id = p_booking_id
  for update of b;

  if not found then return null; end if;
  if v_booking.offer_type <> 'sejour' then return null; end if;
  if v_booking.is_cancelled or v_booking.status <> 'confirmed' or v_booking.payment_status <> 'paid' then return null; end if;
  if v_booking.customer_email is null or trim(v_booking.customer_email) = '' or v_booking.checkout is null then return null; end if;

  select * into v_row from promo_codes where kind = 'stay_credit' and source_booking_hg_id = p_booking_id;
  if found then return v_row; end if;

  v_amount := public.stay_credit_amount(v_booking.nights);
  if v_amount is null or v_amount <= 0 then return null; end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := 'STAY-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from promo_codes where code = v_code) or v_attempt > 10;
  end loop;

  insert into promo_codes (
    code, discount_type, discount_amount, discount_pct, valid_from, valid_until, max_uses, is_active,
    kind, scope, owner_email, source_booking_hg_id, credit_nights
  ) values (
    v_code, 'fixed_amount', v_amount, null, now(),
    -- Valable jusqu'à 30 jours après le check-out, fin de journée heure d'Israël.
    ((v_booking.checkout + 30)::timestamp + time '23:59:59') at time zone 'Asia/Jerusalem',
    1, true, 'stay_credit', 'standalone', lower(trim(v_booking.customer_email)), p_booking_id, v_booking.nights
  )
  on conflict (source_booking_hg_id) where kind = 'stay_credit' do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from promo_codes where kind = 'stay_credit' and source_booking_hg_id = p_booking_id;
  end if;
  return v_row;
end;
$$;

revoke all on function public.issue_stay_credit(uuid) from public, anon, authenticated;
grant execute on function public.issue_stay_credit(uuid) to service_role;

-- Séjour annulé ET remboursé : le crédit non utilisé est désactivé.
-- Ne bloque jamais la mise à jour de la réservation (erreur avalée, simple avertissement).
create or replace function public.bookings_hg_deactivate_stay_credit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.is_cancelled or new.status = 'cancelled')
     and (new.payment_status in ('refunded', 'partially_refunded')
          or new.refunded_at is not null
          or coalesce(new.refund_amount, 0) > 0) then
    update promo_codes p
       set is_active = false,
           deactivated_reason = 'Séjour annulé et remboursé',
           updated_at = now()
     where p.kind = 'stay_credit'
       and p.source_booking_hg_id = new.id
       and p.is_active
       and not exists (select 1 from promo_code_redemptions r where r.promo_code_id = p.id);
  end if;
  return null;
exception when others then
  raise warning 'bookings_hg_deactivate_stay_credit: %', sqlerrm;
  return null;
end;
$$;

drop trigger if exists bookings_hg_deactivate_stay_credit on public.bookings_hg;
create trigger bookings_hg_deactivate_stay_credit
  after update of status, is_cancelled, payment_status, refunded_at, refund_amount on public.bookings_hg
  for each row execute function public.bookings_hg_deactivate_stay_credit();

-- Le paiement des expériences seules enregistre l'utilisation du code dès la création de la commande,
-- avant le paiement. Si cette commande est abandonnée ou refusée sans avoir été payée, le crédit
-- redevient utilisable (sinon le client perdrait son crédit sur un simple échec de carte).
create or replace function public.standalone_bookings_release_stay_credit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.is_cancelled or new.status = 'cancelled')
     and not (coalesce(old.is_cancelled, false) or old.status = 'cancelled')
     and coalesce(new.payment_status, 'pending') in ('pending', 'failed', 'unpaid') then
    with released as (
      delete from promo_code_redemptions r
      using promo_codes p
      where r.booking_id = new.id and p.id = r.promo_code_id and p.kind = 'stay_credit'
      returning r.promo_code_id
    )
    update promo_codes p
       set used_count = greatest(p.used_count - 1, 0), updated_at = now()
      from released
     where p.id = released.promo_code_id;
  end if;
  return null;
exception when others then
  raise warning 'standalone_bookings_release_stay_credit: %', sqlerrm;
  return null;
end;
$$;

drop trigger if exists standalone_bookings_release_stay_credit on public.standalone_bookings;
create trigger standalone_bookings_release_stay_credit
  after update of status, is_cancelled, payment_status on public.standalone_bookings
  for each row execute function public.standalone_bookings_release_stay_credit();

-- Liste des crédits émis pour le back-office (admins uniquement).
create or replace function public.admin_list_stay_credits()
returns table (
  id uuid, code text, amount numeric, is_active boolean, deactivated_reason text,
  valid_until timestamptz, created_at timestamptz, credit_nights integer, credit_notified_at timestamptz,
  owner_email text, booking_id uuid, hg_booking_id text, customer_name text,
  checkin date, checkout date, experience_title text, hotel_name text,
  redeemed_at timestamptz, redeemed_amount numeric, redeemed_booking_id uuid, redeemed_experience_title text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'Accès réservé à l''équipe';
  end if;
  return query
    select p.id, p.code, p.discount_amount, p.is_active, p.deactivated_reason,
           p.valid_until, p.created_at, p.credit_nights, p.credit_notified_at,
           p.owner_email, b.id, b.hg_booking_id, b.customer_name,
           b.checkin, b.checkout, e.title, coalesce(h.name, b.hotel_name),
           r.redeemed_at, r.amount_discounted, r.booking_id, se.title
    from promo_codes p
    left join bookings_hg b on b.id = p.source_booking_hg_id
    left join experiences2 e on e.id = b.experience_id
    left join hotels2 h on h.id = b.hotel_id
    left join lateral (
      select rr.redeemed_at, rr.amount_discounted, rr.booking_id
      from promo_code_redemptions rr where rr.promo_code_id = p.id
      order by rr.redeemed_at desc limit 1
    ) r on true
    left join standalone_bookings sb on sb.id = r.booking_id
    left join standalone_experiences se on se.id = sb.standalone_experience_id
    where p.kind = 'stay_credit'
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_stay_credits() from public, anon;
grant execute on function public.admin_list_stay_credits() to authenticated, service_role;

-- ════════════════════════════════════════════════════════════════════════════
-- 4. Validation d'un code : un crédit séjour ne vaut qu'au paiement des expériences seules,
--    et seulement pour l'email du client à qui il a été offert.
--    p_context (nouveau, facultatif) : 'standalone' quand l'appel vient du paiement des expériences seules.
--    Les appels existants (p_code, p_email) gardent exactement le même comportement pour les codes classiques.
-- ════════════════════════════════════════════════════════════════════════════

drop function if exists public.validate_promo_code(text, text);

create or replace function public.validate_promo_code(p_code text, p_email text, p_context text default null)
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE
  v_code RECORD;
  v_already_used INTEGER;
BEGIN
  IF p_code IS NULL OR TRIM(p_code) = '' OR p_email IS NULL OR TRIM(p_email) = '' THEN
    RETURN json_build_object('valid', false, 'error', 'invalid_input');
  END IF;

  SELECT id, code, discount_type, discount_pct, discount_amount, valid_from, valid_until, max_uses, used_count, is_active,
         kind, scope, owner_email
  INTO v_code
  FROM promo_codes
  WHERE code = UPPER(TRIM(p_code));

  IF NOT FOUND THEN
    RETURN json_build_object('valid', false, 'error', 'not_found');
  END IF;

  IF NOT v_code.is_active THEN
    RETURN json_build_object('valid', false, 'error', 'inactive');
  END IF;

  IF v_code.valid_from > NOW() THEN
    RETURN json_build_object('valid', false, 'error', 'not_yet_valid');
  END IF;

  IF v_code.valid_until < NOW() THEN
    RETURN json_build_object('valid', false, 'error', 'expired');
  END IF;

  IF v_code.max_uses IS NOT NULL AND v_code.used_count >= v_code.max_uses THEN
    RETURN json_build_object('valid', false, 'error', 'max_uses_reached');
  END IF;

  -- Nouveau : code réservé aux expériences seules (crédit séjour).
  IF v_code.scope = 'standalone' AND COALESCE(p_context, '') <> 'standalone' THEN
    RETURN json_build_object('valid', false, 'error', 'not_found');
  END IF;

  -- Nouveau : code nominatif (crédit séjour) utilisable seulement avec l'email du client.
  IF v_code.owner_email IS NOT NULL AND LOWER(v_code.owner_email) <> LOWER(TRIM(p_email)) THEN
    RETURN json_build_object('valid', false, 'error', 'not_owner');
  END IF;

  SELECT COUNT(*) INTO v_already_used
  FROM promo_code_redemptions
  WHERE promo_code_id = v_code.id
    AND LOWER(email) = LOWER(TRIM(p_email));

  IF v_already_used > 0 THEN
    RETURN json_build_object('valid', false, 'error', 'already_used_by_email');
  END IF;

  RETURN json_build_object(
    'valid', true,
    'id', v_code.id,
    'code', v_code.code,
    'discount_type', v_code.discount_type,
    'discount_pct', v_code.discount_pct,
    'discount_amount', v_code.discount_amount
  );
END;
$function$;

grant execute on function public.validate_promo_code(text, text, text) to anon, authenticated, service_role;

commit;
