-- Plus d'ajout libre de cartes cadeaux ni de réservations d'expérience.
-- Cartes : créées par un admin (« Admins can manage all gift cards »).
-- Réservations : créées par nos fonctions serveur (clé de service) ou par un admin (standalone_bookings_admin_all).
-- Retour en arrière : recréer les deux règles en INSERT WITH CHECK (true)
--   (gift_cards : rôles anon, authenticated ; standalone_bookings : public).
DROP POLICY IF EXISTS "Anyone can create gift cards" ON public.gift_cards;
DROP POLICY IF EXISTS "standalone_bookings_insert" ON public.standalone_bookings;
