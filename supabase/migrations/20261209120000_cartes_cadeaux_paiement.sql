-- Cartes cadeaux payantes (09/12/2026)
-- Une carte achetée sur le site est d'abord enregistrée « en attente de paiement »
-- (pending_payment). Elle ne devient utilisable (sent) qu'une fois le paiement
-- Revolut confirmé par le serveur. validate_gift_card n'accepte que sent / active :
-- une carte non payée ne peut donc jamais être utilisée au checkout.

ALTER TABLE public.gift_cards DROP CONSTRAINT IF EXISTS gift_cards_status_check;
ALTER TABLE public.gift_cards ADD CONSTRAINT gift_cards_status_check
  CHECK (status = ANY (ARRAY[
    'active'::text, 'scheduled'::text, 'sent'::text, 'redeemed'::text,
    'expired'::text, 'cancelled'::text, 'pending_payment'::text
  ]));

-- Retrouver vite une carte à partir de la commande Revolut (confirmation et webhook).
CREATE INDEX IF NOT EXISTS gift_cards_revolut_order_id_idx
  ON public.gift_cards (revolut_order_id)
  WHERE revolut_order_id IS NOT NULL;
