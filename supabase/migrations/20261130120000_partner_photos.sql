-- Photos d'un partenaire, déposées directement depuis son lien (plus par WhatsApp).
--  - Déposées : elles arrivent dans « Modifications demandées » (rien ne paraît sans « Accepter »).
--  - « Plus tard » : ne bloque rien, l'équipe le voit.
--  - « Quelqu'un d'autre » : un lien séparé, qui n'ouvre QUE le dépôt de photos (ni contrat, ni
--    commission, ni fiche). Les fichiers passent par la fonction serveur `partner-photo-upload`.
-- À appliquer après 20261130110000_partner_contract_all.sql. Uniquement des ajouts.

create table public.partner_photo_requests (
  provider_id uuid primary key references public.providers (id) on delete cascade,
  status text not null default 'later' check (status in ('later', 'someone_else', 'sent')),
  token text unique,
  updated_at timestamptz not null default now()
);
comment on table public.partner_photo_requests is
  'Où en sont les photos d''un partenaire (plus tard, quelqu''un d''autre, envoyées) et le jeton du lien de dépôt à transférer.';
alter table public.partner_photo_requests enable row level security;
revoke all on table public.partner_photo_requests from anon, authenticated;
grant select on table public.partner_photo_requests to authenticated;
grant all on table public.partner_photo_requests to service_role;
create policy partner_photo_requests_admin_read on public.partner_photo_requests for select to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role));

-- « Plus tard » ou « Quelqu'un d'autre » (qui crée le lien de dépôt, une seule fois).
create function public.partner_set_photos_choice(p_choice text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  q public.partner_photo_requests;
begin
  if p_choice is null or p_choice not in ('later', 'someone_else') then
    raise exception 'invalid_choice';
  end if;
  insert into public.partner_photo_requests as t (provider_id, status, token)
  values (v_provider, p_choice,
          case when p_choice = 'someone_else' then replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') end)
  on conflict (provider_id) do update
    set status = excluded.status, token = coalesce(t.token, excluded.token), updated_at = now()
  returning * into q;
  return jsonb_build_object('status', q.status, 'token', q.token);
end;
$$;

-- Envoyer des photos pour une fiche : une demande à valider (expérience : « Photos » ; hôtel : note).
create function public.partner_submit_photos(p_kind text, p_target uuid, p_photos jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  v_photos jsonb;
  v_lang text;
  v_id uuid;
begin
  perform public.partner_check_target(v_provider, p_kind, p_target);
  v_photos := public.partner_clean_photos(v_provider, p_photos);
  if jsonb_array_length(v_photos) = 0 then
    raise exception 'no_change';
  end if;
  if p_kind = 'experience' then
    v_id := public.partner_submit_proposal(p_target, 'photos', jsonb_build_object('photos', v_photos), null);
  else
    if (select count(*) from public.partner_proposals where provider_id = v_provider and status = 'pending') >= 30 then
      raise exception 'too_many_pending_proposals';
    end if;
    v_lang := coalesce((select p.language from public.providers p where p.id = v_provider and p.language in ('he', 'en', 'fr')), 'en');
    insert into public.partner_proposals (provider_id, hotel_id, proposal_type, section, lang, proposed, current, note, created_by)
    values (v_provider, p_target, 'note', 'photos', v_lang, jsonb_build_object('section', 'photos', 'photos', v_photos), '{}'::jsonb,
            jsonb_array_length(v_photos) || ' photo(s)', auth.uid())
    returning id into v_id;
  end if;
  insert into public.partner_photo_requests (provider_id, status) values (v_provider, 'sent')
  on conflict (provider_id) do update set status = 'sent', updated_at = now();
  return v_id;
end;
$$;

-- Le lien de dépôt seul : deux actions, rien d'autre.
create function public.partner_photos_link(p_token text, p_action text, p_args jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid;
  v_result jsonb;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{48,64}$' then
    raise exception 'invalid_link' using errcode = '42501';
  end if;
  select q.provider_id into v_provider from public.partner_photo_requests q
  join public.providers p on p.id = q.provider_id
  where q.token = p_token and p.status <> 'arrete';
  if v_provider is null then
    raise exception 'invalid_link' using errcode = '42501';
  end if;
  perform set_config('staymakom.partner_link_provider', v_provider::text, true);
  case p_action
    when 'info' then
      select jsonb_build_object('provider_name', p.name, 'language', p.language, 'items', public.partner_offer_items_of(p.id))
      into v_result from public.providers p where p.id = v_provider;
    when 'submit' then
      -- Seulement les fiches que ce lien montre.
      if not exists (select 1 from jsonb_array_elements(public.partner_offer_items_of(v_provider)) it
                     where it->>'id' = p_args->>'id' and it->>'kind' = p_args->>'kind') then
        raise exception 'not_found' using errcode = '42501';
      end if;
      v_result := to_jsonb(public.partner_submit_photos(p_args->>'kind', (p_args->>'id')::uuid, p_args->'photos'));
    else
      raise exception 'unknown_action';
  end case;
  perform set_config('staymakom.partner_link_provider', '', true);
  return v_result;
end;
$$;

-- La proposition dit aussi où en sont les photos et le choix d'annulation de chaque fiche.
create or replace function public.partner_offer()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  o public.partner_offers;
  q public.partner_photo_requests;
begin
  select * into o from public.partner_offers where provider_id = v_provider and archived_at is null;
  select * into q from public.partner_photo_requests where provider_id = v_provider;
  return jsonb_build_object(
    'personal_note', o.personal_note,
    'requested_fields', case when o.id is null then null else to_jsonb(o.requested_fields) end,
    'photos', jsonb_build_object('status', q.status, 'token', q.token),
    'items', (
      select coalesce(jsonb_agg(it.value || jsonb_build_object(
        'reviewed', (
          select not exists (
            select 1 from jsonb_array_elements(public.partner_listing_fields_of(v_provider, it.value->>'kind', (it.value->>'id')::uuid)) f
            where f->>'state' = 'to_confirm' and not public.partner_is_empty(f->'value'))),
        'cancellation_hours', (select e.free_cancellation_hours from public.standalone_experiences e
                               where e.id = (it.value->>'id')::uuid and it.value->>'kind' = 'experience'),
        'cancellation_chosen', exists (
          select 1 from jsonb_array_elements(public.partner_listing_fields_of(v_provider, it.value->>'kind', (it.value->>'id')::uuid)) f
          where f->>'key' = 'free_cancellation_hours' and f->>'source' = 'partner'))
        order by it.ordinality), '[]'::jsonb)
      from jsonb_array_elements(public.partner_offer_items_of(v_provider)) with ordinality it(value, ordinality)));
end;
$$;

-- La porte du lien : trois actions de plus.
do $$
declare
  v_def text := pg_get_functiondef('public.partner_link(text, text, jsonb)'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, $a$when 'offer' then v_result := public.partner_offer();$a$,
    $b$when 'offer' then v_result := public.partner_offer();
    when 'set_photos_choice' then v_result := public.partner_set_photos_choice(v_args->>'choice');
    when 'submit_photos' then
      v_result := to_jsonb(public.partner_submit_photos(v_args->>'kind', (v_args->>'id')::uuid, v_args->'photos'));
    when 'set_cancellation' then
      v_result := to_jsonb(public.partner_set_cancellation((v_args->>'id')::uuid, (v_args->>'hours')::integer));$b$);
  if v_new = v_def then raise exception 'partner_link : point d''ajout introuvable'; end if;
  execute v_new;
end $$;

-- La liste du back-office dit où en sont les photos.
do $$
declare
  v_def text := pg_get_functiondef('public.admin_partner_offers()'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, $a$'commission_ready', public.partner_commission_ready(p.id),$a$,
    $b$'commission_ready', public.partner_commission_ready(p.id),
      'photos_status', (select q.status from public.partner_photo_requests q where q.provider_id = p.id),$b$);
  if v_new = v_def then raise exception 'admin_partner_offers : point d''ajout introuvable'; end if;
  execute v_new;
end $$;

revoke all on function public.partner_set_photos_choice(text), public.partner_submit_photos(text, uuid, jsonb),
  public.partner_photos_link(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.partner_set_photos_choice(text), public.partner_submit_photos(text, uuid, jsonb) to authenticated;
grant execute on function public.partner_photos_link(text, text, jsonb) to anon, authenticated;
