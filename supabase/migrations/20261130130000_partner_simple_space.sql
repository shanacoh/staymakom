-- Espace partenaire simplifié : un accueil et trois écrans (ma page, mon calendrier, mes infos).
--  - Validation de la page par le partenaire (avec son engagement sur le calendrier), puis par l'équipe,
--    puis mise en ligne par l'équipe. Rien ne se publie tout seul.
--  - Coordonnées bancaires saisies UNE fois par le partenaire connecté et signataire ; ensuite verrouillées
--    (seule l'équipe peut rouvrir la saisie). Jamais relues en clair par l'espace, jamais par le lien.
-- Uniquement des ajouts.

create table public.partner_page_validations (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  experience_id uuid references public.standalone_experiences (id) on delete cascade,
  hotel_id uuid references public.hotels2 (id) on delete cascade,
  validated_at timestamptz not null default now(),
  validated_by uuid,
  statement text not null,
  ip_address text,
  team_validated_at timestamptz,
  team_validated_by uuid,
  constraint partner_page_validations_target_check check (num_nonnulls(experience_id, hotel_id) = 1)
);
comment on table public.partner_page_validations is
  'Page validée par le partenaire (avec l''engagement qu''il a lu et coché), puis par l''équipe.';
create unique index partner_page_validations_experience_key on public.partner_page_validations (experience_id) where experience_id is not null;
create unique index partner_page_validations_hotel_key on public.partner_page_validations (hotel_id) where hotel_id is not null;
create index partner_page_validations_provider_idx on public.partner_page_validations (provider_id);
alter table public.partner_page_validations enable row level security;
revoke all on table public.partner_page_validations from anon, authenticated;
grant select on table public.partner_page_validations to authenticated;
grant all on table public.partner_page_validations to service_role;
create policy partner_page_validations_admin_read on public.partner_page_validations for select to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role));

alter table public.providers
  add column bank_branch text,
  add column bank_confirmation_path text,
  add column bank_submitted_at timestamptz;
comment on column public.providers.bank_submitted_at is
  'Le partenaire a saisi ses coordonnées bancaires : verrouillées jusqu''à ce que l''équipe rouvre la saisie (vide).';
comment on column public.providers.bank_confirmation_path is 'Attestation bancaire (stockage privé partner-contracts), déposée par le partenaire.';

-- Le partenaire valide sa page : tout ce qui est rempli est confirmé, son engagement est gardé.
create function public.partner_validate_page(p_kind text, p_target uuid, p_statement text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require_signed();
  v_headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_section text;
  v_log uuid;
  v_at timestamptz := now();
begin
  if public.partner_in_link_mode() then
    raise exception 'account_required' using errcode = '42501';
  end if;
  perform public.partner_check_target(v_provider, p_kind, p_target);
  if length(btrim(coalesce(p_statement, ''))) < 10 then
    raise exception 'statement_required';
  end if;
  for v_section in select distinct section from public.partner_listing_values(v_provider, p_kind, p_target)
                   where not public.partner_is_empty(value) loop
    perform public.partner_confirm_section(p_kind, p_target, v_section);
  end loop;

  if p_kind = 'experience' then
    insert into public.partner_page_validations (provider_id, experience_id, validated_at, validated_by, statement, ip_address)
    values (v_provider, p_target, v_at, auth.uid(), left(p_statement, 1000), nullif(btrim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1)), ''))
    on conflict (experience_id) where experience_id is not null do update
      set provider_id = excluded.provider_id, validated_at = excluded.validated_at, validated_by = excluded.validated_by,
          statement = excluded.statement, ip_address = excluded.ip_address, team_validated_at = null, team_validated_by = null;
  else
    insert into public.partner_page_validations (provider_id, hotel_id, validated_at, validated_by, statement, ip_address)
    values (v_provider, p_target, v_at, auth.uid(), left(p_statement, 1000), nullif(btrim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1)), ''))
    on conflict (hotel_id) where hotel_id is not null do update
      set provider_id = excluded.provider_id, validated_at = excluded.validated_at, validated_by = excluded.validated_by,
          statement = excluded.statement, ip_address = excluded.ip_address, team_validated_at = null, team_validated_by = null;
  end if;

  insert into public.partner_activity_log (provider_id, user_id, experience_id, hotel_id, action, after)
  values (v_provider, auth.uid(), case when p_kind = 'experience' then p_target end, case when p_kind = 'hotel' then p_target end,
          'page_validated', jsonb_build_object('statement', left(p_statement, 1000)))
  returning id into v_log;
  perform public.partner_notify('page_validated', v_log);
  return v_at;
end;
$$;

-- L'équipe valide à son tour (ou revient en arrière). Ne publie rien.
create function public.admin_set_page_validation(p_kind text, p_target uuid, p_validated boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require();
  update public.partner_page_validations
  set team_validated_at = case when p_validated then now() end, team_validated_by = case when p_validated then auth.uid() end
  where (p_kind = 'experience' and experience_id = p_target) or (p_kind = 'hotel' and hotel_id = p_target);
  if not found then raise exception 'not_found'; end if;
end;
$$;

-- Le point de rendez-vous : appliqué tout de suite s'il n'y en avait aucun (rien à écraser), sinon
-- proposé à l'équipe comme avant.
create function public.partner_set_meeting_point(p_experience_id uuid, p_text text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  v_lang text;
  v_text text := left(btrim(coalesce(p_text, '')), 2000);
  v_empty boolean;
begin
  if not public.partner_owns_experience(v_provider, p_experience_id, true) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if v_text = '' then raise exception 'no_change'; end if;
  v_lang := coalesce((select p.language from public.providers p where p.id = v_provider and p.language in ('he', 'en', 'fr')), 'en');
  select coalesce(nullif(btrim(e.meeting_point), ''), nullif(btrim(e.meeting_point_fr), ''), nullif(btrim(e.meeting_point_he), '')) is null
  into v_empty from public.standalone_experiences e where e.id = p_experience_id for update;
  if not v_empty then
    perform public.partner_submit_proposal(p_experience_id, 'practical_info', jsonb_build_object('meeting_point', v_text, 'lang', v_lang), null);
    return 'proposed';
  end if;
  execute format('update public.standalone_experiences set %I = $1 where id = $2', public.partner_col('meeting_point', v_lang))
    using v_text, p_experience_id;
  -- La version de base aussi, pour qu'aucun client ne reste sans adresse ; l'équipe traduit ensuite.
  update public.standalone_experiences set meeting_point = coalesce(nullif(btrim(meeting_point), ''), v_text) where id = p_experience_id;
  insert into public.partner_activity_log (provider_id, user_id, experience_id, action, before, after)
  values (v_provider, auth.uid(), p_experience_id, 'meeting_point', '{}'::jsonb, jsonb_build_object('meeting_point', v_text));
  perform public.partner_mark_filled(v_provider, 'experience', p_experience_id, array['meeting_point']);
  return 'applied';
end;
$$;

-- Coordonnées bancaires : une seule fois, connecté et signataire. Ni le journal ni les emails ne
-- contiennent le numéro de compte.
create function public.partner_submit_bank(p jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require_signed();
  r public.providers;
  v_holder text := left(btrim(coalesce(p->>'holder', '')), 200);
  v_bank text := left(btrim(coalesce(p->>'bank', '')), 120);
  v_branch text := regexp_replace(coalesce(p->>'branch', ''), '\s', '', 'g');
  v_account text := upper(regexp_replace(coalesce(p->>'account', ''), '[\s-]', '', 'g'));
  v_tax text := left(btrim(coalesce(p->>'tax_id', '')), 60);
  v_path text := nullif(p->>'confirmation_path', '');
  v_log uuid;
begin
  if public.partner_in_link_mode() then
    raise exception 'account_required' using errcode = '42501';
  end if;
  select * into r from public.providers where id = v_provider for update;
  if r.bank_submitted_at is not null or coalesce(btrim(r.bank_account_number), '') <> '' then
    raise exception 'bank_locked' using errcode = '42501';
  end if;
  if length(v_holder) < 2 or length(v_bank) < 2 or v_branch !~ '^\d{1,4}$' or v_account !~ '^[A-Z0-9]{4,34}$' then
    raise exception 'invalid_bank';
  end if;
  if v_path is not null and not starts_with(v_path, 'bank/' || v_provider || '/') then
    raise exception 'invalid_bank';
  end if;
  update public.providers
  set bank_account_holder = v_holder, bank_name = v_bank, bank_branch = v_branch, bank_account_number = v_account,
      bank_confirmation_path = v_path, bank_submitted_at = now(),
      payment_method = coalesce(payment_method, 'bank_transfer'),
      tax_id = coalesce(nullif(v_tax, ''), tax_id)
  where id = v_provider;
  insert into public.partner_activity_log (provider_id, user_id, action, after)
  values (v_provider, auth.uid(), 'bank_details', jsonb_build_object('bank', v_bank, 'confirmation', v_path is not null))
  returning id into v_log;
  perform public.partner_notify('bank_details', v_log);
end;
$$;

create function public.admin_reopen_partner_bank(p_provider_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require();
  update public.providers
  set bank_submitted_at = null, bank_account_holder = null, bank_name = null, bank_branch = null, bank_account_number = null,
      bank_confirmation_path = null
  where id = p_provider_id;
end;
$$;

-- Tout ce que montre l'accueil (hors réservations) : pages et infos à compléter. Jamais le numéro de compte.
create function public.partner_space()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  p public.providers;
  v_pages jsonb;
begin
  select * into p from public.providers where id = v_provider;
  select coalesce(jsonb_agg(x.item order by x.live, x.created_at desc), '[]'::jsonb) into v_pages from (
    select e.status = 'published' as live, e.created_at, jsonb_build_object(
      'kind', 'experience', 'id', e.id, 'slug', e.slug, 'status', e.status,
      'title', e.title, 'title_fr', e.title_fr, 'title_he', e.title_he,
      'duration', e.duration, 'duration_fr', e.duration_fr, 'duration_he', e.duration_he,
      'city', e.city, 'city_fr', e.city_fr, 'city_he', e.city_he,
      'image', coalesce(nullif(e.hero_image, ''), e.photos->>0),
      'is_primary', i.provider_id is not distinct from v_provider,
      'photos', (select count(distinct u) from (
                   select nullif(e.hero_image, '') u union all
                   select t from jsonb_array_elements_text(case when jsonb_typeof(e.photos) = 'array' then e.photos else '[]'::jsonb end) t) y
                 where u is not null),
      'has_meeting_point', coalesce(nullif(btrim(e.meeting_point), ''), nullif(btrim(e.meeting_point_fr), ''), nullif(btrim(e.meeting_point_he), '')) is not null,
      'has_price', i.public_price_adult is not null or i.supplier_price_adult is not null,
      'has_day_contact', coalesce(nullif(btrim(i.day_contact_name), ''), nullif(btrim(i.day_contact_phone), '')) is not null,
      'validated_at', v.validated_at, 'team_validated_at', v.team_validated_at) as item
    from public.standalone_experiences e
    left join public.standalone_experience_internal i on i.experience_id = e.id
    left join public.partner_page_validations v on v.experience_id = e.id
    where e.status <> 'archived' and public.partner_owns_experience(v_provider, e.id)
    union all
    select h.status::text = 'published', h.created_at, jsonb_build_object(
      'kind', 'hotel', 'id', h.id, 'slug', h.slug, 'status', h.status::text,
      'title', h.name, 'title_fr', h.name_fr, 'title_he', h.name_he,
      'city', h.city, 'city_fr', h.city_fr, 'city_he', h.city_he,
      'image', coalesce(nullif(h.hero_image, ''), h.photos[1]), 'is_primary', true,
      'photos', (select count(distinct u) from unnest(array_append(coalesce(h.photos, '{}'), nullif(h.hero_image, ''))) u where u is not null),
      'has_meeting_point', true, 'has_price', true, 'has_day_contact', true,
      'validated_at', v.validated_at, 'team_validated_at', v.team_validated_at)
    from public.hotels2 h
    left join public.partner_page_validations v on v.hotel_id = h.id
    where h.status::text <> 'archived' and public.partner_owns_hotel(v_provider, h.id)
  ) x;

  return jsonb_build_object(
    'pages', v_pages,
    'day_contact', jsonb_build_object(
      'name', p.day_contact_name, 'phone', p.day_contact_whatsapp,
      'done', coalesce(nullif(btrim(p.day_contact_name), ''), nullif(btrim(p.day_contact_whatsapp), '')) is not null
              or (coalesce(p.day_contact_same_as_main, false) and coalesce(btrim(p.whatsapp), '') <> '')),
    'main_contact_done', coalesce(btrim(p.contact_name), '') <> '' and coalesce(btrim(p.whatsapp), btrim(p.email), '') <> '',
    'tax_id', coalesce(p.tax_id, ''),
    'bank', jsonb_build_object(
      'done', p.bank_submitted_at is not null or coalesce(btrim(p.bank_account_number), '') <> '',
      'bank', p.bank_name,
      'last', case when length(coalesce(p.bank_account_number, '')) >= 6 then right(p.bank_account_number, 3) end));
end;
$$;

revoke all on function public.partner_validate_page(text, uuid, text), public.admin_set_page_validation(text, uuid, boolean),
  public.partner_set_meeting_point(uuid, text), public.partner_submit_bank(jsonb), public.admin_reopen_partner_bank(uuid),
  public.partner_space() from public, anon, authenticated;
grant execute on function public.partner_validate_page(text, uuid, text), public.admin_set_page_validation(text, uuid, boolean),
  public.partner_set_meeting_point(uuid, text), public.partner_submit_bank(jsonb), public.admin_reopen_partner_bank(uuid),
  public.partner_space() to authenticated;
