-- Propositions hôtel : les pages « expérience avec hôtel » (experiences2), en plus de la page hôtel.
-- Un nouveau type de fiche, « stay ». Elle appartient à l'hôtel de son parcours. Le partenaire ne voit
-- que celles qui sont en ligne ou mises dans sa proposition : jamais un autre brouillon.
-- Uniquement des AJOUTS : une colonne facultative sur cinq tables, les fonctions en place complétées.

alter table public.partner_offer_items add column stay_id uuid references public.experiences2 (id) on delete cascade;
alter table public.partner_listing_fields add column stay_id uuid references public.experiences2 (id) on delete cascade;
alter table public.partner_proposals add column stay_id uuid references public.experiences2 (id) on delete cascade;
alter table public.partner_page_validations add column stay_id uuid references public.experiences2 (id) on delete cascade;
alter table public.partner_activity_log add column stay_id uuid references public.experiences2 (id) on delete cascade;

alter table public.partner_offer_items drop constraint partner_offer_items_target_check,
  add constraint partner_offer_items_target_check check (num_nonnulls(experience_id, hotel_id, stay_id) = 1);
alter table public.partner_listing_fields drop constraint partner_listing_fields_target_check,
  add constraint partner_listing_fields_target_check check (num_nonnulls(experience_id, hotel_id, stay_id) = 1);
alter table public.partner_page_validations drop constraint partner_page_validations_target_check,
  add constraint partner_page_validations_target_check check (num_nonnulls(experience_id, hotel_id, stay_id) = 1);
alter table public.partner_proposals drop constraint partner_proposals_experience_check,
  add constraint partner_proposals_experience_check check (
    (proposal_type = 'new_experience' and num_nonnulls(experience_id, hotel_id, stay_id) = 0)
    or (proposal_type = 'note' and num_nonnulls(experience_id, hotel_id, stay_id) = 1)
    or (proposal_type not in ('new_experience', 'note') and experience_id is not null and hotel_id is null and stay_id is null));

create unique index partner_offer_items_stay_key on public.partner_offer_items (offer_id, stay_id) where stay_id is not null;
create unique index partner_listing_fields_stay_key on public.partner_listing_fields (stay_id, field_key) where stay_id is not null;
create unique index partner_page_validations_stay_key on public.partner_page_validations (stay_id) where stay_id is not null;
create index partner_proposals_stay_id_idx on public.partner_proposals (stay_id);

-- L'hôtel principal d'une page (celui du parcours, sinon celui de la fiche).
create function public.partner_stay_hotel(p_stay uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select x.hotel_id from public.experience2_hotels x where x.experience_id = p_stay order by x.position limit 1),
                  (select e.hotel_id from public.experiences2 e where e.id = p_stay))
$$;

create function public.partner_owns_stay(p_provider uuid, p_stay uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.experiences2 e
    where e.id = p_stay and e.status::text <> 'archived'
      and public.partner_owns_hotel(p_provider, public.partner_stay_hotel(e.id))
      and (e.status::text = 'published' or exists (
        select 1 from public.partner_offer_items it join public.partner_offers o on o.id = it.offer_id
        where it.stay_id = e.id and o.provider_id = p_provider and o.archived_at is null)))
$$;
revoke all on function public.partner_stay_hotel(uuid), public.partner_owns_stay(uuid, uuid) from public, anon, authenticated;

-- Remplacer un passage d'une fonction, en vérifiant qu'il y est (outil de cette migration, retiré à la fin).
create function public.zz_patch(p_fn text, variadic p_pairs text[])
returns void
language plpgsql
set search_path = public
as $$
declare
  v_def text := pg_get_functiondef(p_fn::regprocedure);
  i int;
begin
  for i in 1 .. array_length(p_pairs, 1) / 2 loop
    if position(p_pairs[2 * i - 1] in v_def) = 0 then raise exception '% : passage % introuvable', p_fn, i; end if;
    v_def := replace(v_def, p_pairs[2 * i - 1], p_pairs[2 * i]);
  end loop;
  execute v_def;
end;
$$;

select public.zz_patch('public.partner_check_target(uuid,text,uuid)',
  $a$or p_kind not in ('experience', 'hotel')$a$,
  $b$or (p_kind = 'stay' and not public.partner_owns_stay(p_provider, p_target))
     or p_kind is null or p_kind not in ('experience', 'hotel', 'stay')$b$);

-- Ce qu'il relit. Les photos suivent la règle de la page publique : les siennes, complétées par celles
-- de l'hôtel s'il y en a moins de 3.
select public.zz_patch('public.partner_listing_values(uuid,text,uuid)',
  $a$    ) as v(section, field_key, required, value);
  end if;$a$,
  $b$    ) as v(section, field_key, required, value);

  elsif p_kind = 'stay' then
    select to_jsonb(x) into e from public.experiences2 x where x.id = p_target;
    if e is null then return; end if;
    select to_jsonb(x) into h from public.hotels2 x where x.id = public.partner_stay_hotel(p_target);
    select coalesce(jsonb_agg(s.u order by s.o), '[]'::jsonb) into i from (
      select a.u, min(a.o) as o from (
        select e->>'hero_image' as u, 0::bigint as o
        union all
        select t.u, t.o from jsonb_array_elements_text(
          case when jsonb_typeof(e->'photos') = 'array' then e->'photos' else '[]'::jsonb end) with ordinality t(u, o)
      ) a where coalesce(a.u, '') <> '' group by a.u) s;
    if jsonb_array_length(i) < 3 then
      select coalesce(jsonb_agg(s.u order by s.o), '[]'::jsonb) into i from (
        select a.u, min(a.o) as o from (
          select t.u, t.o from jsonb_array_elements_text(i) with ordinality t(u, o)
          union all
          select h->>'hero_image', 1000::bigint
          union all
          select t.u, 1000 + t.o from jsonb_array_elements_text(
            case when jsonb_typeof(h->'photos') = 'array' then h->'photos' else '[]'::jsonb end) with ordinality t(u, o)
        ) a where coalesce(a.u, '') <> '' group by a.u) s;
    end if;
    return query
    select v.section, v.field_key, v.required, v.value from (values
      ('story', 'title', true, public.partner_pick(e, 'title', v_lang)),
      ('story', 'subtitle', false, public.partner_pick(e, 'subtitle', v_lang)),
      ('story', 'long_copy', true, public.partner_pick(e, 'long_copy', v_lang)),
      ('photos', 'photos', true, i),
      ('inclusions', 'inclusions', true,
        (select coalesce(jsonb_agg(coalesce(nullif(case v_lang when 'fr' then inc.title_fr when 'he' then inc.title_he end, ''), inc.title)
                                   order by inc.order_index), '[]'::jsonb)
         from public.experience2_includes inc where inc.experience_id = p_target and inc.published)),
      ('practical', 'address', false, coalesce(public.partner_pick(e, 'address', v_lang), public.partner_pick(h, 'address', v_lang))),
      ('practical', 'check_in_out', false,
        case when coalesce(nullif(e->>'checkin_time', ''), nullif(h->>'check_in_time', ''), nullif(e->>'checkout_time', ''), nullif(h->>'check_out_time', '')) is not null
             then jsonb_strip_nulls(jsonb_build_object(
               'check_in', coalesce(nullif(e->>'checkin_time', ''), nullif(h->>'check_in_time', '')),
               'check_out', coalesce(nullif(e->>'checkout_time', ''), nullif(h->>'check_out_time', '')))) end)
    ) as v(section, field_key, required, value)
    -- Un champ facultatif vide n'est pas à relire.
    where v.required or not public.partner_is_empty(v.value);
  end if;$b$);

select public.zz_patch('public.partner_listing_fields_of(uuid,text,uuid)',
  $a$or (p_kind = 'hotel' and f.hotel_id = p_target))$a$,
  $b$or (p_kind = 'hotel' and f.hotel_id = p_target) or (p_kind = 'stay' and f.stay_id = p_target))$b$);

select public.zz_patch('public.partner_confirm_section(text,uuid,text)',
  $a$confirmed_at = now(), confirmed_via_link = v_link, updated_at = now();
    else$a$,
  $b$confirmed_at = now(), confirmed_via_link = v_link, updated_at = now();
    elsif p_kind = 'stay' then
      insert into public.partner_listing_fields (provider_id, stay_id, field_key, confirmed_hash, confirmed_at, confirmed_via_link)
      values (v_provider, p_target, v.field_key, md5(coalesce(v.value::text, '')), now(), v_link)
      on conflict (stay_id, field_key) where stay_id is not null
      do update set confirmed_hash = excluded.confirmed_hash, confirmed_at = now(), confirmed_via_link = v_link, updated_at = now();
    else$b$,
  $a$(provider_id, user_id, experience_id, hotel_id, action, after)$a$, $b$(provider_id, user_id, experience_id, hotel_id, stay_id, action, after)$b$,
  $a$case when p_kind = 'hotel' then p_target end,$a$, $b$case when p_kind = 'hotel' then p_target end, case when p_kind = 'stay' then p_target end,$b$);

select public.zz_patch('public.partner_submit_note(text,uuid,text,text)',
  $a$(provider_id, experience_id, hotel_id, proposal_type,$a$, $b$(provider_id, experience_id, hotel_id, stay_id, proposal_type,$b$,
  $a$case when p_kind = 'hotel' then p_target end,$a$, $b$case when p_kind = 'hotel' then p_target end, case when p_kind = 'stay' then p_target end,$b$);

select public.zz_patch('public.partner_submit_photos(text,uuid,jsonb)',
  $a$(provider_id, hotel_id, proposal_type,$a$, $b$(provider_id, hotel_id, stay_id, proposal_type,$b$,
  $a$values (v_provider, p_target, 'note'$a$, $b$values (v_provider, case when p_kind = 'hotel' then p_target end, case when p_kind = 'stay' then p_target end, 'note'$b$);

select public.zz_patch('public.partner_validate_page(text,uuid,text)',
  $a$team_validated_at = null, team_validated_by = null;
  else$a$,
  $b$team_validated_at = null, team_validated_by = null;
  elsif p_kind = 'stay' then
    insert into public.partner_page_validations (provider_id, stay_id, validated_at, validated_by, statement, ip_address)
    values (v_provider, p_target, v_at, auth.uid(), left(p_statement, 1000), nullif(btrim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1)), ''))
    on conflict (stay_id) where stay_id is not null do update
      set provider_id = excluded.provider_id, validated_at = excluded.validated_at, validated_by = excluded.validated_by,
          statement = excluded.statement, ip_address = excluded.ip_address, team_validated_at = null, team_validated_by = null;
  else$b$,
  $a$(provider_id, user_id, experience_id, hotel_id, action, after)$a$, $b$(provider_id, user_id, experience_id, hotel_id, stay_id, action, after)$b$,
  $a$case when p_kind = 'hotel' then p_target end,$a$, $b$case when p_kind = 'hotel' then p_target end, case when p_kind = 'stay' then p_target end,$b$);

-- La page telle que le client la voit, sans aucun prix.
select public.zz_patch('public.partner_listing(text,uuid)',
  $a$    where e.id = p_target;
  else$a$,
  $b$    where e.id = p_target;
  elsif p_kind = 'stay' then
    select jsonb_build_object(
      'id', e.id, 'slug', e.slug, 'status', e.status::text,
      'title', e.title, 'title_fr', e.title_fr, 'title_he', e.title_he,
      'subtitle', e.subtitle, 'subtitle_fr', e.subtitle_fr, 'subtitle_he', e.subtitle_he,
      'long_copy', e.long_copy, 'long_copy_fr', e.long_copy_fr, 'long_copy_he', e.long_copy_he,
      'duration', e.duration, 'duration_fr', e.duration_fr, 'duration_he', e.duration_he,
      'hero_image', e.hero_image, 'photos', to_jsonb(coalesce(e.photos, array[]::text[])),
      'min_party', e.min_party, 'max_party', e.max_party, 'min_nights', e.min_nights, 'max_nights', e.max_nights,
      'lead_time_days', e.lead_time_days, 'checkin_time', e.checkin_time, 'checkout_time', e.checkout_time,
      'address', e.address, 'address_fr', e.address_fr, 'address_he', e.address_he,
      'accessibility_info', e.accessibility_info, 'accessibility_info_fr', e.accessibility_info_fr, 'accessibility_info_he', e.accessibility_info_he,
      'cancellation_policy', e.cancellation_policy, 'cancellation_policy_fr', e.cancellation_policy_fr, 'cancellation_policy_he', e.cancellation_policy_he) || jsonb_build_object(
      'city', h.city, 'city_fr', h.city_fr, 'city_he', h.city_he,
      'region', h.region, 'region_fr', h.region_fr, 'region_he', h.region_he, 'region_id', h.region_id,
      'latitude', h.latitude, 'longitude', h.longitude,
      'hotel', jsonb_build_object('id', h.id, 'slug', h.slug, 'status', h.status::text, 'name', h.name, 'name_fr', h.name_fr, 'name_he', h.name_he,
        'hero_image', h.hero_image, 'photos', to_jsonb(coalesce(h.photos, array[]::text[])),
        'city', h.city, 'city_he', h.city_he, 'region', h.region, 'region_he', h.region_he, 'region_fr', h.region_fr, 'region_id', h.region_id,
        'star_rating', h.star_rating, 'check_in_time', h.check_in_time, 'check_out_time', h.check_out_time,
        'number_of_rooms', h.number_of_rooms, 'property_type', h.property_type, 'latitude', h.latitude, 'longitude', h.longitude),
      'practical', (
        select coalesce(jsonb_agg(to_jsonb(pi) order by pi.order_index), '[]'::jsonb)
        from public.experience2_practical_info pi where pi.experience_id = e.id and pi.is_visible),
      'includes', (
        select coalesce(jsonb_agg(jsonb_build_object('id', inc.id, 'title', inc.title, 'title_fr', inc.title_fr, 'title_he', inc.title_he,
                                                     'description', inc.description, 'description_fr', inc.description_fr, 'description_he', inc.description_he,
                                                     'icon_url', inc.icon_url) order by inc.order_index), '[]'::jsonb)
        from public.experience2_includes inc where inc.experience_id = e.id and inc.published))
    into v_content
    from public.experiences2 e
    left join public.hotels2 h on h.id = public.partner_stay_hotel(e.id)
    where e.id = p_target;
  else$b$,
  $a$or (p_kind = 'hotel' and pr.hotel_id = p_target))$a$,
  $b$or (p_kind = 'hotel' and pr.hotel_id = p_target) or (p_kind = 'stay' and pr.stay_id = p_target))$b$);

-- Les fiches de la proposition : une page « stay » n'y est que si elle a été choisie.
select public.zz_patch('public.partner_offer_items_of(uuid)',
  $a$    where h.status::text <> 'archived' and (it.id is not null or not exists (select 1 from o))
  )$a$,
  $b$    where h.status::text <> 'archived' and (it.id is not null or not exists (select 1 from o))
    union all
    select 'stay', s.id, s.status::text, s.title, s.title_fr, s.title_he,
           coalesce(nullif(s.hero_image, ''), s.photos[1]), coalesce(it.position, 0), s.created_at
    from public.experiences2 s
    join public.partner_offer_items it on it.stay_id = s.id and it.offer_id = (select id from o)
    where public.partner_owns_stay(p_provider, s.id)
  )$b$);

select public.zz_patch('public.admin_partner_offers()',
  $a$'kind', case when it.hotel_id is not null then 'hotel' else 'experience' end$a$,
  $b$'kind', case when it.hotel_id is not null then 'hotel' when it.stay_id is not null then 'stay' else 'experience' end$b$,
  $a$coalesce(it.hotel_id, it.experience_id)$a$, $b$coalesce(it.hotel_id, it.stay_id, it.experience_id)$b$,
  $a$coalesce(h.name, nullif(e.title_fr, ''), e.title)$a$, $b$coalesce(h.name, s.title, nullif(e.title_fr, ''), e.title)$b$,
  $a$coalesce(h.status::text, e.status)$a$, $b$coalesce(h.status::text, s.status::text, e.status)$b$,
  $a$left join public.hotels2 h on h.id = it.hotel_id$a$,
  $b$left join public.hotels2 h on h.id = it.hotel_id
        left join public.experiences2 s on s.id = it.stay_id$b$);

select public.zz_patch('public.admin_save_partner_offer(jsonb)',
  $a$if v_kind is distinct from (case when v_type = 'hotel' then 'hotel' else 'experience' end) then$a$,
  $b$if v_kind is null or not (case when v_type = 'hotel' then v_kind in ('hotel', 'stay') else v_kind = 'experience' end) then$b$,
  $a$    if v_id is null then
      v_title :=$a$,
  $b$    if v_id is null then
      -- Une page « expérience avec hôtel » se crée dans son éditeur, pas ici.
      if v_kind = 'stay' then raise exception 'wrong_kind'; end if;
      v_title :=$b$,
  $a$      else
        if not exists (select 1 from public.hotels2 h where h.id = v_id and h.status::text <> 'archived') then$a$,
  $b$      elsif v_kind = 'stay' then
        -- Elle appartient à l'hôtel de son parcours.
        if not exists (select 1 from public.experiences2 x where x.id = v_id and x.status::text <> 'archived') then
          raise exception 'not_found';
        end if;
        if public.partner_stay_hotel(v_id) is null then raise exception 'stay_without_hotel'; end if;
        select i.provider_id into v_owner from public.hotel2_internal i where i.hotel_id = public.partner_stay_hotel(v_id) for update;
      else
        if not exists (select 1 from public.hotels2 h where h.id = v_id and h.status::text <> 'archived') then$b$,
  $a$        else
          insert into public.hotel2_internal (hotel_id, provider_id) values (v_id, v_provider)
          on conflict$a$,
  $b$        else
          insert into public.hotel2_internal (hotel_id, provider_id)
          values (case when v_kind = 'stay' then public.partner_stay_hotel(v_id) else v_id end, v_provider)
          on conflict$b$,
  $a$insert into public.partner_offer_items (offer_id, experience_id, hotel_id, position)$a$,
  $b$insert into public.partner_offer_items (offer_id, experience_id, hotel_id, stay_id, position)$b$,
  $a$case when v_kind = 'hotel' then v_id end, v_position);$a$,
  $b$case when v_kind = 'hotel' then v_id end, case when v_kind = 'stay' then v_id end, v_position);$b$);

-- L'espace partenaire, et la liste de ses demandes.
select public.zz_patch('public.partner_space()',
  $a$    where h.status::text <> 'archived' and public.partner_owns_hotel(v_provider, h.id)
  ) x;$a$,
  $b$    where h.status::text <> 'archived' and public.partner_owns_hotel(v_provider, h.id)
    union all
    select s.status::text = 'published', s.created_at, jsonb_build_object(
      'kind', 'stay', 'id', s.id, 'slug', s.slug, 'status', s.status::text,
      'title', s.title, 'title_fr', s.title_fr, 'title_he', s.title_he,
      'city', sh.city, 'city_fr', sh.city_fr, 'city_he', sh.city_he,
      'image', coalesce(nullif(s.hero_image, ''), s.photos[1]), 'is_primary', true,
      'photos', (select count(distinct u) from unnest(array_append(coalesce(s.photos, '{}'), nullif(s.hero_image, ''))) u where u is not null),
      'has_meeting_point', true, 'has_price', true, 'has_day_contact', true,
      'validated_at', v.validated_at, 'team_validated_at', v.team_validated_at)
    from public.experiences2 s
    left join public.hotels2 sh on sh.id = public.partner_stay_hotel(s.id)
    left join public.partner_page_validations v on v.stay_id = s.id
    where public.partner_owns_stay(v_provider, s.id)
  ) x;$b$);

select public.zz_patch('public.partner_proposals()',
  $a$coalesce(e.title, h.name)$a$, $b$coalesce(e.title, h.name, s.title)$b$,
  $a$coalesce(e.title_fr, h.name_fr, h.name)$a$, $b$coalesce(e.title_fr, h.name_fr, h.name, s.title_fr, s.title)$b$,
  $a$coalesce(e.title_he, h.name_he, h.name)$a$, $b$coalesce(e.title_he, h.name_he, h.name, s.title_he, s.title)$b$,
  $a$left join public.hotels2 h on h.id = pr.hotel_id$a$,
  $b$left join public.hotels2 h on h.id = pr.hotel_id
    left join public.experiences2 s on s.id = pr.stay_id$b$);

-- Suivi go live d'un hôtel : relu quand toutes les pages de sa proposition le sont, en ligne quand
-- ses pages « expérience avec hôtel » le sont aussi. Sans page « stay », rien ne change.
select public.zz_patch('public.partner_golive_of(uuid)',
  $a$    if v_id is not null then select * into h from public.hotels2 where id = v_id; end if;$a$,
  $b$    if v_id is not null then select * into h from public.hotels2 where id = v_id; end if;
    if exists (select 1 from jsonb_array_elements(public.partner_offer_items_of(p_provider)) it where it->>'kind' = 'stay') then
      v_reviewed := not exists (
        select 1 from jsonb_array_elements(public.partner_offer_items_of(p_provider)) it,
                      jsonb_array_elements(public.partner_listing_fields_of(p_provider, it->>'kind', (it->>'id')::uuid)) f
        where f->>'state' = 'to_confirm' and not public.partner_is_empty(f->'value'));
    end if;$b$,
  $a$v_id is not null and h.status::text = 'published')$a$,
  $b$v_id is not null and h.status::text = 'published' and not exists (
        select 1 from jsonb_array_elements(public.partner_offer_items_of(p_provider)) it where it->>'kind' = 'stay' and it->>'status' <> 'published'))$b$);

select public.zz_patch('public.admin_set_page_validation(text,uuid,boolean)',
  $a$or (p_kind = 'hotel' and hotel_id = p_target)$a$,
  $b$or (p_kind = 'hotel' and hotel_id = p_target) or (p_kind = 'stay' and stay_id = p_target)$b$);

drop function public.zz_patch(text, text[]);
