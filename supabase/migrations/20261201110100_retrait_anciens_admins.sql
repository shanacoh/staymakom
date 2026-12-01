-- Retrait de l'accès administrateur de deux anciens comptes (décision de Shana, 01/12/2026).
-- Les comptes restent, en « client ». Sauvegarde dans backup_20261201.user_roles_admins.
-- Retour en arrière : remettre role = 'admin' aux user_id sauvegardés.
DO $$
DECLARE v_count int;
BEGIN
  CREATE SCHEMA IF NOT EXISTS backup_20261201;
  REVOKE ALL ON SCHEMA backup_20261201 FROM PUBLIC, anon, authenticated;
  CREATE TABLE IF NOT EXISTS backup_20261201.user_roles_admins AS
    SELECT * FROM public.user_roles WHERE role = 'admin';

  UPDATE public.user_roles r
  SET role = 'customer'
  WHERE r.role = 'admin'
    AND r.user_id IN ('aa9eb933-028e-4f66-b54e-1d8b99818295', '17b7356a-a92a-4c12-a58d-6c37610475b2');
  GET DIAGNOSTICS v_count = ROW_COUNT;

  IF v_count <> 2 OR NOT EXISTS (
    SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
    WHERE u.email = 'shana@staymakom.com' AND r.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Arrêt : % ligne(s) modifiée(s), rien n''est enregistré', v_count;
  END IF;
END $$;
