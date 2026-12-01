import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getAdminEmail } from '../_shared/internal-auth.ts';
import { customerEmailLang } from '../_shared/email-lang.ts';
import { buildHotelConfirmationEmail } from '../_shared/hotel-booking/content.ts';

// Envoi (ou renvoi) par un admin de l'email de confirmation d'une réservation d'hôtel.
// - Réservation synchronisée : même email que l'envoi automatique (send-booking-confirmation).
// - Réservation saisie à la main : email dédié (_shared/hotel-booking/content.ts).

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

async function sendManualHotelConfirmation(booking: any): Promise<void> {
  const hotel = booking.hotels2;
  const lang = customerEmailLang(booking.client_locale, booking.preferred_lang);
  const own = (base: string): string => (lang === 'fr' || lang === 'he' ? hotel?.[`${base}_${lang}`] : null) || hotel?.[base] || '';
  const { subject, html } = buildHotelConfirmationEmail({
    lang,
    bookingId: booking.id,
    guestName: booking.customer_name || '',
    hotelName: own('name') || booking.hotel_name || '',
    hotelCity: own('city'),
    hotelAddress: own('address'),
    checkinTime: hotel?.check_in_time,
    checkoutTime: hotel?.check_out_time,
    checkin: booking.checkin,
    checkout: booking.checkout,
    nights: booking.nights,
    partySize: booking.party_size,
    roomName: booking.room_name,
    boardType: booking.board_type,
    totalPrice: Number(booking.sell_price) || 0,
    currency: booking.currency || 'ILS',
  });
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Staymakom Reservations <reservations@staymakom.com>',
      reply_to: 'shana@staymakom.com',
      to: [booking.customer_email],
      subject,
      html,
    }),
  });
  if (!response.ok) {
    console.error('Resend error:', await response.text());
    throw new Error("L'email n'est pas parti, vérifie l'adresse du client");
  }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { booking_id } = await req.json();
    if (!booking_id) throw new Error("booking_id requis");

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    if (!(await getAdminEmail(req, adminClient))) {
      return new Response(JSON.stringify({ error: "Action réservée aux administrateurs" }), {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Fetch booking with related data
    const { data: booking, error: bookingError } = await adminClient
      .from('bookings_hg')
      .select('*, experiences2(title, title_he), hotels2(name, name_he, name_fr, city, city_he, city_fr, address, address_he, address_fr, check_in_time, check_out_time)')
      .eq('id', booking_id)
      .single();

    if (bookingError || !booking) throw new Error("Réservation introuvable");
    if (!booking.customer_email) throw new Error("Aucun email client pour cette réservation");
    if (booking.is_cancelled) throw new Error("Cette réservation est annulée");

    if (booking.source === 'manual_admin') {
      await sendManualHotelConfirmation(booking);
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const hgRaw = booking.hg_raw_data as any;
    const guestName = hgRaw?.rooms?.[0]?.guests?.[0]?.name
      ? `${hgRaw.rooms[0].guests[0].name.first} ${hgRaw.rooms[0].guests[0].name.last}`
      : booking.customer_name || "Guest";
    const staymakomRef = hgRaw?.reference?.agency || `SM-${(booking.experience_id || "").substring(0, 8).toUpperCase()}`;

    // Extract remarks from raw HyperGuest data
    const isVatRemark = (r: string) => /taxes are not included|prices do not include vat|17% vat|18% vat|b2 visa|local regulations.*tax|pay.*tax.*check.?in/i.test(r);
    const rawRemarks: string[] = [];
    if (hgRaw?.remarks) rawRemarks.push(...(hgRaw.remarks as string[]).filter((r: string) => !/general message/i.test(r)));
    if (hgRaw?.rooms?.[0]?.ratePlans?.[0]?.remarks) {
      rawRemarks.push(...(hgRaw.rooms[0].ratePlans[0].remarks as string[]).filter((r: string) => !/general message/i.test(r)));
    }
    const remarks = [...new Set(rawRemarks.filter((r: string) => !isVatRemark(r)))];

    // Call send-booking-confirmation with service role (same as process-booking does)
    const { error: emailError } = await adminClient.functions.invoke('send-booking-confirmation', {
      body: {
        to: booking.customer_email,
        guestName,
        experienceTitle: booking.experiences2?.title || "",
        hotelName: booking.hotels2?.name || booking.hotel_name || "",
        roomName: booking.room_name || "",
        boardType: booking.board_type || "RO",
        checkIn: booking.checkin,
        checkOut: booking.checkout,
        nights: booking.nights,
        partySize: booking.party_size,
        // Avec un acompte (hôtel saisi à la main), l'email annonce le prix total, pas l'acompte.
        totalPrice: booking.payment_status === 'deposit_paid' ? booking.sell_price : (booking.paid_amount ?? booking.sell_price),
        currency: booking.currency || "USD",
        bookingRef: staymakomRef,
        hgBookingId: booking.hg_booking_id,
        remarks,
        confirmationToken: booking.confirmation_token || "",
        lang: "en",
      },
    });

    if (emailError) throw emailError;

    console.log("Email renvoyé avec succès à:", booking.customer_email);

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Erreur admin-resend-email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
