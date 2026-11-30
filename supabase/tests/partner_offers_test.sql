-- Scénario de test des propositions partenaires et du contrat signé par tous, à jouer dans une
-- transaction ANNULÉE. Le bloc se termine volontairement par l'erreur « RESULTATS » : rien n'est conservé.
do $$
declare
  u_admin uuid;
  u_p uuid := gen_random_uuid();
  u_h uuid := gen_random_uuid();
  r jsonb;
  s text;
  ok boolean;
  n_before int;
  v_p uuid;
  v_h uuid;
  tok text;
  e_free uuid;
  e_taken uuid;
  e_new uuid;
  sig constant text := 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  legal constant jsonb := '{"company":"Test Ltd","registration_number":"515000000","address":"1 Sea Road","lang":"fr"}';
  v_version int;
  out text := '';
begin
  select user_id into u_admin from public.user_roles where role = 'admin' limit 1;
  select e.id into e_free from public.standalone_experiences e left join public.standalone_experience_internal i on i.experience_id = e.id
    where i.provider_id is null and e.status <> 'archived' limit 1;
  select e.id into e_taken from public.standalone_experiences e join public.standalone_experience_internal i on i.experience_id = e.id
    where i.provider_id is not null and e.status <> 'archived' limit 1;
  insert into auth.users (id, email, aud, role) values (u_p, 'zz-test-offer@example.invalid', 'authenticated', 'authenticated'),
    (u_h, 'zz-test-offer-h@example.invalid', 'authenticated', 'authenticated');

  -- Droits
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  begin perform public.admin_save_partner_offer('{}'); out := out || E'\nvisiteur crée : ÉCHEC';
  exception when others then out := out || E'\nvisiteur ne peut pas créer : OK'; end;
  begin select count(*) = 0 into ok from public.partner_offers; out := out || E'\nvisiteur lit les propositions : ' || case when ok then 'OK (rien)' else 'ÉCHEC' end;
  exception when others then out := out || E'\nvisiteur ne lit pas les propositions : OK'; end;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u_p, 'role', 'authenticated')::text, true);
  begin perform public.admin_save_partner_offer('{"provider":{"name":"X"}}'); out := out || E'\nnon admin crée : ÉCHEC';
  exception when others then out := out || E'\nnon admin ne peut pas créer : OK'; end;

  -- Admin : tout ou rien
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  select count(*) into n_before from public.providers;
  begin
    perform public.admin_save_partner_offer(jsonb_build_object('provider', '{"name":"ZZ Test offer","provider_type":"experience"}'::jsonb,
      'items', jsonb_build_array('{"kind":"experience","new":{"title":"ZZ neuve"}}'::jsonb, jsonb_build_object('kind', 'experience', 'id', e_taken))));
    out := out || E'\nfiche d''un autre : ÉCHEC (acceptée)';
  exception when others then
    out := out || format(E'\nfiche d''un autre refusée (%s) : %s', sqlerrm, case when sqlerrm like 'already_linked:%' then 'OK' else 'ÉCHEC' end);
  end;
  select count(*) = n_before and not exists (select 1 from public.standalone_experiences where title = 'ZZ neuve') into ok from public.providers;
  out := out || E'\nrien créé après erreur : ' || case when ok then 'OK' else 'ÉCHEC' end;
  begin perform public.admin_save_partner_offer('{"provider":{"name":"ZZ Test offer"},"items":[]}'); out := out || E'\nsans fiche : ÉCHEC';
  exception when others then out := out || format(E'\nsans fiche refusé (%s) : OK', sqlerrm); end;

  -- Création complète
  r := public.admin_save_partner_offer(jsonb_build_object(
    'provider', '{"name":"ZZ Test offer","provider_type":"experience","language":"fr","contact_name":"Dana","email":" ZZ@Example.invalid "}'::jsonb,
    'items', jsonb_build_array('{"kind":"experience","new":{"title":"ZZ Atelier","lang":"fr","text":"Un atelier","duration":"2h","public_price":"250","photos":["https://x/a.jpg","https://x/b.jpg"]}}'::jsonb,
                               jsonb_build_object('kind', 'experience', 'id', e_free)),
    'requested_fields', '["meeting_point","public_price"]'::jsonb, 'personal_note', 'Merci'));
  v_p := (r->>'provider_id')::uuid;
  perform set_config('role', 'postgres', true);
  select e.id into e_new from public.standalone_experiences e where e.title = 'ZZ Atelier';
  select e.status = 'draft' and e.currency = 'ILS' and e.availability_mode = 'whitelist' and e.title_fr = 'ZZ Atelier' and e.hero_image = 'https://x/a.jpg'
     and jsonb_array_length(e.photos) = 1 and i.provider_id = v_p and i.public_price_adult = 250
  into ok from public.standalone_experiences e join public.standalone_experience_internal i on i.experience_id = e.id where e.id = e_new;
  out := out || E'\nbrouillon créé, fermé, en ILS, rattaché, prix public : ' || case when ok then 'OK' else 'ÉCHEC' end;
  select i.provider_id = v_p into ok from public.standalone_experience_internal i where i.experience_id = e_free;
  out := out || E'\nfiche libre rattachée : ' || case when ok then 'OK' else 'ÉCHEC' end;
  select email = 'zz@example.invalid' into ok from public.providers where id = v_p;
  out := out || E'\nemail nettoyé : ' || case when ok then 'OK' else 'ÉCHEC' end;

  perform set_config('role', 'authenticated', true);
  begin perform public.admin_save_partner_offer('{"provider":{"name":"zz test OFFER"},"items":[{"kind":"experience","new":{"title":"y"}}]}'); out := out || E'\ndoublon de partenaire : ÉCHEC';
  exception when others then out := out || format(E'\ndoublon de partenaire refusé (%s) : OK', sqlerrm); end;
  -- Modification : une seule proposition par partenaire
  perform public.admin_save_partner_offer(jsonb_build_object('provider', jsonb_build_object('id', v_p, 'name', 'ZZ Test offer', 'contact_name', 'Dana', 'language', 'fr', 'email', 'zz@example.invalid'),
    'items', jsonb_build_array(jsonb_build_object('kind', 'experience', 'id', e_new)), 'requested_fields', '["meeting_point"]'::jsonb));
  r := public.admin_partner_offers();
  select count(*) = 1 and bool_and(jsonb_array_length(x->'items') = 1) into ok from jsonb_array_elements(r) x where x->'provider'->>'id' = v_p::text;
  out := out || E'\nune seule proposition par partenaire, liste à jour : ' || case when ok then 'OK' else 'ÉCHEC' end;
  tok := public.admin_partner_link_regenerate(v_p);
  perform public.admin_save_partner_offer(jsonb_build_object('provider', jsonb_build_object('id', v_p, 'name', 'ZZ Test offer', 'contact_name', 'Dana', 'language', 'fr', 'email', 'zz@example.invalid'),
    'items', jsonb_build_array(jsonb_build_object('kind', 'experience', 'id', e_new)), 'requested_fields', '["meeting_point"]'::jsonb, 'create_link', true));
  perform public.partner_link(tok, 'session');
  perform set_config('role', 'postgres', true);
  select partner_link_token = tok and partner_link_first_opened_at is null into ok from public.providers where id = v_p;
  out := out || E'\nlien déjà envoyé gardé, aperçu admin pas compté comme ouverture : ' || case when ok then 'OK' else 'ÉCHEC' end;

  -- Par le lien
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  r := public.partner_link(tok, 'offer');
  out := out || format(E'\nlien : %s fiche(s), champs %s : %s', jsonb_array_length(r->'items'), r->'requested_fields',
    case when jsonb_array_length(r->'items') = 1 and r->'requested_fields' = '["meeting_point"]'::jsonb and r->'items'->0->>'reviewed' = 'false' then 'OK' else 'ÉCHEC' end);
  r := public.partner_link(tok, 'listing', jsonb_build_object('kind', 'experience', 'id', e_new));
  out := out || E'\naperçu du brouillon par le lien : ' || case when r->'content'->>'title' = 'ZZ Atelier' then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_link(tok, 'listing', jsonb_build_object('kind', 'experience', 'id', e_taken)); out := out || E'\nlien → fiche d''un autre : ÉCHEC';
  exception when others then out := out || E'\nlien → fiche d''un autre refusée : OK'; end;
  begin perform public.partner_offer(); out := out || E'\nvisiteur → offre en direct : ÉCHEC';
  exception when others then out := out || E'\nvisiteur → offre en direct refusée : OK'; end;
  select count(*) = 0 into ok from public.standalone_experiences where id = e_new;
  out := out || E'\nbrouillon invisible du public : ' || case when ok then 'OK' else 'ÉCHEC' end;
  r := public.partner_link(tok, 'session');
  out := out || E'\ncontrat complet en 3 langues par le lien : ' || case when r->'terms'->>'text_fr' like 'CONTRAT DE PARTENARIAT%{{company}}%' and r->'terms'->>'text_he' like '%הסכם%' and r->'contract_variables'->>'signatory_name' = 'Dana' then 'OK' else 'ÉCHEC' end;
  v_version := (r->'terms'->>'current_version')::int;
  begin perform public.partner_link(tok, 'sign_contract', '{}'); out := out || E'\nsigner par le lien seul : ÉCHEC';
  exception when others then out := out || E'\nsigner par le lien seul refusé : OK'; end;

  -- Signature avec un compte
  perform set_config('role', 'postgres', true);
  perform public.admin_link_partner_user(v_p, u_p, 'zz-test-offer@example.invalid', null);
  perform set_config('request.jwt.claims', json_build_object('sub', u_p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin perform public.partner_sign_contract(v_version, 'Dana L', 'Owner', sig, true, legal); out := out || E'\nsans commission : ÉCHEC';
  exception when others then out := out || format(E'\nsans commission refusé (%s) : OK', sqlerrm); end;
  perform set_config('role', 'postgres', true);
  update public.providers set commission_type = 'percent', commission_value = 20 where id = v_p;
  perform set_config('role', 'authenticated', true);
  begin perform public.partner_sign_contract(v_version, 'Dana L', 'Owner', sig, true, '{"company":"Test Ltd"}'); out := out || E'\nsans infos légales : ÉCHEC';
  exception when others then out := out || format(E'\nsans infos légales refusé (%s) : %s', sqlerrm, case when sqlerrm = 'legal_required' then 'OK' else 'ÉCHEC' end); end;
  begin perform public.partner_accept_terms(v_version, 'Dana'); out := out || E'\nsimple case à cocher : ÉCHEC';
  exception when others then out := out || format(E'\nsimple case refusée (%s) : OK', sqlerrm); end;
  r := public.partner_sign_contract(v_version, 'Dana L', 'Owner', sig, true, legal || jsonb_build_object('cancellation', jsonb_build_object(e_new, 24)));
  out := out || E'\nsigné, espace ouvert : ' || case when not (r->'session'->'terms'->>'must_accept')::boolean then 'OK' else 'ÉCHEC' end;
  perform public.partner_bookings();
  perform set_config('role', 'postgres', true);
  select a.rendered_text like 'CONTRAT DE PARTENARIAT%Test Ltd%515000000%Dana L, Owner%20%%ZZ Atelier: 24h%' and a.rendered_text not like '%{{%' and a.kind = 'experience_terms' and a.signature_data = sig
    into ok from public.partner_terms_acceptances a where a.provider_id = v_p;
  out := out || E'\ntexte signé complet, sans trou : ' || case when ok then 'OK' else 'ÉCHEC' end;

  -- Photos et annulation, par le lien
  select free_cancellation_hours = 24 into ok from public.standalone_experiences where id = e_new;
  out := out || E'\nnouvelle fiche à 24 h : ' || case when ok then 'OK' else 'ÉCHEC' end;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  perform public.partner_link(tok, 'set_cancellation', jsonb_build_object('id', e_new, 'hours', 48));
  r := public.partner_link(tok, 'offer');
  out := out || E'\nil choisit 48 h : ' || case when r->'items'->0->>'cancellation_hours' = '48' and r->'items'->0->>'cancellation_chosen' = 'true' then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_link(tok, 'set_cancellation', jsonb_build_object('id', e_taken, 'hours', 24)); out := out || E'\nannulation d''un autre : ÉCHEC';
  exception when others then out := out || E'\nannulation sur la fiche d''un autre refusée : OK'; end;
  perform public.partner_link(tok, 'set_photos_choice', '{"choice":"later"}');
  r := public.partner_link(tok, 'offer');
  out := out || E'\nphotos plus tard, sans lien : ' || case when r->'photos'->>'status' = 'later' and r->'photos'->>'token' is null then 'OK' else 'ÉCHEC' end;
  r := public.partner_link(tok, 'set_photos_choice', '{"choice":"someone_else"}');
  s := r->>'token';
  r := public.partner_photos_link(s, 'info');
  out := out || E'\nlien photos : ni commission ni contrat ni email : ' || case when r->>'provider_name' = 'ZZ Test offer' and r::text !~ '(commission|contract|@)' then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_photos_link(s, 'session'); out := out || E'\nlien photos → autre action : ÉCHEC';
  exception when others then out := out || E'\nlien photos → autre action refusée : OK'; end;
  begin perform public.partner_link(s, 'session'); out := out || E'\njeton photos sur le lien complet : ÉCHEC';
  exception when others then out := out || E'\njeton photos refusé sur le lien complet : OK'; end;
  begin perform public.partner_photos_link(s, 'submit', jsonb_build_object('kind', 'experience', 'id', e_new, 'photos', '["https://evil/x.jpg"]'::jsonb)); out := out || E'\nphoto d''ailleurs : ÉCHEC';
  exception when others then out := out || E'\nphoto d''ailleurs refusée : OK'; end;
  perform public.partner_photos_link(s, 'submit', jsonb_build_object('kind', 'experience', 'id', e_new, 'photos',
    jsonb_build_array('https://uqeipzfdhyjkjzvqbkeu.supabase.co/storage/v1/object/public/experience-images/partner-proposals/' || v_p || '/a.jpg')));
  perform set_config('role', 'postgres', true);
  select count(*) = 1 into ok from public.partner_proposals where provider_id = v_p and proposal_type = 'photos' and via_link and status = 'pending';
  out := out || E'\nphotos arrivées dans les demandes : ' || case when ok then 'OK' else 'ÉCHEC' end;
  select status = 'sent' and not exists (select 1 from public.standalone_experiences e where e.id = e_new and e.photos::text like '%partner-proposals%') into ok
    from public.partner_photo_requests where provider_id = v_p;
  out := out || E'\nphotos « envoyées », pas publiées toutes seules : ' || case when ok then 'OK' else 'ÉCHEC' end;

  -- Hôtel
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin perform public.admin_save_partner_offer(jsonb_build_object('provider', '{"name":"ZZ Hotel","provider_type":"hotel"}'::jsonb, 'items', '[{"kind":"experience","new":{"title":"z"}}]'::jsonb));
    out := out || E'\nexpérience sur un hôtel : ÉCHEC';
  exception when others then out := out || format(E'\nexpérience sur un hôtel refusée (%s) : OK', sqlerrm); end;
  r := public.admin_save_partner_offer(jsonb_build_object('provider', '{"name":"ZZ Hotel","provider_type":"hotel","commission_type":"percent","commission_value":"15"}'::jsonb,
    'items', '[{"kind":"hotel","new":{"title":"ZZ Hotel","city":"Haifa","text":"Sea","photos":["https://x/h.jpg"]}}]'::jsonb));
  v_h := (r->>'provider_id')::uuid;
  tok := public.admin_partner_link_regenerate(v_h);
  perform set_config('role', 'postgres', true);
  select count(*) = 1 into ok from public.providers where name = 'ZZ Hotel';
  out := out || E'\nun hôtel = un seul prestataire : ' || case when ok then 'OK' else 'ÉCHEC' end;
  perform public.admin_link_partner_user(v_h, u_h, 'zz-test-offer-h@example.invalid', null);
  perform set_config('role', 'anon', true);
  r := public.partner_link(tok, 'offer');
  out := out || E'\nlien hôtel, sa page : ' || case when r->'items'->0->>'kind' = 'hotel' then 'OK' else 'ÉCHEC' end;
  r := public.partner_link(tok, 'session');
  perform set_config('request.jwt.claims', json_build_object('sub', u_h, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  r := public.partner_sign_contract((r->'terms'->>'current_version')::int, 'Moshe', 'GM', sig, true, legal);
  out := out || E'\ncontrat hôtel signé : ' || case when not (r->'session'->'terms'->>'must_accept')::boolean then 'OK' else 'ÉCHEC' end;

  perform set_config('role', 'postgres', true);
  raise exception E'RESULTATS%', out;
end $$;
