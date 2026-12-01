-- Commission « pourcentage avec un minimum par personne » (ex. 20 %, minimum 50 ₪ par personne).
-- Facultatif : sans minimum, rien ne change (ni libellé, ni calcul, ni signature à refaire).
-- Le minimum ne vaut que pour la commission en pourcentage du partenaire, jamais pour un hôtel.

alter table public.providers
  add column commission_min numeric,
  add constraint providers_commission_min_check check (
    commission_min is null or (commission_min > 0 and commission_type = 'percent' and provider_type <> 'hotel'));
comment on column public.providers.commission_min is
  'Commission minimum par personne (ILS), avec une commission en pourcentage : la plus grande des deux s''applique. Vide = aucun minimum.';

-- Prix fournisseur déduit, avec le minimum : prix public moins la plus grande des deux parts.
create function public.partner_derived_supplier_price(p_public numeric, p_type text, p_value numeric, p_unit text, p_min numeric)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case
    when p_public is null or p_type is null or p_value is null then null
    when p_type = 'percent' and p_min is not null then round(greatest(p_public - greatest(p_public * p_value / 100, p_min), 0), 2)
    else public.partner_derived_supplier_price(p_public, p_type, p_value, p_unit)
  end
$$;
revoke all on function public.partner_derived_supplier_price(numeric, text, numeric, text, numeric) from public, anon, authenticated;

create or replace function public.partner_commission_label(p_commission jsonb)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_commission->>'type' = 'percent' then
      case when p_commission->>'value' like '%.%' then rtrim(rtrim(p_commission->>'value', '0'), '.') else p_commission->>'value' end || '%'
      || case when p_commission->>'min' is not null then
           ' (minimum ' || case when p_commission->>'min' like '%.%' then rtrim(rtrim(p_commission->>'min', '0'), '.') else p_commission->>'min' end || ' ILS per person)'
         else '' end
    when p_commission->>'type' = 'fixed' then (p_commission->>'value') || ' ILS ' ||
      case p_commission->>'unit' when 'per_person' then 'per person' else 'per booking' end
  end
$$;

-- Les fonctions en place reçoivent seulement le minimum ; chaque remplacement est vérifié.
do $$
declare
  v_def text;
  v_new text;
begin
  -- 1. La commission d'un partenaire (strip_nulls : identique à avant sans minimum).
  v_def := pg_get_functiondef('public.partner_commission_of(uuid)'::regprocedure);
  v_new := replace(v_def, $a$'type', p.commission_type, 'value', p.commission_value, 'unit', p.commission_fixed_unit,$a$,
    $b$'type', p.commission_type, 'value', p.commission_value, 'unit', p.commission_fixed_unit, 'min', p.commission_min,$b$);
  if v_new = v_def then raise exception 'partner_commission_of'; end if;
  execute v_new;

  -- 2. Au paiement, la réservation note aussi le minimum du moment.
  v_def := pg_get_functiondef('public.standalone_bookings_record_policy()'::regprocedure);
  v_new := replace(v_def, $a$'unit', p.commission_fixed_unit, 'scope', 'provider'$a$, $b$'unit', p.commission_fixed_unit, 'min', p.commission_min, 'scope', 'provider'$b$);
  if v_new = v_def then raise exception 'standalone_bookings_record_policy'; end if;
  execute v_new;

  -- 3. Prix fournisseur : le minimum vaut quand c'est la commission du partenaire qui s'applique.
  v_def := pg_get_functiondef('public.admin_set_experience_commercials(uuid,numeric,numeric,text,numeric,text,boolean)'::regprocedure);
  v_new := replace(v_def, 'partner_derived_supplier_price(i.public_price_adult, v_type, v_value, v_unit)',
    'partner_derived_supplier_price(i.public_price_adult, v_type, v_value, v_unit, case when i.commission_type is null then p.commission_min end)');
  v_new := replace(v_new, 'partner_derived_supplier_price(i.public_price_child, v_type, v_value, v_unit)',
    'partner_derived_supplier_price(i.public_price_child, v_type, v_value, v_unit, case when i.commission_type is null then p.commission_min end)');
  if v_new not like '%public_price_adult, v_type, v_value, v_unit, case%' or v_new not like '%public_price_child, v_type, v_value, v_unit, case%' then
    raise exception 'admin_set_experience_commercials';
  end if;
  execute v_new;

  -- 4. Enregistrer une proposition.
  v_def := pg_get_functiondef('public.admin_save_partner_offer(jsonb)'::regprocedure);
  v_new := replace(v_def, $a$                                  commission_type, commission_value, commission_fixed_unit)$a$,
    $b$                                  commission_type, commission_value, commission_fixed_unit, commission_min)$b$);
  v_new := replace(v_new, $a$            case when d->>'commission_type' = 'fixed' then coalesce(nullif(d->>'commission_fixed_unit', ''), 'per_person') end)$a$,
    $b$            case when d->>'commission_type' = 'fixed' then coalesce(nullif(d->>'commission_fixed_unit', ''), 'per_person') end,
            case when d->>'commission_type' = 'percent' then nullif(d->>'commission_min', '')::numeric end)$b$);
  v_new := replace(v_new, $a$      commission_fixed_unit = case when d->>'commission_type' = 'fixed' then coalesce(nullif(d->>'commission_fixed_unit', ''), 'per_person') end
    where id = v_provider$a$,
    $b$      commission_fixed_unit = case when d->>'commission_type' = 'fixed' then coalesce(nullif(d->>'commission_fixed_unit', ''), 'per_person') end,
      -- Un écran qui ne connaît pas le minimum ne l'efface pas.
      commission_min = case when d->>'commission_type' is distinct from 'percent' then null
                            when d ? 'commission_min' then nullif(d->>'commission_min', '')::numeric
                            else commission_min end
    where id = v_provider$b$);
  if (length(v_new) - length(replace(v_new, 'commission_min', ''))) / length('commission_min') <> 6 then raise exception 'admin_save_partner_offer'; end if;
  execute v_new;

  -- 5. La liste des propositions.
  v_def := pg_get_functiondef('public.admin_partner_offers()'::regprocedure);
  v_new := replace(v_def, $a$'commission_fixed_unit', p.commission_fixed_unit, 'status'$a$, $b$'commission_fixed_unit', p.commission_fixed_unit, 'commission_min', p.commission_min, 'status'$b$);
  if v_new = v_def then raise exception 'admin_partner_offers'; end if;
  execute v_new;

  -- 6. Changer de type de commission retire le minimum tout seul.
  v_def := pg_get_functiondef('public.providers_sync_commission_percent()'::regprocedure);
  v_new := replace(v_def, $a$  return new;
end;$a$, $b$  if new.commission_type is distinct from 'percent' or new.provider_type = 'hotel' then
    new.commission_min := null;
  end if;
  return new;
end;$b$);
  if v_new = v_def then raise exception 'providers_sync_commission_percent'; end if;
  execute v_new;
end $$;
