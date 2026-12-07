import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isTrustedCaller, resolveClientRequest } from "../_shared/hotel-booking/request.ts";
import { HOTEL_VAT_TEXT } from "../_shared/hotel-booking/vat.ts";
import {
  ensureStayCredit,
  findStayBooking,
  findStayCredit,
  isSejourBooking,
  markCreditNotified,
  type StayCredit,
} from "../_shared/sejour/credit.ts";
import { loadSejourEmailData, sejourConfirmationBlocks } from "../_shared/sejour/email.ts";
import { brandButton, brandCard, brandContact, brandEmail, brandField, brandGreeting, brandNotice } from "../_shared/email-brand.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const ALLOWED_ORIGINS = [
  'https://staymakom.com',
  'https://www.staymakom.com',
  'https://stay-makom-experiences.lovable.app',
  'http://localhost:5173',
  'http://localhost:8080',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('Origin') || '';
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

const escapeHTML = (str: string): string => {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
};

const formatCurrency = (amount: number, currency: string): string => {
  const symbols: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[currency] || currency}${amount.toLocaleString()}`;
};

// Langues de l'email : en / fr / he, plus es / ru / de (réservation faite depuis une page traduite).
type MailLang = 'en' | 'fr' | 'he' | 'es' | 'ru' | 'de';
const MAIL_LANGS: MailLang[] = ['en', 'fr', 'he', 'es', 'ru', 'de'];
// Dates : le français garde le format anglais d'origine (inchangé), les autres suivent leur langue.
const DATE_LOCALE: Record<MailLang, string> = { en: 'en-US', fr: 'en-US', he: 'he-IL', es: 'es-ES', ru: 'ru-RU', de: 'de-DE' };

const formatDate = (dateStr: string, lang: MailLang): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString(DATE_LOCALE[lang], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
};

const handler = async (req: Request): Promise<Response> => {
  console.log("send-booking-confirmation function called");
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requested = await req.json();
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const serviceClient = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);
    // Équipe et fonctions serveur : contenu transmis. Site : réservation relue en base, sinon refus.
    const body = (await isTrustedCaller(req, serviceClient, serviceKey))
      ? requested
      : await resolveClientRequest(req, serviceClient, requested, MAIL_LANGS);
    if (!body) {
      return new Response(
        JSON.stringify({ error: "Envoi non autorisé" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    const {
      type, // ✅ #9: 'cancellation' or undefined (confirmation)
      to,
      guestName,
      experienceTitle,
      hotelName,
      roomName,
      boardType,
      checkIn,
      checkOut,
      nights,
      partySize,
      totalPrice,
      currency = "USD",
      bookingRef,
      hgBookingId,
      remarks,
      specialRequests,
      lang,
      cancellationPolicy,
      displayTaxesTotal, // ✅ #2d: Display taxes amount
      cancellationPenalty, // ✅ #9: Penalty for cancellation emails
      confirmationToken, // ✅ Confirmation page token
    } = body;

    const isCancellation = type === 'cancellation';

    console.log(`Processing ${isCancellation ? 'cancellation' : 'booking confirmation'} for:`, to, "ref:", bookingRef);

    if (!to) {
      throw new Error("Recipient email (to) is required");
    }

    const mailLang: MailLang = MAIL_LANGS.includes(lang) ? lang : 'en';
    const pick = (texts: Record<MailLang, string>): string => texts[mailLang];
    const isHebrew = mailLang === 'he';
    const isFrench = mailLang === 'fr';
    const isAuto = mailLang === 'es' || mailLang === 'ru' || mailLang === 'de';
    const langParam = isAuto ? `?lang=${mailLang}` : '';
    const customerName = escapeHTML(guestName || 'Guest');
    const safeTitle = escapeHTML(experienceTitle || 'Experience');
    const safeHotel = escapeHTML(hotelName || 'Hotel');
    const safeRoom = escapeHTML(roomName || '');
    const safeRef = escapeHTML(bookingRef || hgBookingId || '');

    // VAT text — always shown, language-specific
    const vatTextForEmail = HOTEL_VAT_TEXT[mailLang];

    // Build other remarks — filter out VAT text (shown separately above)
    const isVatRemark = (r: string) => /taxes are not included|prices do not include vat|17% vat|18% vat|b2 visa|local regulations.*tax|pay.*tax.*check.?in/i.test(r);
    const genericFilter = /general message that should be shown/i;
    const rawRemarks: string[] = Array.isArray(remarks) ? remarks.filter((r: string) => r && !genericFilter.test(r)) : [];
    const otherRemarks = [...new Set(rawRemarks.filter((r: string) => !isVatRemark(r)))];

    const vatHtml = !isCancellation
      ? brandCard(`<p style="margin:0;font-size:13px;color:#555;line-height:1.6;">${escapeHTML(vatTextForEmail)}</p>`,
          pick({ en: "Good to know", fr: "À savoir", he: "חשוב לדעת", es: "Bueno saber", ru: "Полезно знать", de: "Gut zu wissen" }))
      : '';
    const otherRemarksHtml = otherRemarks.length > 0
      ? `<div style="margin-bottom:24px;">
           ${otherRemarks.map((r: string) => `<p style="color:#888;font-size:13px;line-height:1.6;margin:3px 0;">· ${escapeHTML(r)}</p>`).join('')}
         </div>`
      : '';

    // Politique d'annulation : inclut la date butoir explicite si disponible.
    // Habillage de référence : carte neutre si remboursable, encadré rouge marque si non remboursable (jamais de vert).
    let cancellationHtml = '';
    if (!isCancellation && cancellationPolicy?.summaryText) {
      const label = pick({ en: "Cancellation Policy", fr: "Politique d'annulation", he: "מדיניות ביטול", es: "Política de cancelación", ru: "Условия отмены", de: "Stornierungsbedingungen" });

      // Date butoir explicite, formatée dans la langue du client.
      let deadlineLine = '';
      if (!cancellationPolicy.isNonRefundable && cancellationPolicy.deadline) {
        const deadlineDate = new Date(cancellationPolicy.deadline);
        if (!isNaN(deadlineDate.getTime())) {
          const locale = isHebrew ? 'he-IL' : pick({ en: "en-US", fr: "fr-FR", he: "en-US", es: "es-ES", ru: "ru-RU", de: "de-DE" });
          const hasTime = deadlineDate.getHours() !== 0 || deadlineDate.getMinutes() !== 0;
          const formatted = hasTime
            ? deadlineDate.toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
            : deadlineDate.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          const cancelUntilLabel = pick({ en: "Free cancellation until", fr: "Annulation gratuite jusqu'au", he: "ניתן לבטל בחינם עד", es: "Cancelación gratuita hasta el", ru: "Бесплатная отмена до", de: "Kostenlose Stornierung bis" });
          deadlineLine = `
            <p style="color:#1a1a1a;font-size:15px;font-weight:700;margin:12px 0 0;border-top:1px solid #eee;padding-top:12px;">
              📅 ${cancelUntilLabel} <span style="text-transform:capitalize;">${escapeHTML(formatted)}</span>
            </p>`;
        }
      }

      cancellationHtml = cancellationPolicy.isNonRefundable
        ? brandNotice(`⚠️ ${label}`, escapeHTML(cancellationPolicy.summaryText))
        : brandCard(`<p style="margin:0;font-size:14px;color:#1a1a1a;line-height:1.6;">${escapeHTML(cancellationPolicy.summaryText)}</p>${deadlineLine}`, label);
    }

    // Taxes à régler à l'hôtel
    let displayTaxesHtml = '';
    if (!isCancellation && displayTaxesTotal && Number(displayTaxesTotal) > 0) {
      const taxLabel = pick({ en: "Taxes & fees payable at the hotel", fr: "Taxes et frais à régler à l'hôtel", he: "מסים ועמלות לתשלום במלון", es: "Impuestos y tasas a pagar en el hotel", ru: "Налоги и сборы оплачиваются в отеле", de: "Steuern und Gebühren zahlbar im Hotel" });
      displayTaxesHtml = brandNotice(
        `⚠ ${taxLabel}: ${formatCurrency(Number(displayTaxesTotal), currency)}`,
        pick({ en: "This amount is not included in the online total", fr: "Ce montant n'est pas inclus dans le total en ligne", he: "סכום זה אינו כלול במחיר המקוון", es: "Este importe no está incluido en el total online", ru: "Эта сумма не входит в стоимость, оплаченную онлайн", de: "Dieser Betrag ist nicht im Online-Gesamtpreis enthalten" }),
      );
    }

    // Frais d'annulation
    let penaltyHtml = '';
    if (isCancellation && cancellationPenalty && Number(cancellationPenalty) > 0) {
      const penaltyLabel = pick({ en: "Cancellation fee", fr: "Frais d'annulation", he: "עמלת ביטול", es: "Gastos de cancelación", ru: "Плата за отмену", de: "Stornogebühr" });
      penaltyHtml = brandNotice(`⚠ ${penaltyLabel}: ${formatCurrency(Number(cancellationPenalty), currency)}`);
    }

    // Séjour hôtel : inclus du séjour, crédit expérience (émis seulement si Revolut confirme le paiement),
    // expériences « Autour de l'hôtel ». Rien ne change pour les packages ni pour les annulations.
    // Ne bloque jamais l'envoi de la confirmation : en cas de souci, l'email part sans ces blocs.
    let sejourHtml = '';
    let creditToMark: StayCredit | null = null;
    if (!isCancellation) {
      try {
        const stayBooking = await findStayBooking(serviceClient, { confirmationToken, hgBookingId });
        if (stayBooking && isSejourBooking(stayBooking)) {
          const sejourData = await loadSejourEmailData(serviceClient, stayBooking, mailLang);
          const sentToClient = !!stayBooking.customer_email
            && String(to).trim().toLowerCase() === stayBooking.customer_email.trim().toLowerCase();
          let credit: StayCredit | null = null;
          if (sentToClient) {
            credit = body.preview
              ? await findStayCredit(serviceClient, stayBooking.id)
              : (await ensureStayCredit(serviceClient, stayBooking)).credit;
          }
          sejourHtml = sejourConfirmationBlocks(sejourData, credit, mailLang, { hideCredit: !sentToClient });
          if (credit?.is_active && !body.preview) creditToMark = credit;
        }
      } catch (sejourErr) {
        console.error('Séjour : blocs non ajoutés à la confirmation (non bloquant):', sejourErr);
      }
    }

    const banner = isCancellation
      ? `✕ ${pick({ en: "Booking Cancelled", fr: "Réservation annulée", he: "הזמנה בוטלה", es: "Reserva cancelada", ru: "Бронирование отменено", de: "Buchung storniert" })}`
      : `✓ ${pick({ en: "Booking Confirmed", fr: "Réservation confirmée", he: "הזמנה אושרה", es: "Reserva confirmada", ru: "Бронирование подтверждено", de: "Buchung bestätigt" })}`;

    const greeting = isCancellation
      ? (pick({ en: "Your booking has been cancelled.", fr: "Votre réservation a été annulée.", he: "ההזמנה שלך בוטלה.", es: "Tu reserva ha sido cancelada.", ru: "Ваше бронирование отменено.", de: "Deine Buchung wurde storniert." }))
      : (pick({ en: "Your booking has been confirmed!", fr: "Votre réservation a été confirmée !", he: "ההזמנה שלך אושרה בהצלחה!", es: "¡Tu reserva está confirmada!", ru: "Ваше бронирование подтверждено!", de: "Deine Buchung ist bestätigt!" }));

    const nightsLabel = pick({ en: nights === 1 ? 'night' : 'nights', fr: 'nuits', he: 'לילות', es: nights === 1 ? 'noche' : 'noches', ru: nights % 10 === 1 && nights % 100 !== 11 ? 'ночь' : [2, 3, 4].includes(nights % 10) && ![12, 13, 14].includes(nights % 100) ? 'ночи' : 'ночей', de: nights === 1 ? 'Nacht' : 'Nächte' });
    const guestsLabel = pick({ en: partySize === 1 ? 'guest' : 'guests', fr: 'voyageurs', he: 'אורחים', es: partySize === 1 ? 'viajero' : 'viajeros', ru: partySize % 10 === 1 && partySize % 100 !== 11 ? 'гость' : [2, 3, 4].includes(partySize % 10) && ![12, 13, 14].includes(partySize % 100) ? 'гостя' : 'гостей', de: partySize === 1 ? 'Gast' : 'Gäste' });

    const detailFields = [
      escapeHTML(hgBookingId || '') ? brandField(pick({ en: "Confirmation #", fr: "N° de confirmation", he: "מספר אישור", es: "N.º de confirmación", ru: "Номер подтверждения", de: "Bestätigungsnummer" }), escapeHTML(hgBookingId || '')) : '',
      brandField(pick({ en: "Experience", fr: "Expérience", he: "חוויה", es: "Experiencia", ru: "Впечатление", de: "Erlebnis" }), safeTitle),
      brandField(pick({ en: "Hotel", fr: "Hôtel", he: "מלון", es: "Hotel", ru: "Отель", de: "Hotel" }), safeHotel),
      brandField(pick({ en: "Check-in", fr: "Arrivée", he: "צ'ק-אין", es: "Llegada", ru: "Заезд", de: "Anreise" }), formatDate(checkIn, mailLang)),
      brandField(pick({ en: "Check-out", fr: "Départ", he: "צ'ק-אאוט", es: "Salida", ru: "Выезд", de: "Abreise" }), `${formatDate(checkOut, mailLang)} (${nights} ${nightsLabel})`),
      brandField(pick({ en: "Guests", fr: "Voyageurs", he: "אורחים", es: "Viajeros", ru: "Гости", de: "Gäste" }), `${partySize} ${guestsLabel}`, { last: !safeRoom }),
      safeRoom ? brandField(pick({ en: "Room", fr: "Chambre", he: "חדר", es: "Habitación", ru: "Номер", de: "Zimmer" }), safeRoom, { last: true }) : '',
    ].join('');
    const totalRow = !isCancellation
      ? `<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:1px solid #1a1a1a;"><tr>
           <td style="padding-top:14px;"><p style="color:#1a1a1a;font-size:16px;margin:0;font-weight:700;">${pick({ en: "Total", fr: "Total", he: "סה\"כ", es: "Total", ru: "Итого", de: "Gesamt" })}</p></td>
           <td style="padding-top:14px;text-align:${isHebrew ? 'left' : 'right'};"><p style="color:#ad1414;font-size:22px;margin:0;font-weight:800;">${formatCurrency(totalPrice || 0, currency)}</p></td>
         </tr></table>`
      : '';

    const specialRequestsHtml = specialRequests && !isCancellation
      ? brandCard(`<p style="margin:0;font-size:13px;color:#555;line-height:1.6;">${escapeHTML(specialRequests)}</p>`,
          pick({ en: "Special requests", fr: "Demandes spéciales", he: "בקשות מיוחדות", es: "Peticiones especiales", ru: "Особые пожелания", de: "Besondere Wünsche" }))
      : '';

    const emailHtml = brandEmail({
      lang: mailLang,
      rtl: isHebrew,
      pageTitle: `${banner} · Staymakom`,
      eyebrow: pick({ en: "Your stay", fr: "Votre séjour", he: "השהייה שלך", es: "Tu estancia", ru: "Ваше проживание", de: "Dein Aufenthalt" }),
      banner,
      body: `
              ${brandGreeting(pick({ en: `Hello <strong>${customerName}</strong>,`, fr: `Bonjour <strong>${customerName}</strong>,`, he: `שלום <strong>${customerName}</strong>,`, es: `Hola, <strong>${customerName}</strong>:`, ru: `Здравствуйте, <strong>${customerName}</strong>!`, de: `Hallo <strong>${customerName}</strong>,` }), greeting)}
              ${penaltyHtml}
              ${brandCard(detailFields + totalRow, pick({ en: "Booking Details", fr: "Détails de la réservation", he: "פרטי ההזמנה", es: "Detalles de la reserva", ru: "Детали бронирования", de: "Buchungsdetails" }))}
              ${sejourHtml}
              ${displayTaxesHtml}
              ${cancellationHtml}
              ${vatHtml}
              ${otherRemarksHtml}
              ${specialRequestsHtml}
              ${brandButton(`https://staymakom.com/booking/confirmation/${confirmationToken || ''}${langParam}`, pick({ en: "View my confirmation", fr: "Voir ma confirmation", he: "צפה באישור שלי", es: "Ver mi confirmación", ru: "Открыть подтверждение", de: "Meine Bestätigung ansehen" }))}
              ${brandButton(`https://staymakom.com/account?tab=bookings${isAuto ? `&lang=${mailLang}` : ''}`, pick({ en: "View my bookings", fr: "Voir mes réservations", he: "צפה בהזמנות שלי", es: "Ver mis reservas", ru: "Мои бронирования", de: "Meine Buchungen ansehen" }), { outline: true })}
              ${brandContact(pick({ en: "Questions? Reply to this email or contact us at", fr: "Une question ? Répondez à cet email ou écrivez-nous à", he: "יש שאלה? אפשר להשיב למייל הזה או לכתוב לנו אל", es: "¿Tienes preguntas? Responde a este correo o escríbenos a", ru: "Есть вопросы? Ответьте на это письмо или напишите нам:", de: "Fragen? Antworte auf diese E-Mail oder schreib uns an" }))}`,
    });

    const subject = isCancellation
      ? pick({ en: `✕ Booking cancelled - ${experienceTitle || 'Experience'}`, fr: `✕ Réservation annulée - ${experienceTitle || 'Experience'}`, he: `✕ הזמנתך בוטלה - ${experienceTitle || 'Experience'}`, es: `✕ Reserva cancelada: ${experienceTitle || 'Experiencia'}`, ru: `✕ Бронирование отменено: ${experienceTitle || 'Впечатление'}`, de: `✕ Buchung storniert: ${experienceTitle || 'Erlebnis'}` })
      : pick({ en: `✓ Booking confirmed - ${experienceTitle || 'Experience'}`, fr: `✓ Réservation confirmée - ${experienceTitle || 'Experience'}`, he: `✓ הזמנתך אושרה - ${experienceTitle || 'Experience'}`, es: `✓ Reserva confirmada: ${experienceTitle || 'Experiencia'}`, ru: `✓ Бронирование подтверждено: ${experienceTitle || 'Впечатление'}`, de: `✓ Buchung bestätigt: ${experienceTitle || 'Erlebnis'}` });

    if (body.preview) {
      return new Response(
        JSON.stringify({ html: emailHtml, subject }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Staymakom Reservations <reservations@staymakom.com>",
        to: [to],
        reply_to: "shana@staymakom.com",
        subject,
        html: emailHtml,
      }),
    });

    if (!emailResponse.ok) {
      const error = await emailResponse.text();
      console.error("Error sending email:", error);
      throw new Error(`Failed to send email: ${error}`);
    }

    console.log(`${isCancellation ? 'Cancellation' : 'Booking confirmation'} sent successfully to:`, to);

    // Le code du crédit est parti avec la confirmation : pas d'email « crédit » séparé ensuite.
    if (creditToMark && !creditToMark.credit_notified_at) {
      try {
        await markCreditNotified(serviceClient, creditToMark.id);
      } catch (markErr) {
        console.error('Séjour : crédit non marqué comme envoyé (non bloquant):', markErr);
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: `${isCancellation ? 'Cancellation' : 'Booking confirmation'} sent successfully` }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-booking-confirmation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
