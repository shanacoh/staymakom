-- Un seul code de réduction par commande, et chaque code une seule fois par client
-- (paiement des expériences seules).
--
-- Avant : le serveur relisait le code sans vérifier « déjà utilisé par ce client », ni à qui
-- appartient un crédit séjour, puis enregistrait l'utilisation APRÈS la commande, sans verrou.
-- Maintenant : le serveur « réserve » le code avant de créer le paiement, en une seule opération
-- verrouillée : vérification complète (validate_promo_code, contexte expériences seules), calcul de
-- la réduction, enregistrement de l'utilisation, compteur. Deux commandes simultanées sur le même
-- code passent l'une après l'autre ; la seconde est refusée si le client a déjà utilisé le code.
-- L'unicité (code, email) existait déjà dans promo_code_redemptions : elle reste le dernier rempart.
--
-- Aucune colonne existante modifiée. Ni le paiement des hôtels ni le webhook Revolut ne sont concernés.

begin;

create or replace function public.reserve_promo_code(
  p_code text,
  p_email text,
  p_booking_id uuid,
  p_base_price numeric
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row promo_codes%rowtype;
  v_check json;
  v_amount numeric;
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if p_code is null or trim(p_code) = '' or v_email = '' or p_booking_id is null then
    return json_build_object('valid', false, 'error', 'invalid_input');
  end if;

  -- Verrou sur le code : les commandes simultanées sur ce code attendent leur tour.
  select * into v_row from promo_codes where code = upper(trim(p_code)) for update;
  if not found then
    return json_build_object('valid', false, 'error', 'not_found');
  end if;

  -- Mêmes règles que l'écran (actif, dates, limite d'utilisations, déjà utilisé par ce client,
  -- crédit réservé aux expériences seules et à l'email de son propriétaire).
  v_check := validate_promo_code(p_code, v_email, 'standalone');
  if not coalesce((v_check->>'valid')::boolean, false) then
    return v_check;
  end if;

  v_amount := case
    when v_row.discount_type = 'fixed_amount'
      then least(coalesce(v_row.discount_amount, 0), greatest(coalesce(p_base_price, 0), 0))
    else round(greatest(coalesce(p_base_price, 0), 0) * coalesce(v_row.discount_pct, 0) / 100)
  end;

  insert into promo_code_redemptions (promo_code_id, email, booking_id, amount_discounted)
  values (v_row.id, v_email, p_booking_id, v_amount);

  update promo_codes set used_count = coalesce(used_count, 0) + 1 where id = v_row.id;

  return json_build_object(
    'valid', true,
    'id', v_row.id,
    'code', v_row.code,
    'kind', v_row.kind,
    'discount_type', v_row.discount_type,
    'discount_pct', v_row.discount_pct,
    'amount_discounted', v_amount
  );
exception when unique_violation then
  return json_build_object('valid', false, 'error', 'already_used_by_email');
end;
$$;

revoke all on function public.reserve_promo_code(text, text, uuid, numeric) from public, anon, authenticated;
grant execute on function public.reserve_promo_code(text, text, uuid, numeric) to service_role;

-- Libère le code réservé pour une commande qui n'a pas pu être créée (paiement impossible à
-- ouvrir, réservation non enregistrée) : le client garde son code.
create or replace function public.release_promo_code_reservation(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  with released as (
    delete from promo_code_redemptions where booking_id = p_booking_id returning promo_code_id
  )
  update promo_codes p
     set used_count = greatest(coalesce(p.used_count, 0) - 1, 0)
    from released
   where p.id = released.promo_code_id;
end;
$$;

revoke all on function public.release_promo_code_reservation(uuid) from public, anon, authenticated;
grant execute on function public.release_promo_code_reservation(uuid) to service_role;

commit;
