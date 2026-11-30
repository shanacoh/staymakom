-- Un vrai contrat signé (signature au doigt, PDF) pour tous les partenaires, pas seulement les hôtels.
--  - Le contrat expérience = un bloc « parties » (société, numéro, adresse, signataire, commission)
--    suivi des conditions partenaires publiées, inchangées, dans la langue choisie.
--  - Les informations légales sont obligatoires pour signer (vérifié ici, pas seulement à l'écran).
--  - L'annulation gratuite choisie (24 h ou 48 h) est écrite dans le contrat expérience.
--  - Signer demande toujours un compte : le lien seul ne signe jamais.
-- Aucune colonne ni donnée modifiée ; aucun contrat n'était encore signé.

-- Le modèle à variables d'une version, dans une langue (contrat hôtel : en l'état, en anglais).
create function public.partner_contract_template(p_version integer, p_lang text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  t public.partner_terms_versions;
  v_lang text := case when p_lang in ('he', 'fr') then p_lang else 'en' end;
  v_text text;
begin
  select * into t from public.partner_terms_versions where version = p_version;
  if not found then return null; end if;
  if t.kind = 'hotel_contract' then return t.text_en; end if;
  v_text := case v_lang when 'he' then t.text_he when 'fr' then t.text_fr else t.text_en end;
  if coalesce(btrim(v_text), '') = '' then v_text := t.text_en; v_lang := 'en'; end if;
  if btrim(coalesce(v_text, '')) in ('', 'À rédiger', 'À coller') then return v_text; end if;
  return case v_lang
    when 'fr' then E'CONTRAT DE PARTENARIAT\n\nPartenaire : {{company}}\nNuméro d''immatriculation : {{registration_number}}\nAdresse : {{address}}\nReprésenté par : {{signatory_name}}, {{signatory_title}}\nCommission convenue : {{commission}}\nAnnulation gratuite pour le client : {{cancellation}}\nDate : {{date}}\n\n'
    when 'he' then E'הסכם שותפות\n\nהשותף: {{company}}\nמספר רישום: {{registration_number}}\nכתובת: {{address}}\nמיוצג על ידי: {{signatory_name}}, {{signatory_title}}\nעמלה מוסכמת: {{commission}}\nביטול חינם ללקוח: {{cancellation}}\nתאריך: {{date}}\n\n'
    else E'PARTNERSHIP AGREEMENT\n\nPartner: {{company}}\nRegistration number: {{registration_number}}\nAddress: {{address}}\nRepresented by: {{signatory_name}}, {{signatory_title}}\nAgreed commission: {{commission}}\nFree cancellation for the guest: {{cancellation}}\nDate: {{date}}\n\n'
  end || v_text || case v_lang
    when 'fr' then E'\n\nLe présent contrat est signé électroniquement par le représentant du Partenaire nommé ci-dessus.'
    when 'he' then E'\n\nהסכם זה נחתם אלקטרונית על ידי נציג השותף הנזכר לעיל.'
    else E'\n\nThis agreement is signed electronically by the Partner''s representative named above.'
  end;
end;
$$;

-- Le choix d'annulation du partenaire pour une de ses fiches (24 h proposé d'office, 48 h possible) :
-- appliqué tout de suite, texte affiché compris, tracé, noté « rempli par le partenaire ». Les
-- réservations déjà payées gardent leur politique.
create function public.partner_set_cancellation(p_experience_id uuid, p_hours integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  v_before integer;
  v_texts jsonb;
begin
  if not public.partner_owns_experience(v_provider, p_experience_id, true) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if p_hours is null or p_hours not in (24, 48) then
    raise exception 'invalid_hours';
  end if;
  select free_cancellation_hours into v_before from public.standalone_experiences where id = p_experience_id for update;
  if v_before is distinct from p_hours then
    v_texts := public.partner_cancellation_texts(p_hours);
    update public.standalone_experiences
    set free_cancellation_hours = p_hours,
        cancellation_policy = v_texts->>'en', cancellation_policy_fr = v_texts->>'fr', cancellation_policy_he = v_texts->>'he'
    where id = p_experience_id;
    insert into public.partner_activity_log (provider_id, user_id, experience_id, action, before, after)
    values (v_provider, auth.uid(), p_experience_id, 'rules',
            jsonb_build_object('free_cancellation_hours', v_before), jsonb_build_object('free_cancellation_hours', p_hours));
  end if;
  perform public.partner_mark_filled(v_provider, 'experience', p_experience_id, array['free_cancellation_hours']);
  return p_hours;
end;
$$;

-- Les variables, pour tous. Expériences : les commissions propres à une fiche sont citées.
create or replace function public.partner_contract_variables(p_provider uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'hotel_name', coalesce((select h.name from public.hotel2_internal hi join public.hotels2 h on h.id = hi.hotel_id
                            where hi.provider_id = p.id and p.provider_type = 'hotel' order by h.created_at limit 1), p.name),
    'company', coalesce(p.legal_name, ''),
    'registration_number', coalesce(p.tax_id, ''),
    'address', coalesce(p.address, ''),
    'signatory_name', coalesce(p.signatory_name, p.contact_name, ''),
    'signatory_title', coalesce(p.signatory_title, ''),
    'commission', coalesce(public.partner_commission_label(public.partner_commission_of(p.id)), '') ||
      case when p.provider_type = 'hotel' then '' else coalesce((
        select string_agg(' ; ' || coalesce(e.title, e.slug) || ': ' || public.partner_commission_label(jsonb_build_object(
                 'type', i.commission_type, 'value', i.commission_value, 'unit', i.commission_fixed_unit)), '' order by e.created_at)
        from public.standalone_experience_internal i join public.standalone_experiences e on e.id = i.experience_id
        where i.provider_id = p.id and i.commission_type is not null and e.status <> 'archived'), '') end,
    'cancellation', case when p.provider_type = 'hotel' then '' else coalesce((
      select string_agg(coalesce(nullif(it.value->>'title', ''), '') || ': ' || e.free_cancellation_hours || 'h', ' ; ' order by it.ordinality)
      from jsonb_array_elements(public.partner_offer_items_of(p.id)) with ordinality it(value, ordinality)
      join public.standalone_experiences e on e.id = (it.value->>'id')::uuid
      where it.value->>'kind' = 'experience'), '') end,
    'date', to_char((now() at time zone 'Asia/Jerusalem')::date, 'DD/MM/YYYY'))
  from public.providers p where p.id = p_provider
$$;

-- La session : les textes deviennent le contrat complet à variables, et les variables pour tous.
-- On ne change que ces lignes de la fonction en place.
do $$
declare
  v_def text := pg_get_functiondef('public.partner_session()'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, $a$'text_he', t.text_he, 'text_en', t.text_en, 'text_fr', t.text_fr,$a$,
    $b$'text_he', public.partner_contract_template(v_version, 'he'), 'text_en', public.partner_contract_template(v_version, 'en'),
      'text_fr', public.partner_contract_template(v_version, 'fr'),$b$);
  if v_new = v_def then raise exception 'partner_session : textes introuvables'; end if;
  v_def := v_new;
  v_new := replace(v_def, $a$case when v_kind = 'hotel_contract' then public.partner_contract_variables(p.id) end$a$,
    $b$public.partner_contract_variables(p.id)$b$);
  if v_new = v_def then raise exception 'partner_session : variables introuvables'; end if;
  execute v_new;
end $$;

-- Signature exigée pour les deux types de contrat.
create or replace function public.partner_terms_acceptances_prepare()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.partner_commission_ready(new.provider_id) then
    raise exception 'commission_missing';
  end if;
  new.kind := coalesce((select v.kind from public.partner_terms_versions v where v.version = new.version), 'experience_terms');
  if new.signature_data is null or not coalesce(new.authorized_to_sign, false) then
    raise exception 'signature_required';
  end if;
  new.commission_snapshot := coalesce(public.partner_commission_of(new.provider_id), '{}'::jsonb);
  return new;
end;
$$;

create or replace function public.partner_sign_contract(
  p_version integer, p_signer_name text, p_signer_title text, p_signature text, p_authorized boolean, p_company jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider uuid := public.partner_require();
  v_current integer := public.partner_current_terms_version_for(v_provider);
  v_name text := left(btrim(coalesce(p_signer_name, '')), 200);
  v_title text := left(btrim(coalesce(p_signer_title, '')), 200);
  v_headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_now timestamptz := now();
  v_template text;
  v_vars jsonb;
  v_text text;
  v_id uuid;
begin
  if public.partner_in_link_mode() then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if v_current is null or p_version is distinct from v_current then
    raise exception 'terms_version_outdated';
  end if;
  if length(v_name) < 2 or length(v_title) < 2 then
    raise exception 'signer_required';
  end if;
  if not coalesce(p_authorized, false) then
    raise exception 'authorization_required';
  end if;
  if p_signature is null or p_signature !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' or length(p_signature) > 400000 then
    raise exception 'signature_required';
  end if;
  v_template := public.partner_contract_template(v_current, p_company->>'lang');
  if btrim(coalesce(v_template, '')) in ('', 'À rédiger', 'À coller') then
    raise exception 'contract_not_ready';
  end if;

  -- Ses informations mettent à jour sa fiche.
  update public.providers p set
    legal_name = coalesce(nullif(left(btrim(p_company->>'company'), 200), ''), p.legal_name),
    tax_id = coalesce(nullif(left(btrim(p_company->>'registration_number'), 60), ''), p.tax_id),
    address = coalesce(nullif(left(btrim(p_company->>'address'), 400), ''), p.address),
    signatory_name = v_name,
    signatory_title = v_title
  where p.id = v_provider;

  -- Pas de contrat à trous.
  if exists (select 1 from public.providers p where p.id = v_provider
             and (coalesce(btrim(p.legal_name), '') = '' or coalesce(btrim(p.tax_id), '') = '' or coalesce(btrim(p.address), '') = '')) then
    raise exception 'legal_required';
  end if;

  -- Son choix d'annulation, fiche par fiche (la fonction vérifie que la fiche est à lui).
  if jsonb_typeof(p_company->'cancellation') = 'object' then
    perform public.partner_set_cancellation(c.key::uuid, c.value::integer)
    from jsonb_each_text(p_company->'cancellation') c;
  end if;

  v_vars := public.partner_contract_variables(v_provider);
  v_text := public.partner_render_contract(v_template, v_vars);

  insert into public.partner_terms_acceptances (
    provider_id, user_id, version, signer_name, signer_title, signature_data, authorized_to_sign,
    contract_variables, rendered_text, accepted_at, ip_address, user_agent)
  values (
    v_provider, auth.uid(), v_current, v_name, v_title, p_signature, true, v_vars, v_text, v_now,
    nullif(btrim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1)), ''),
    left(v_headers->>'user-agent', 500))
  returning id into v_id;

  update public.providers set terms_accepted_at = v_now, terms_version = v_current::text where id = v_provider;

  return jsonb_build_object('acceptance_id', v_id, 'session', public.partner_session());
end;
$$;

-- Nouvelle fiche créée depuis une proposition : 24 h d'office.
do $$
declare
  v_def text := pg_get_functiondef('public.admin_save_partner_offer(jsonb)'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, $a$        v_price := nullif(n->>'public_price', '')::numeric;$a$,
    $b$        update public.standalone_experiences
        set free_cancellation_hours = 24,
            cancellation_policy = public.partner_cancellation_texts(24)->>'en',
            cancellation_policy_fr = public.partner_cancellation_texts(24)->>'fr',
            cancellation_policy_he = public.partner_cancellation_texts(24)->>'he'
        where id = v_id;
        v_price := nullif(n->>'public_price', '')::numeric;$b$);
  if v_new = v_def then raise exception 'admin_save_partner_offer : point d''ajout introuvable'; end if;
  execute v_new;
end $$;

revoke all on function public.partner_contract_template(integer, text), public.partner_set_cancellation(uuid, integer) from public, anon, authenticated;
grant execute on function public.partner_set_cancellation(uuid, integer) to authenticated;
