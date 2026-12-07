// issue-stay-credits : rattrapage des crédits expérience des séjours hôtel (toutes les 10 minutes).
//
// Normalement le crédit part avec l'email de confirmation. Si à ce moment Revolut ne confirmait pas
// encore le paiement, cette tâche :
//   1. retrouve les réservations de séjour payées et confirmées sans crédit (créées il y a plus de
//      5 minutes, pour laisser la confirmation faire son travail) ;
//   2. émet le crédit SEULEMENT si Revolut confirme le paiement (voir _shared/sejour/credit.ts) ;
//   3. envoie au client l'email « votre crédit expérience » pour tout crédit pas encore envoyé.
//
// Appelée par la tâche planifiée (secret interne) ou par un admin connecté. Aucun changement au
// paiement, au webhook Revolut, à HyperGuest ni à la confirmation des réservations.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAdminEmail, isInternalCron } from "../_shared/internal-auth.ts";
import { customerEmailLang } from "../_shared/email-lang.ts";
import {
  ensureStayCredit,
  findStayCredit,
  isSejourBooking,
  markCreditNotified,
  STAY_BOOKING_FIELDS,
  type StayBooking,
} from "../_shared/sejour/credit.ts";
import { hotelNameFor, loadSejourEmailData, stayCreditEmail } from "../_shared/sejour/email.ts";

const GRACE_MINUTES = 5;
const LOOKBACK_DAYS = 60;

Deno.serve(async (req) => {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (!(await isInternalCron(req, admin)) && !(await getAdminEmail(req, admin))) {
    return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const now = Date.now();
  const createdBefore = new Date(now - GRACE_MINUTES * 60_000).toISOString();
  const createdAfter = new Date(now - LOOKBACK_DAYS * 86_400_000).toISOString();
  const today = new Date(now).toISOString().slice(0, 10);

  const { data: rows, error } = await admin
    .from("bookings_hg")
    .select(STAY_BOOKING_FIELDS)
    .eq("status", "confirmed")
    .eq("is_cancelled", false)
    .eq("payment_status", "paid")
    .not("revolut_order_id", "is", null)
    .lt("created_at", createdBefore)
    .gt("created_at", createdAfter)
    .gte("checkout", new Date(now - 30 * 86_400_000).toISOString().slice(0, 10));

  if (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const report = { checked: 0, issued: 0, emailed: 0, waiting: [] as { booking: string; reason: string }[] };
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

  for (const booking of (rows ?? []) as StayBooking[]) {
    if (!isSejourBooking(booking)) continue;
    report.checked += 1;

    const hadCredit = !!(await findStayCredit(admin, booking.id));
    const { credit, reason } = await ensureStayCredit(admin, booking);
    if (!credit) {
      report.waiting.push({ booking: booking.hg_booking_id || booking.id, reason: reason || "inconnu" });
      continue;
    }
    if (!hadCredit) report.issued += 1;
    if (credit.credit_notified_at || !credit.is_active || !booking.customer_email || !RESEND_API_KEY) continue;
    if (new Date(credit.valid_until).toISOString().slice(0, 10) < today) continue;

    const lang = customerEmailLang(booking.client_locale, booking.preferred_lang);
    const data = await loadSejourEmailData(admin, booking, lang);
    const { subject, html } = stayCreditEmail({
      lang,
      guestName: booking.customer_name || "",
      hotelName: hotelNameFor(booking, lang),
      credit,
      nearby: data.nearby,
    });

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_API_KEY}` },
      body: JSON.stringify({
        from: "Staymakom Reservations <reservations@staymakom.com>",
        to: [booking.customer_email],
        reply_to: "shana@staymakom.com",
        subject,
        html,
      }),
    });
    if (res.ok) {
      await markCreditNotified(admin, credit.id);
      report.emailed += 1;
    } else {
      console.error("issue-stay-credits: email non envoyé", booking.id, await res.text());
    }
  }

  console.log("issue-stay-credits", JSON.stringify(report));
  return new Response(JSON.stringify({ success: true, ...report }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
