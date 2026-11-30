-- Propositions partenaires envoyées par l'équipe (« + Nouvelle proposition »).
--
-- Une proposition = un partenaire, les fiches qu'on lui montre, ce qu'on lui demande de remplir et un
-- mot personnel. Elle s'ouvre par le lien personnel du partenaire (déjà existant) : donc une seule
-- proposition par partenaire, qu'on complète.
-- Le nom technique est « offer » parce que `partner_proposals` existe déjà dans l'autre sens (ce que
-- les partenaires nous proposent).
--
-- Uniquement des AJOUTS : deux tables, quatre fonctions, et une action de plus à la porte du lien.

create table public.partner_offers (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null unique references public.providers (id) on delete cascade,
  requested_fields text[] not null default '{}',
  personal_note text,
  archived_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint partner_offers_requested_check check (
    requested_fields <@ array['meeting_point', 'address', 'day_contact', 'public_price', 'photos', 'group_rules', 'available_days'])
);
comment on table public.partner_offers is
  'Proposition envoyée à un partenaire par son lien personnel : fiches montrées, champs demandés, mot personnel.';
comment on column public.partner_offers.requested_fields is
  'Ce qu''on demande au partenaire de remplir. Les informations légales sont toujours demandées (au contrat).';

create table public.partner_offer_items (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.partner_offers (id) on delete cascade,
  experience_id uuid references public.standalone_experiences (id) on delete cascade,
  hotel_id uuid references public.hotels2 (id) on delete cascade,
  position integer not null default 0,
  constraint partner_offer_items_target_check check (num_nonnulls(experience_id, hotel_id) = 1)
);
create index partner_offer_items_offer_idx on public.partner_offer_items (offer_id);
create unique index partner_offer_items_experience_key on public.partner_offer_items (offer_id, experience_id) where experience_id is not null;
create unique index partner_offer_items_hotel_key on public.partner_offer_items (offer_id, hotel_id) where hotel_id is not null;

alter table public.partner_offers enable row level security;
alter table public.partner_offer_items enable row level security;
revoke all on table public.partner_offers, public.partner_offer_items from anon, authenticated;
grant select, insert, update, delete on table public.partner_offers, public.partner_offer_items to authenticated;
grant all on table public.partner_offers, public.partner_offer_items to service_role;
create policy partner_offers_admin_all on public.partner_offers for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role)) with check (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy partner_offer_items_admin_all on public.partner_offer_items for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role)) with check (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Une adresse de page libre à partir d'un titre (déjà nettoyé par l'écran, revérifié ici).
create function public.partner_offer_free_slug(p_kind text, p_title text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_base text := left(trim(both '-' from regexp_replace(lower(coalesce(p_title, '')), '[^a-z0-9]+', '-', 'g')), 60);
  v_slug text;
begin
  if v_base = '' then v_base := p_kind; end if;
  v_slug := v_base;
  while (p_kind = 'experience' and exists (select 1 from public.standalone_experiences e where e.slug = v_slug))
     or (p_kind = 'hotel' and exists (select 1 from public.hotels2 h where h.slug = v_slug)) loop
    v_slug := v_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 5);
  end loop;
  return v_slug;
end;
$$;

-- Enregistrer une proposition : tout ou rien. Crée au besoin le partenaire et les fiches (en
-- brouillon, calendrier fermé), rattache les fiches au partenaire, crée son lien si demandé.
create function public.admin_save_partner_offer(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d jsonb := coalesce(p->'provider', '{}'::jsonb);
  v_provider uuid := nullif(d->>'id', '')::uuid;
  v_type text;
  v_offer uuid;
  v_item jsonb;
  n jsonb;
  v_kind text;
  v_id uuid;
  v_owner uuid;
  v_owner_name text;
  v_lang text;
  v_title text;
  v_position integer := 0;
  v_region public.regions;
  v_photos jsonb;
  v_price numeric;
begin
  perform public.admin_require();

  -- 1. Le partenaire
  if coalesce(btrim(d->>'name'), '') = '' then
    raise exception 'provider_name_required';
  end if;
  if v_provider is null then
    if exists (select 1 from public.providers x where lower(btrim(x.name)) = lower(btrim(d->>'name'))) then
      raise exception 'provider_name_exists';
    end if;
    insert into public.providers (name, provider_type, status, language, contact_name, email, whatsapp,
                                  commission_type, commission_value, commission_fixed_unit)
    values (btrim(d->>'name'), coalesce(nullif(d->>'provider_type', ''), 'experience'), 'en_discussion',
            nullif(d->>'language', ''), nullif(btrim(d->>'contact_name'), ''), nullif(lower(btrim(d->>'email')), ''),
            nullif(btrim(d->>'whatsapp'), ''),
            nullif(d->>'commission_type', ''),
            case when nullif(d->>'commission_type', '') is not null then nullif(d->>'commission_value', '')::numeric end,
            case when d->>'commission_type' = 'fixed' then coalesce(nullif(d->>'commission_fixed_unit', ''), 'per_person') end)
    returning id, provider_type into v_provider, v_type;
  else
    update public.providers set
      name = btrim(d->>'name'),
      language = nullif(d->>'language', ''),
      contact_name = nullif(btrim(d->>'contact_name'), ''),
      email = nullif(lower(btrim(d->>'email')), ''),
      whatsapp = nullif(btrim(d->>'whatsapp'), ''),
      commission_type = nullif(d->>'commission_type', ''),
      commission_value = case when nullif(d->>'commission_type', '') is not null then nullif(d->>'commission_value', '')::numeric end,
      commission_fixed_unit = case when d->>'commission_type' = 'fixed' then coalesce(nullif(d->>'commission_fixed_unit', ''), 'per_person') end
    where id = v_provider
    returning provider_type into v_type;
    if not found then raise exception 'not_found'; end if;
  end if;

  -- 2. La proposition
  insert into public.partner_offers (provider_id, requested_fields, personal_note, created_by)
  values (v_provider,
          array(select jsonb_array_elements_text(coalesce(p->'requested_fields', '[]'::jsonb))),
          nullif(left(btrim(coalesce(p->>'personal_note', '')), 2000), ''), auth.uid())
  on conflict (provider_id) do update
    set requested_fields = excluded.requested_fields, personal_note = excluded.personal_note,
        archived_at = null, updated_at = now()
  returning id into v_offer;
  delete from public.partner_offer_items where offer_id = v_offer;

  -- 3. Les fiches
  if jsonb_array_length(coalesce(p->'items', '[]'::jsonb)) = 0 then
    raise exception 'items_required';
  end if;
  for v_item in select * from jsonb_array_elements(p->'items') loop
    v_kind := v_item->>'kind';
    if v_kind is distinct from (case when v_type = 'hotel' then 'hotel' else 'experience' end) then
      raise exception 'wrong_kind';
    end if;
    v_id := nullif(v_item->>'id', '')::uuid;
    n := v_item->'new';

    if v_id is null then
      v_title := btrim(coalesce(n->>'title', ''));
      if v_title = '' then raise exception 'title_required'; end if;
      v_lang := case when n->>'lang' in ('fr', 'he') then n->>'lang' else 'en' end;
      v_photos := coalesce(n->'photos', '[]'::jsonb);
      v_region := null;
      select * into v_region from public.regions r where r.id = nullif(n->>'region_id', '')::uuid;
      if v_kind = 'experience' then
        -- Le texte saisi remplit aussi la version de base : le brouillon est lisible dans toutes les langues.
        insert into public.standalone_experiences (
          slug, status, title, title_fr, title_he, long_copy, long_copy_fr, long_copy_he, duration, duration_fr, duration_he,
          region_id, region, region_fr, region_he, hero_image, photos, currency, availability_mode, whitelisted_dates,
          category_id, category_ids)
        values (
          public.partner_offer_free_slug('experience', coalesce(nullif(n->>'slug', ''), v_title)), 'draft',
          v_title, case when v_lang = 'fr' then v_title end, case when v_lang = 'he' then v_title end,
          nullif(n->>'text', ''), case when v_lang = 'fr' then nullif(n->>'text', '') end, case when v_lang = 'he' then nullif(n->>'text', '') end,
          nullif(n->>'duration', ''), case when v_lang = 'fr' then nullif(n->>'duration', '') end, case when v_lang = 'he' then nullif(n->>'duration', '') end,
          v_region.id, v_region.name, v_region.name_fr, v_region.name_he,
          v_photos->>0, v_photos - 0, 'ILS', 'whitelist', '[]'::jsonb,
          nullif(n->>'category_id', '')::uuid,
          case when nullif(n->>'category_id', '') is null then '[]'::jsonb else jsonb_build_array(n->>'category_id') end)
        returning id into v_id;
        insert into public.standalone_experience_internal (experience_id, provider_id) values (v_id, v_provider)
        on conflict (experience_id) do update set provider_id = excluded.provider_id;
        v_price := nullif(n->>'public_price', '')::numeric;
        if v_price is not null and v_price > 0 then
          perform public.admin_set_experience_commercials(v_id, v_price, null, null, null, null, false);
        end if;
      else
        insert into public.hotels2 (slug, status, name, name_fr, name_he, city, story, story_fr, story_he, hero_image, photos, region_id,
                                    region, region_fr, region_he)
        values (
          public.partner_offer_free_slug('hotel', coalesce(nullif(n->>'slug', ''), v_title)), 'draft',
          v_title, case when v_lang = 'fr' then v_title end, case when v_lang = 'he' then v_title end,
          nullif(n->>'city', ''),
          nullif(n->>'text', ''), case when v_lang = 'fr' then nullif(n->>'text', '') end, case when v_lang = 'he' then nullif(n->>'text', '') end,
          v_photos->>0, array(select jsonb_array_elements_text(v_photos - 0)), v_region.id, v_region.name, v_region.name_fr, v_region.name_he)
        returning id into v_id;
        insert into public.hotel2_internal (hotel_id, provider_id) values (v_id, v_provider)
        on conflict (hotel_id) do update set provider_id = excluded.provider_id;
      end if;
    else
      -- Une fiche existante : libre, ou déjà à ce partenaire. Sinon on refuse, en disant à qui elle est.
      if v_kind = 'experience' then
        if not exists (select 1 from public.standalone_experiences e where e.id = v_id and e.status <> 'archived') then
          raise exception 'not_found';
        end if;
        select i.provider_id into v_owner from public.standalone_experience_internal i where i.experience_id = v_id for update;
      else
        if not exists (select 1 from public.hotels2 h where h.id = v_id and h.status::text <> 'archived') then
          raise exception 'not_found';
        end if;
        select i.provider_id into v_owner from public.hotel2_internal i where i.hotel_id = v_id for update;
      end if;
      if v_owner is not null and v_owner <> v_provider then
        select name into v_owner_name from public.providers where id = v_owner;
        raise exception 'already_linked:%', v_owner_name;
      end if;
      if v_owner is null then
        if v_kind = 'experience' then
          insert into public.standalone_experience_internal (experience_id, provider_id) values (v_id, v_provider)
          on conflict (experience_id) do update set provider_id = excluded.provider_id;
        else
          insert into public.hotel2_internal (hotel_id, provider_id) values (v_id, v_provider)
          on conflict (hotel_id) do update set provider_id = excluded.provider_id;
        end if;
      end if;
    end if;

    insert into public.partner_offer_items (offer_id, experience_id, hotel_id, position)
    values (v_offer, case when v_kind = 'experience' then v_id end, case when v_kind = 'hotel' then v_id end, v_position);
    v_position := v_position + 1;
  end loop;

  -- Le lien, si demandé et s'il n'existe pas encore : un lien déjà envoyé n'est jamais remplacé.
  if coalesce((p->>'create_link')::boolean, false) then
    update public.providers
    set partner_link_token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
        partner_link_created_at = now()
    where id = v_provider and partner_link_token is null;
  end if;

  return jsonb_build_object('offer_id', v_offer, 'provider_id', v_provider);
end;
$$;

-- Les fiches d'une proposition (ou, sans proposition, toutes celles du partenaire), tant qu'elles
-- sont bien à lui et pas archivées. Sans aucun prix client ni marge.
create function public.partner_offer_items_of(p_provider uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with o as (
    select id from public.partner_offers where provider_id = p_provider and archived_at is null
  ), targets as (
    select 'experience' as kind, e.id, e.status, e.title, e.title_fr, e.title_he,
           coalesce(nullif(e.hero_image, ''), e.photos->>0) as image, coalesce(it.position, 0) as pos, e.created_at
    from public.standalone_experiences e
    join public.standalone_experience_internal i on i.experience_id = e.id and i.provider_id = p_provider
    left join public.partner_offer_items it on it.experience_id = e.id and it.offer_id = (select id from o)
    where e.status <> 'archived' and (it.id is not null or not exists (select 1 from o))
    union all
    select 'hotel', h.id, h.status::text, h.name, h.name_fr, h.name_he,
           coalesce(nullif(h.hero_image, ''), h.photos[1]), coalesce(it.position, 0), h.created_at
    from public.hotels2 h
    join public.hotel2_internal i on i.hotel_id = h.id and i.provider_id = p_provider
    left join public.partner_offer_items it on it.hotel_id = h.id and it.offer_id = (select id from o)
    where h.status::text <> 'archived' and (it.id is not null or not exists (select 1 from o))
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'kind', kind, 'id', id, 'status', status, 'title', title, 'title_fr', title_fr, 'title_he', title_he, 'image', image)
    order by pos, created_at desc), '[]'::jsonb)
  from targets
$$;

-- Ce que voit le partenaire (lien ou compte).
create function public.partner_offer()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  o public.partner_offers;
  v_items jsonb := public.partner_offer_items_of(v_provider);
begin
  select * into o from public.partner_offers where provider_id = v_provider and archived_at is null;
  return jsonb_build_object(
    'personal_note', o.personal_note,
    -- Sans proposition : pas de filtre, tout peut être rempli comme avant.
    'requested_fields', case when o.id is null then null else to_jsonb(o.requested_fields) end,
    'items', (
      select coalesce(jsonb_agg(it.value || jsonb_build_object('reviewed', (
        select not exists (
          select 1 from jsonb_array_elements(public.partner_listing_fields_of(v_provider, it.value->>'kind', (it.value->>'id')::uuid)) f
          where f->>'state' = 'to_confirm' and not public.partner_is_empty(f->'value'))))
        order by it.ordinality), '[]'::jsonb)
      from jsonb_array_elements(v_items) with ordinality it(value, ordinality)));
end;
$$;

-- La liste du back-office.
create function public.admin_partner_offers()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.admin_require();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'requested_fields', o.requested_fields, 'personal_note', o.personal_note,
      'archived_at', o.archived_at, 'created_at', o.created_at, 'updated_at', o.updated_at,
      'provider', jsonb_build_object(
        'id', p.id, 'name', p.name, 'provider_type', p.provider_type, 'language', p.language, 'contact_name', p.contact_name,
        'email', p.email, 'whatsapp', p.whatsapp, 'commission_type', p.commission_type, 'commission_value', p.commission_value,
        'commission_fixed_unit', p.commission_fixed_unit, 'status', p.status),
      'token', p.partner_link_token,
      'first_opened_at', p.partner_link_first_opened_at,
      'last_seen_at', p.partner_link_last_seen_at,
      'signed_at', case when p.terms_version is not null and public.partner_terms_ok(p.id) then p.terms_accepted_at end,
      'to_resign', p.terms_version is not null and not public.partner_terms_ok(p.id),
      'commission_ready', public.partner_commission_ready(p.id),
      'items', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'kind', case when it.hotel_id is not null then 'hotel' else 'experience' end,
          'id', coalesce(it.hotel_id, it.experience_id),
          'title', coalesce(h.name, nullif(e.title_fr, ''), e.title),
          'status', coalesce(h.status::text, e.status),
          'is_boat', e.id is not null and p.provider_type = 'boat') order by it.position), '[]'::jsonb)
        from public.partner_offer_items it
        left join public.standalone_experiences e on e.id = it.experience_id
        left join public.hotels2 h on h.id = it.hotel_id
        where it.offer_id = o.id))
      order by o.updated_at desc), '[]'::jsonb)
    from public.partner_offers o join public.providers p on p.id = o.provider_id);
end;
$$;

-- La porte du lien : une action de plus (« offer »), tout le reste est identique.
do $$
declare
  v_def text := pg_get_functiondef('public.partner_link(text, text, jsonb)'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, $a$when 'golive' then v_result := public.partner_golive();$a$,
    $b$when 'golive' then v_result := public.partner_golive();
    when 'offer' then v_result := public.partner_offer();$b$);
  if v_new = v_def then raise exception 'partner_link : point d''ajout introuvable'; end if;
  -- « Voir comme le partenaire » (un admin connecté) ne compte plus comme une ouverture.
  v_def := v_new;
  v_new := replace(v_def, $a$where id = v_provider and (partner_link_last_seen_at is null$a$,
    $b$where id = v_provider and not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) and (partner_link_last_seen_at is null$b$);
  if v_new = v_def then raise exception 'partner_link : suivi d''ouverture introuvable'; end if;
  execute v_new;
end $$;

revoke all on function public.partner_offer_free_slug(text, text), public.admin_save_partner_offer(jsonb),
  public.partner_offer_items_of(uuid), public.partner_offer(), public.admin_partner_offers() from public, anon, authenticated;
grant execute on function public.admin_save_partner_offer(jsonb), public.partner_offer(), public.admin_partner_offers() to authenticated;
