-- Répétition des droits d'accès : tout est annulé par l'exception finale (le message donne les résultats).
do $r$ declare res text:=''; n int; cu uuid; ad uuid; tok text:=gen_random_uuid()::text; pw text:='rep-'||gen_random_uuid(); begin
select user_id into cu from user_roles where role='customer' limit 1; select user_id into ad from user_roles where role='admin' limit 1;
insert into bookings_hg(hg_booking_id,hotel_name,checkin,checkout,nights,party_size,sell_price,commission_amount,currency,status,is_cancelled,source,synced_at,confirmation_token) values('REP-'||gen_random_uuid(),'x','2020-01-01','2020-01-02',1,1,0,0,'ILS','confirmed',false,'manual_admin',now(),tok);
insert into itineraries(password,client_name,itinerary_content) values(pw,'REP','{}');
res:=res||E'\nAVANT';
perform set_config('request.jwt.claims','{"role":"anon"}',true); set local role anon;
begin insert into gift_cards(code,type,amount,status,sender_name,sender_email,recipient_email) values('REP'||left(gen_random_uuid()::text,8),'amount',1,'sent','x','x@example.invalid','x@example.invalid'); res:=res||' inconnu:carte=OUI'; exception when insufficient_privilege then res:=res||' inconnu:carte=non'; when others then res:=res||' inconnu:carte=ERR('||left(sqlerrm,60)||')'; end;
begin insert into standalone_bookings(customer_name,customer_email,custom_experience_title,booking_date,party_size,sell_price,currency,status,payment_status,source) values('REP','','','2020-01-01',1,0,'ILS','confirmed','pending','manual_admin'); res:=res||' inconnu:resa_exp=OUI'; exception when insufficient_privilege then res:=res||' inconnu:resa_exp=non'; when others then res:=res||' inconnu:resa_exp=ERR('||left(sqlerrm,60)||')'; end;
begin insert into bookings_hg(hg_booking_id,hotel_name,checkin,checkout,nights,party_size,sell_price,commission_amount,currency,status,is_cancelled,source,synced_at,confirmation_token) values('REP-'||gen_random_uuid(),'x','2020-01-01','2020-01-02',1,1,0,0,'ILS','confirmed',false,'manual_admin',now(),null); res:=res||' inconnu:resa_hotel=OUI'; exception when insufficient_privilege then res:=res||' inconnu:resa_hotel=non'; when others then res:=res||' inconnu:resa_hotel=ERR('||left(sqlerrm,60)||')'; end;
begin update hotel2_extras set name=name; get diagnostics n=row_count; res:=res||' inconnu:extras='||n; exception when others then res:=res||' inconnu:extras=ERR'; end;
begin update experience2_highlight_tags set id=id; get diagnostics n=row_count; res:=res||' inconnu:tags='||n; exception when others then res:=res||' inconnu:tags=ERR('||left(sqlerrm,40)||')'; end;
select count(*) into n from hotel2_extras; res:=res||' inconnu:lit_extras='||n;
select count(*) into n from bookings_hg; res:=res||' inconnu:lit_hotel='||n;
reset role;
perform set_config('request.jwt.claims',json_build_object('sub',cu,'role','authenticated')::text,true); set local role authenticated;
begin insert into gift_cards(code,type,amount,status,sender_name,sender_email,recipient_email) values('REP'||left(gen_random_uuid()::text,8),'amount',1,'sent','x','x@example.invalid','x@example.invalid'); res:=res||' client:carte=OUI'; exception when insufficient_privilege then res:=res||' client:carte=non'; when others then res:=res||' client:carte=ERR('||left(sqlerrm,60)||')'; end;
begin insert into standalone_bookings(customer_name,customer_email,custom_experience_title,booking_date,party_size,sell_price,currency,status,payment_status,source) values('REP','','','2020-01-01',1,0,'ILS','confirmed','pending','manual_admin'); res:=res||' client:resa_exp=OUI'; exception when insufficient_privilege then res:=res||' client:resa_exp=non'; when others then res:=res||' client:resa_exp=ERR('||left(sqlerrm,60)||')'; end;
begin insert into bookings_hg(hg_booking_id,hotel_name,checkin,checkout,nights,party_size,sell_price,commission_amount,currency,status,is_cancelled,source,synced_at,confirmation_token) values('REP-'||gen_random_uuid(),'x','2020-01-01','2020-01-02',1,1,0,0,'ILS','confirmed',false,'manual_admin',now(),null); res:=res||' client:resa_hotel=OUI'; exception when insufficient_privilege then res:=res||' client:resa_hotel=non'; when others then res:=res||' client:resa_hotel=ERR('||left(sqlerrm,60)||')'; end;
begin update hotel2_extras set name=name; get diagnostics n=row_count; res:=res||' client:extras='||n; exception when others then res:=res||' client:extras=ERR'; end;
begin update experience2_highlight_tags set id=id; get diagnostics n=row_count; res:=res||' client:tags='||n; exception when others then res:=res||' client:tags=ERR('||left(sqlerrm,40)||')'; end;
select count(*) into n from hotel2_extras; res:=res||' client:lit_extras='||n;
select count(*) into n from bookings_hg; res:=res||' client:lit_hotel='||n;
reset role;
execute $m$-- Réservations d'hôtel : accès public fermé.
-- 1. La page de confirmation lit UNE réservation, avec son jeton exact, par une fonction dédiée.
-- 2. Plus de lecture libre des réservations ayant un jeton.
-- 3. Plus d'ajout libre : les réservations sont créées par nos fonctions serveur ou par un admin.

CREATE OR REPLACE FUNCTION public.hotel_booking_by_token(p_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'id', b.id, 'hg_booking_id', b.hg_booking_id, 'experience_id', b.experience_id, 'hotel_id', b.hotel_id,
    'checkin', b.checkin, 'checkout', b.checkout, 'nights', b.nights, 'party_size', b.party_size,
    'sell_price', b.sell_price, 'paid_amount', b.paid_amount, 'currency', b.currency,
    'status', b.status, 'hg_status', b.hg_status, 'board_type', b.board_type,
    'room_code', b.room_code, 'room_name', b.room_name, 'rate_plan', b.rate_plan,
    'customer_email', b.customer_email, 'hg_raw_data', b.hg_raw_data,
    'confirmation_token', b.confirmation_token, 'is_cancelled', b.is_cancelled, 'cancelled_at', b.cancelled_at
  )
  FROM public.bookings_hg b
  WHERE length(p_token) >= 20 AND b.confirmation_token = p_token
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.hotel_booking_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hotel_booking_by_token(text) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can view booking by confirmation token" ON public.bookings_hg;
DROP POLICY IF EXISTS "Allow booking insert from checkout" ON public.bookings_hg;
$m$;
execute $m$-- Plus d'ajout libre de cartes cadeaux ni de réservations d'expérience.
-- Cartes : créées par un admin (« Admins can manage all gift cards »).
-- Réservations : créées par nos fonctions serveur (clé de service) ou par un admin (standalone_bookings_admin_all).
-- Retour en arrière : recréer les deux règles en INSERT WITH CHECK (true)
--   (gift_cards : rôles anon, authenticated ; standalone_bookings : public).
DROP POLICY IF EXISTS "Anyone can create gift cards" ON public.gift_cards;
DROP POLICY IF EXISTS "standalone_bookings_insert" ON public.standalone_bookings;
$m$;
execute $m$-- Droits trop larges, fermés. La lecture publique et les droits admin ne changent pas.
-- Retour en arrière : anciennes règles notées sous chaque bloc.

-- 1. Extras d'hôtel (prix) : la règle admin existante reste seule pour écrire.
DROP POLICY IF EXISTS "hotel2_extras_insert" ON public.hotel2_extras; -- INSERT auth.role() = 'authenticated'
DROP POLICY IF EXISTS "hotel2_extras_update" ON public.hotel2_extras; -- UPDATE auth.role() = 'authenticated'
DROP POLICY IF EXISTS "hotel2_extras_delete" ON public.hotel2_extras; -- DELETE auth.role() = 'authenticated'

-- 2. Étiquettes des fiches : écriture admin (avant : ALL USING true).
DROP POLICY IF EXISTS "Admins can manage experience2_highlight_tags" ON public.experience2_highlight_tags;
CREATE POLICY "Admins can manage experience2_highlight_tags" ON public.experience2_highlight_tags
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 3. Un responsable d'hôtel ne change plus lui-même son hôtel (avant : UPDATE auth.uid() = user_id).
DROP POLICY IF EXISTS "Hotel admins can update their own profile" ON public.hotel_admins;

-- 4. Alertes et contrôles : écrits par le serveur (avant : INSERT WITH CHECK true).
DROP POLICY IF EXISTS "Service can insert alerts" ON public.alerts;
DROP POLICY IF EXISTS "Service can insert health_checks" ON public.health_checks;

-- 5. Itinéraires : un seul, avec son mot de passe exact (avant : SELECT USING true).
CREATE OR REPLACE FUNCTION public.itinerary_by_password(p_password text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object('client_name', i.client_name, 'itinerary_content', i.itinerary_content)
  FROM public.itineraries i
  WHERE btrim(p_password) <> '' AND i.password = btrim(p_password)
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.itinerary_by_password(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.itinerary_by_password(text) TO anon, authenticated, service_role;
DROP POLICY IF EXISTS "Read itinerary by password" ON public.itineraries;
$m$;
res:=res||E'\nAPRES';
perform set_config('request.jwt.claims','{"role":"anon"}',true); set local role anon;
begin insert into gift_cards(code,type,amount,status,sender_name,sender_email,recipient_email) values('REP'||left(gen_random_uuid()::text,8),'amount',1,'sent','x','x@example.invalid','x@example.invalid'); res:=res||' inconnu:carte=OUI'; exception when insufficient_privilege then res:=res||' inconnu:carte=non'; when others then res:=res||' inconnu:carte=ERR('||left(sqlerrm,60)||')'; end;
begin insert into standalone_bookings(customer_name,customer_email,custom_experience_title,booking_date,party_size,sell_price,currency,status,payment_status,source) values('REP','','','2020-01-01',1,0,'ILS','confirmed','pending','manual_admin'); res:=res||' inconnu:resa_exp=OUI'; exception when insufficient_privilege then res:=res||' inconnu:resa_exp=non'; when others then res:=res||' inconnu:resa_exp=ERR('||left(sqlerrm,60)||')'; end;
begin insert into bookings_hg(hg_booking_id,hotel_name,checkin,checkout,nights,party_size,sell_price,commission_amount,currency,status,is_cancelled,source,synced_at,confirmation_token) values('REP-'||gen_random_uuid(),'x','2020-01-01','2020-01-02',1,1,0,0,'ILS','confirmed',false,'manual_admin',now(),null); res:=res||' inconnu:resa_hotel=OUI'; exception when insufficient_privilege then res:=res||' inconnu:resa_hotel=non'; when others then res:=res||' inconnu:resa_hotel=ERR('||left(sqlerrm,60)||')'; end;
begin update hotel2_extras set name=name; get diagnostics n=row_count; res:=res||' inconnu:extras='||n; exception when others then res:=res||' inconnu:extras=ERR'; end;
begin update experience2_highlight_tags set id=id; get diagnostics n=row_count; res:=res||' inconnu:tags='||n; exception when others then res:=res||' inconnu:tags=ERR('||left(sqlerrm,40)||')'; end;
select count(*) into n from hotel2_extras; res:=res||' inconnu:lit_extras='||n;
select count(*) into n from bookings_hg; res:=res||' inconnu:lit_hotel='||n;
reset role;
perform set_config('request.jwt.claims',json_build_object('sub',cu,'role','authenticated')::text,true); set local role authenticated;
begin insert into gift_cards(code,type,amount,status,sender_name,sender_email,recipient_email) values('REP'||left(gen_random_uuid()::text,8),'amount',1,'sent','x','x@example.invalid','x@example.invalid'); res:=res||' client:carte=OUI'; exception when insufficient_privilege then res:=res||' client:carte=non'; when others then res:=res||' client:carte=ERR('||left(sqlerrm,60)||')'; end;
begin insert into standalone_bookings(customer_name,customer_email,custom_experience_title,booking_date,party_size,sell_price,currency,status,payment_status,source) values('REP','','','2020-01-01',1,0,'ILS','confirmed','pending','manual_admin'); res:=res||' client:resa_exp=OUI'; exception when insufficient_privilege then res:=res||' client:resa_exp=non'; when others then res:=res||' client:resa_exp=ERR('||left(sqlerrm,60)||')'; end;
begin insert into bookings_hg(hg_booking_id,hotel_name,checkin,checkout,nights,party_size,sell_price,commission_amount,currency,status,is_cancelled,source,synced_at,confirmation_token) values('REP-'||gen_random_uuid(),'x','2020-01-01','2020-01-02',1,1,0,0,'ILS','confirmed',false,'manual_admin',now(),null); res:=res||' client:resa_hotel=OUI'; exception when insufficient_privilege then res:=res||' client:resa_hotel=non'; when others then res:=res||' client:resa_hotel=ERR('||left(sqlerrm,60)||')'; end;
begin update hotel2_extras set name=name; get diagnostics n=row_count; res:=res||' client:extras='||n; exception when others then res:=res||' client:extras=ERR'; end;
begin update experience2_highlight_tags set id=id; get diagnostics n=row_count; res:=res||' client:tags='||n; exception when others then res:=res||' client:tags=ERR('||left(sqlerrm,40)||')'; end;
select count(*) into n from hotel2_extras; res:=res||' client:lit_extras='||n;
select count(*) into n from bookings_hg; res:=res||' client:lit_hotel='||n;
reset role;
perform set_config('request.jwt.claims',json_build_object('sub',ad,'role','authenticated')::text,true); set local role authenticated;
begin insert into gift_cards(code,type,amount,status,sender_name,sender_email,recipient_email) values('REP'||left(gen_random_uuid()::text,8),'amount',1,'sent','x','x@example.invalid','x@example.invalid'); res:=res||' admin:carte=OUI'; exception when insufficient_privilege then res:=res||' admin:carte=non'; when others then res:=res||' admin:carte=ERR('||left(sqlerrm,60)||')'; end;
begin insert into standalone_bookings(customer_name,customer_email,custom_experience_title,booking_date,party_size,sell_price,currency,status,payment_status,source) values('REP','','','2020-01-01',1,0,'ILS','confirmed','pending','manual_admin'); res:=res||' admin:resa_exp=OUI'; exception when insufficient_privilege then res:=res||' admin:resa_exp=non'; when others then res:=res||' admin:resa_exp=ERR('||left(sqlerrm,60)||')'; end;
begin insert into bookings_hg(hg_booking_id,hotel_name,checkin,checkout,nights,party_size,sell_price,commission_amount,currency,status,is_cancelled,source,synced_at,confirmation_token) values('REP-'||gen_random_uuid(),'x','2020-01-01','2020-01-02',1,1,0,0,'ILS','confirmed',false,'manual_admin',now(),null); res:=res||' admin:resa_hotel=OUI'; exception when insufficient_privilege then res:=res||' admin:resa_hotel=non'; when others then res:=res||' admin:resa_hotel=ERR('||left(sqlerrm,60)||')'; end;
begin update hotel2_extras set name=name; get diagnostics n=row_count; res:=res||' admin:extras='||n; exception when others then res:=res||' admin:extras=ERR'; end;
begin update experience2_highlight_tags set id=id; get diagnostics n=row_count; res:=res||' admin:tags='||n; exception when others then res:=res||' admin:tags=ERR('||left(sqlerrm,40)||')'; end;
select count(*) into n from hotel2_extras; res:=res||' admin:lit_extras='||n;
select count(*) into n from bookings_hg; res:=res||' admin:lit_hotel='||n;
reset role;
perform set_config('request.jwt.claims','{"role":"anon"}',true); set local role anon;
res:=res||E'\nJETON bon='||(hotel_booking_by_token(tok) is not null)||' faux='||(hotel_booking_by_token(gen_random_uuid()::text) is not null)||' MDP bon='||(itinerary_by_password(pw) is not null)||' vide='||(itinerary_by_password('') is not null); select count(*) into n from itineraries; res:=res||' itineraires_lus='||n; reset role;
raise exception 'REPETITION ANNULEE %',res; end $r$;