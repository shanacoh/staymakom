-- Réservations d'hôtel : accès public fermé.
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
