-- Un nouveau compte est toujours « client ». Avant, la base recopiait le rôle (et l'hôtel) écrits
-- dans la demande d'inscription, que le visiteur contrôle. Les autres rôles sont donnés ensuite :
-- par un admin (back-office, fonction manage-users) ou par admin_link_partner_user (partenaires).
-- Retour en arrière : version précédente dans 20260919000600_create_lead_for_every_new_account.sql.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_lead_id uuid;
  v_display_name text;
BEGIN
  v_display_name := COALESCE(
    NULLIF(TRIM(new.raw_user_meta_data->>'display_name'), ''),
    NULLIF(TRIM(CONCAT(
      COALESCE(new.raw_user_meta_data->>'first_name', ''),
      ' ',
      COALESCE(new.raw_user_meta_data->>'last_name', '')
    )), ''),
    NULLIF(TRIM(new.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(new.raw_user_meta_data->>'name'), ''),
    new.email
  );

  INSERT INTO public.user_profiles (user_id, display_name, locale, phone)
  VALUES (
    new.id,
    v_display_name,
    COALESCE((new.raw_user_meta_data->>'locale')::locale, 'en'),
    new.raw_user_meta_data->>'phone'
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  IF new.email IS NOT NULL THEN
    BEGIN
      SELECT id INTO v_lead_id
      FROM public.leads
      WHERE email_normalized = lower(btrim(new.email))
        AND converted_user_id IS NULL
      ORDER BY created_at DESC
      LIMIT 1;

      IF v_lead_id IS NOT NULL THEN
        UPDATE public.leads
        SET converted_user_id = new.id,
            linked_at = now(),
            status = CASE WHEN status IN ('new', 'contacted', 'qualified') THEN 'converted' ELSE status END
        WHERE id = v_lead_id;
      ELSE
        INSERT INTO public.leads (source, email, name, status, converted_user_id, linked_at)
        VALUES ('account', new.email, v_display_name, 'converted', new.id, now());
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'handle_new_user: lead linking/creation failed for %: %', new.email, SQLERRM;
    END;
  END IF;

  RETURN new;
END;
$function$;
