-- Commission avec minimum, dans une transaction ANNULÉE (le bloc finit par l'erreur « RESULTATS »).
do $$
declare u uuid; v uuid; e uuid; r jsonb; ok boolean; out text := ''; before jsonb;
begin
  select user_id into u from public.user_roles where role = 'admin' limit 1;
  select jsonb_object_agg(id::text, public.partner_commission_of(id)) into before from public.providers;
  out := out || E'\naucun partenaire existant changé : ' || case when before::text not like '%"min"%' then 'OK' else 'ÉCHEC' end;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  r := public.admin_save_partner_offer('{"provider":{"name":"ZZ Min","provider_type":"experience","commission_type":"percent","commission_value":"20","commission_min":"50"},"items":[{"kind":"experience","new":{"title":"ZZ 165","public_price":"165"}},{"kind":"experience","new":{"title":"ZZ 250","public_price":"250"}},{"kind":"experience","new":{"title":"ZZ 400","public_price":"400"}},{"kind":"experience","new":{"title":"ZZ 30","public_price":"30"}}]}');
  v := (r->>'provider_id')::uuid;
  select x->'provider'->>'commission_min' = '50' into ok from jsonb_array_elements(public.admin_partner_offers()) x where x->'provider'->>'id' = v::text;
  out := out || E'\nminimum enregistré et relu : ' || case when ok then 'OK' else 'ÉCHEC' end;
  perform set_config('role', 'postgres', true);
  select jsonb_object_agg(s.title, i.supplier_price_adult) into r from public.standalone_experience_internal i join public.standalone_experiences s on s.id = i.experience_id where i.provider_id = v;
  out := out || format(E'\n165 → 115, 250 → 200, 400 → 320, 30 → 0 (%s) : %s', r, case when (r->>'ZZ 165')::numeric = 115 and (r->>'ZZ 250')::numeric = 200 and (r->>'ZZ 400')::numeric = 320 and (r->>'ZZ 30')::numeric = 0 then 'OK' else 'ÉCHEC' end);
  out := out || format(E'\nlibellé « %s » : %s', public.partner_commission_label(public.partner_commission_of(v)), case when public.partner_commission_label(public.partner_commission_of(v)) = '20% (minimum 50 ILS per person)' then 'OK' else 'ÉCHEC' end);
  out := out || E'\nlibellé sans minimum inchangé : ' || case when public.partner_commission_label('{"type":"percent","value":18}') = '18%' then 'OK' else 'ÉCHEC' end;
  out := out || E'\ncontrat : ' || case when public.partner_contract_variables(v)->>'commission' like '20%% (minimum 50 ILS per person)%' then 'OK' else 'ÉCHEC' end;
  select experience_id into e from public.standalone_experience_internal i join public.standalone_experiences s on s.id = i.experience_id where s.title = 'ZZ 165' and i.provider_id = v;
  perform set_config('role', 'authenticated', true);
  r := public.admin_set_experience_commercials(e, 165, null, 'percent', 10, null, true);
  out := out || E'\ncommission propre à la fiche : sans minimum : ' || case when (r->>'derived_adult')::numeric = 148.5 then 'OK' else 'ÉCHEC' end;
  perform public.admin_save_partner_offer(jsonb_build_object('provider', jsonb_build_object('id', v, 'name', 'ZZ Min', 'commission_type', 'percent', 'commission_value', '20'), 'items', jsonb_build_array(jsonb_build_object('kind', 'experience', 'id', e))));
  perform set_config('role', 'postgres', true);
  select commission_min = 50 into ok from public.providers where id = v;
  out := out || E'\nancien écran n''efface pas le minimum : ' || case when ok then 'OK' else 'ÉCHEC' end;
  update public.providers set commission_type = 'fixed', commission_value = 50, commission_fixed_unit = 'per_person' where id = v;
  select commission_min is null into ok from public.providers where id = v;
  out := out || E'\nmontant fixe : minimum retiré : ' || case when ok then 'OK' else 'ÉCHEC' end;
  raise exception E'RESULTATS%', out;
end $$;
