-- Pages « expérience avec hôtel » dans les propositions, à jouer dans une transaction ANNULÉE (le bloc
-- se termine volontairement par l'erreur « RESULTATS »).
do $$
declare
  u_admin uuid;
  v_p uuid; v_h uuid; v_stay uuid; v_other_stay uuid; v_hidden uuid;
  tok text; r jsonb; ok boolean; n int; v_note uuid;
  out text := '';
begin
  select user_id into u_admin from public.user_roles where role = 'admin' limit 1;
  insert into public.hotels2 (slug, status, name, city, hero_image, photos) values ('zz-stay-hotel', 'draft', 'ZZ Hotel', 'Haifa', 'https://x/h0.jpg', array['https://x/h1.jpg']) returning id into v_h;
  select provider_id into v_p from public.hotel2_internal where hotel_id = v_h;
  if v_p is null then
    insert into public.providers (name, provider_type) values ('ZZ Hotel', 'hotel') returning id into v_p;
    insert into public.hotel2_internal (hotel_id, provider_id) values (v_h, v_p) on conflict (hotel_id) do update set provider_id = excluded.provider_id;
  end if;
  insert into public.experiences2 (slug, status, title, hotel_id, hero_image, long_copy, base_price) values ('zz-stay', 'draft', 'ZZ Stay', v_h, 'https://x/s0.jpg', 'Récit', 999) returning id into v_stay;
  insert into public.experiences2 (slug, status, title, hotel_id, base_price) values ('zz-hidden', 'draft', 'ZZ Hidden', v_h, 1) returning id into v_hidden;
  insert into public.experience2_includes (experience_id, title, published, order_index) values (v_stay, 'ZZ Jacuzzi', true, 1), (v_stay, 'ZZ Secret', false, 2);
  select e.id into v_other_stay from public.experiences2 e join public.hotel2_internal i on i.hotel_id = e.hotel_id where i.provider_id is not null and i.provider_id <> v_p and e.status::text <> 'archived' limit 1;

  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    perform public.admin_save_partner_offer(jsonb_build_object('provider', jsonb_build_object('id', v_p, 'name', 'ZZ Hotel'), 'items', jsonb_build_array(jsonb_build_object('kind', 'stay', 'id', v_other_stay))));
    out := out || E'\npage d''un autre hôtel : ÉCHEC';
  exception when others then out := out || format(E'\npage d''un autre hôtel refusée : %s', case when sqlerrm like 'already_linked:%' then 'OK' else 'ÉCHEC ' || sqlerrm end); end;
  begin
    perform public.admin_save_partner_offer(jsonb_build_object('provider', jsonb_build_object('id', v_p, 'name', 'ZZ Hotel'), 'items', '[{"kind":"stay","new":{"title":"X"}}]'::jsonb));
    out := out || E'\ncréation refusée : ÉCHEC';
  exception when others then out := out || format(E'\ncréation depuis la proposition refusée : %s', case when sqlerrm = 'wrong_kind' then 'OK' else 'ÉCHEC ' || sqlerrm end); end;
  perform public.admin_save_partner_offer(jsonb_build_object('provider', jsonb_build_object('id', v_p, 'name', 'ZZ Hotel', 'language', 'fr'), 'create_link', true, 'items', jsonb_build_array(jsonb_build_object('kind', 'stay', 'id', v_stay))));
  select count(*) into n from jsonb_array_elements(public.admin_partner_offers()) o, jsonb_array_elements(o->'items') it where it->>'id' = v_stay::text and it->>'kind' = 'stay' and it->>'title' = 'ZZ Stay' and it->>'status' = 'draft';
  out := out || E'\nliste du back-office : ' || case when n = 1 then 'OK' else 'ÉCHEC' end;
  perform set_config('role', 'postgres', true);
  select partner_link_token into tok from public.providers where id = v_p;

  -- Le partenaire, par son lien, sans compte
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  r := public.partner_link(tok, 'offer');
  out := out || E'\nsa proposition montre la page seule : ' || case when jsonb_array_length(r->'items') = 1 and r->'items'->0->>'kind' = 'stay' and not (r->'items'->0->>'reviewed')::boolean then 'OK' else 'ÉCHEC ' || r::text end;
  r := public.partner_link(tok, 'listing', jsonb_build_object('kind', 'stay', 'id', v_stay));
  out := out || E'\naperçu complet : ' || case when r->'content'->>'title' = 'ZZ Stay' and r->'content'->'hotel'->>'name' = 'ZZ Hotel' and jsonb_array_length(r->'content'->'includes') = 1 then 'OK' else 'ÉCHEC' end;
  out := out || E'\naucun prix : ' || case when r::text !~ '999|base_price|net_' then 'OK' else 'ÉCHEC' end;
  out := out || E'\nphotos complétées par l''hôtel, dans l''ordre : ' || case when (select f->'value' from jsonb_array_elements(r->'fields') f where f->>'key' = 'photos') = '["https://x/s0.jpg","https://x/h0.jpg","https://x/h1.jpg"]'::jsonb then 'OK' else 'ÉCHEC' end;
  begin perform public.partner_link(tok, 'listing', jsonb_build_object('kind', 'stay', 'id', v_hidden)); out := out || E'\nautre brouillon : ÉCHEC';
  exception when others then out := out || E'\nautre brouillon de l''hôtel invisible : OK'; end;
  begin perform public.partner_link(tok, 'listing', jsonb_build_object('kind', 'stay', 'id', v_other_stay)); out := out || E'\npage d''un autre : ÉCHEC';
  exception when others then out := out || E'\npage d''un autre hôtel invisible : OK'; end;
  begin perform public.partner_owns_stay(v_p, v_stay); out := out || E'\nfonction interne : ÉCHEC';
  exception when others then out := out || E'\nfonction interne fermée : OK'; end;
  perform public.partner_link(tok, 'confirm_section', jsonb_build_object('kind', 'stay', 'id', v_stay, 'section', s)) from unnest(array['story', 'photos', 'inclusions']) s;
  r := public.partner_link(tok, 'offer');
  out := out || E'\nrelue : ' || case when (r->'items'->0->>'reviewed')::boolean then 'OK' else 'ÉCHEC ' || (public.partner_link(tok, 'listing', jsonb_build_object('kind', 'stay', 'id', v_stay))->'fields')::text end;
  r := public.partner_link(tok, 'submit_note', jsonb_build_object('kind', 'stay', 'id', v_stay, 'section', 'story', 'text', 'Changer le titre'));
  v_note := (r #>> '{}')::uuid;
  r := public.partner_link(tok, 'proposals');
  out := out || E'\ndemande enregistrée avec le titre : ' || case when r->0->>'experience_title' = 'ZZ Stay' then 'OK' else 'ÉCHEC' end;
  r := public.partner_link(tok, 'listing', jsonb_build_object('kind', 'stay', 'id', v_stay));
  out := out || E'\ndemande en attente affichée : ' || case when jsonb_array_length(r->'pending_notes') = 1 then 'OK' else 'ÉCHEC' end;
  r := public.partner_link(tok, 'golive');
  out := out || E'\nsuivi : relu : ' || case when exists (select 1 from jsonb_array_elements(r->'steps') s where s->>'key' = 'reviewed' and (s->>'done')::boolean) then 'OK' else 'ÉCHEC' end;

  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  perform public.admin_review_partner_proposal(v_note, 'accepted', null);
  select title = 'ZZ Stay' into ok from public.experiences2 where id = v_stay;
  out := out || E'\naccepter ne change rien sur la page : ' || case when ok then 'OK' else 'ÉCHEC' end;
  perform set_config('role', 'postgres', true);
  update public.partner_offers set archived_at = now() where provider_id = v_p;
  out := out || E'\nproposition archivée : brouillon refermé : ' || case when not public.partner_owns_stay(v_p, v_stay) then 'OK' else 'ÉCHEC' end;
  update public.experiences2 set status = 'published' where id = v_stay;
  out := out || E'\nen ligne : visible dans son espace : ' || case when public.partner_owns_stay(v_p, v_stay) then 'OK' else 'ÉCHEC' end;
  raise exception E'RESULTATS%', out;
end $$;
