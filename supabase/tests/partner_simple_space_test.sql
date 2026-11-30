-- Scénario de l'espace simplifié, dans une transaction ANNULÉE (le bloc finit par l'erreur « RESULTATS »).
do $$
declare
  u_admin uuid; u_p uuid := gen_random_uuid(); u_o uuid := gen_random_uuid();
  v_p uuid; v_o uuid; e uuid; e_other uuid; r jsonb; ok boolean; tok text; v_version int; out text := '';
  sig constant text := 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  bank constant jsonb := '{"holder":"Dana Ltd","bank":"Leumi (10)","branch":"123","account":"1234567","tax_id":"515"}';
begin
  select user_id into u_admin from public.user_roles where role = 'admin' limit 1;
  insert into auth.users (id, email, aud, role) values (u_p, 'zz-space@example.invalid', 'authenticated', 'authenticated'), (u_o, 'zz-space2@example.invalid', 'authenticated', 'authenticated');
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  r := public.admin_save_partner_offer('{"provider":{"name":"ZZ Space","provider_type":"experience","language":"fr","contact_name":"Dana","commission_type":"percent","commission_value":"20"},"items":[{"kind":"experience","new":{"title":"ZZ Page","text":"Histoire"}}],"create_link":true}');
  v_p := (r->>'provider_id')::uuid;
  r := public.admin_save_partner_offer('{"provider":{"name":"ZZ Autre","provider_type":"experience"},"items":[{"kind":"experience","new":{"title":"ZZ Autre page"}}]}');
  v_o := (r->>'provider_id')::uuid;
  perform set_config('role', 'postgres', true);
  select experience_id into e from public.standalone_experience_internal where provider_id = v_p;
  select experience_id into e_other from public.standalone_experience_internal where provider_id = v_o;
  select partner_link_token into tok from public.providers where id = v_p;
  perform public.admin_link_partner_user(v_p, u_p, 'zz-space@example.invalid', null);
  perform public.admin_link_partner_user(v_o, u_o, 'zz-space2@example.invalid', null);

  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin perform public.partner_space(); out := out || E'\nvisiteur → espace : ÉCHEC'; exception when others then out := out || E'\nvisiteur refusé : OK'; end;
  begin perform public.partner_link(tok, 'submit_bank', bank); out := out || E'\nlien → banque : ÉCHEC'; exception when others then out := out || E'\nbanque par le lien refusée : OK'; end;
  begin select count(*) = 0 into ok from public.partner_page_validations; out := out || E'\nvisiteur lit les validations : ' || case when ok then 'OK (rien)' else 'ÉCHEC' end;
  exception when others then out := out || E'\nvisiteur ne lit pas les validations : OK'; end;

  perform set_config('request.jwt.claims', json_build_object('sub', u_p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin perform public.partner_submit_bank(bank); out := out || E'\nbanque avant signature : ÉCHEC'; exception when others then out := out || format(E'\nbanque avant signature refusée (%s) : OK', sqlerrm); end;
  begin perform public.partner_validate_page('experience', e, 'Je valide ma page et mon calendrier'); out := out || E'\nvalider avant signature : ÉCHEC'; exception when others then out := out || E'\nvalider avant signature refusé : OK'; end;
  v_version := (public.partner_session()->'terms'->>'current_version')::int;
  perform public.partner_sign_contract(v_version, 'Dana L', 'Owner', sig, true, '{"company":"Dana Ltd","registration_number":"515","address":"1 Sea"}');

  r := public.partner_space();
  out := out || E'\nespace : page à valider, infos manquantes : ' || case when jsonb_array_length(r->'pages') = 1 and r->'pages'->0->>'validated_at' is null
    and r->'pages'->0->>'has_meeting_point' = 'false' and r->'bank'->>'done' = 'false' and r->'day_contact'->>'done' = 'false' then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_validate_page('experience', e_other, 'Je valide ma page et mon calendrier'); out := out || E'\nvalider la page d''un autre : ÉCHEC'; exception when others then out := out || E'\nvalider la page d''un autre refusé : OK'; end;
  begin perform public.partner_validate_page('experience', e, ''); out := out || E'\nsans engagement : ÉCHEC'; exception when others then out := out || E'\nsans engagement refusé : OK'; end;
  perform public.partner_validate_page('experience', e, 'Je valide ma page et mon calendrier');
  r := public.partner_space();
  out := out || E'\npage validée par lui, pas publiée : ' || case when r->'pages'->0->>'validated_at' is not null and r->'pages'->0->>'team_validated_at' is null and r->'pages'->0->>'status' = 'draft' then 'OK' else 'ÉCHEC' end;
  begin perform public.admin_set_page_validation('experience', e, true); out := out || E'\npartenaire → validation équipe : ÉCHEC'; exception when others then out := out || E'\nvalidation équipe réservée aux admins : OK'; end;

  out := out || E'\npoint de rendez-vous appliqué : ' || case when public.partner_set_meeting_point(e, 'Devant la mer') = 'applied' then 'OK' else 'ÉCHEC' end;
  out := out || E'\npuis seulement proposé : ' || case when public.partner_set_meeting_point(e, 'Derrière la mer') = 'proposed' then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_set_meeting_point(e_other, 'x'); out := out || E'\npoint de rendez-vous d''un autre : ÉCHEC'; exception when others then out := out || E'\npoint de rendez-vous d''un autre refusé : OK'; end;

  begin perform public.partner_submit_bank(bank || '{"account":"12"}'); out := out || E'\ncompte invalide : ÉCHEC'; exception when others then out := out || format(E'\ncompte invalide refusé (%s) : OK', sqlerrm); end;
  begin perform public.partner_submit_bank(bank || '{"confirmation_path":"bank/autre/x.pdf"}'); out := out || E'\nfichier d''un autre : ÉCHEC'; exception when others then out := out || E'\nfichier d''un autre dossier refusé : OK'; end;
  perform public.partner_submit_bank(bank);
  r := public.partner_space();
  out := out || E'\nbanque enregistrée, numéro masqué : ' || case when r->'bank'->>'done' = 'true' and r->'bank'->>'last' = '567' and r::text not like '%1234567%' then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_submit_bank(bank || '{"account":"9999999"}'); out := out || E'\nchanger la banque : ÉCHEC'; exception when others then out := out || format(E'\nbanque verrouillée (%s) : OK', sqlerrm); end;
  begin perform public.admin_reopen_partner_bank(v_p); out := out || E'\npartenaire rouvre : ÉCHEC'; exception when others then out := out || E'\nrouvrir réservé aux admins : OK'; end;
  select count(*) = 0 into ok from public.providers;
  out := out || E'\ntable des prestataires fermée au partenaire : ' || case when ok then 'OK' else 'ÉCHEC' end;

  perform set_config('role', 'postgres', true);
  select not exists (select 1 from public.partner_activity_log where provider_id = v_p and (after::text like '%1234567%' or before::text like '%1234567%')) into ok;
  out := out || E'\nnuméro de compte absent du journal : ' || case when ok then 'OK' else 'ÉCHEC' end;
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  perform public.admin_set_page_validation('experience', e, true);
  perform public.admin_reopen_partner_bank(v_p);
  perform set_config('request.jwt.claims', json_build_object('sub', u_p, 'role', 'authenticated')::text, true);
  r := public.partner_space();
  out := out || E'\néquipe valide, rouvre la banque : ' || case when r->'pages'->0->>'team_validated_at' is not null and r->'bank'->>'done' = 'false' then 'OK' else 'ÉCHEC' end;
  perform public.partner_submit_bank(bank);
  raise exception E'RESULTATS%', out;
end $$;
