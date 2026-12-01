-- Droits trop larges, fermés. La lecture publique et les droits admin ne changent pas.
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
