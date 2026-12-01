// Email de confirmation d'une réservation d'hôtel saisie à la main dans le back-office.
// Habillage de l'email de référence (send-standalone-booking-confirmation), contenu adapté au séjour.
// Textes seulement (aucun accès à la base) : testable hors ligne.
//
// Différences voulues avec l'email des réservations synchronisées automatiquement :
// - pas de total quand le client ne paie rien (séjour offert) ;
// - pas de lien vers une page de confirmation, qui n'existe pas pour ces réservations.
// La phrase légale sur la TVA (vat.ts) est toujours présente, même quand le séjour est offert.

import type { EmailLang } from "../email-lang.ts";
import { HOTEL_VAT_TEXT } from "./vat.ts";

const BRAND_RED = "#ad1414";
const HERO_IMAGE_URL =
  "https://uqeipzfdhyjkjzvqbkeu.supabase.co/storage/v1/object/public/NL/email/confirmation-hero-desert-road.jpg";
const CONTACT_EMAIL = "shana@staymakom.com";

const DATE_LOCALE: Record<EmailLang, string> = {
  en: "en-US", fr: "fr-FR", he: "he-IL", es: "es-ES", ru: "ru-RU", de: "de-DE",
};

interface HotelTexts {
  subject: (hotel: string) => string;
  pageTitle: string;
  eyebrow: string;
  banner: string;
  bannerSub: string;
  dear: string;
  intro: string;
  hotel: string;
  bookingRef: string;
  checkin: string;
  checkout: string;
  from: (time: string) => string;
  until: (time: string) => string;
  nightsLabel: string;
  guestsLabel: string;
  guests: (count: number) => string;
  room: string;
  board: string;
  boards: Record<string, string>;
  total: string;
  address: string;
  goodToKnow: string;
  cta: string;
  contact: string;
}

const TEXTS: Record<EmailLang, HotelTexts> = {
  en: {
    subject: (hotel) => `✓ Your stay is confirmed: ${hotel}`,
    pageTitle: "Booking Confirmation · Staymakom",
    eyebrow: "Your stay",
    banner: "✓ Booking Confirmed",
    bannerSub: "Your stay is all set!",
    dear: "Dear",
    intro: "Your stay is confirmed. Here are your booking details:",
    hotel: "Hotel",
    bookingRef: "Booking Ref:",
    checkin: "Check-in",
    checkout: "Check-out",
    from: (time) => `from ${time}`,
    until: (time) => `until ${time}`,
    nightsLabel: "Nights",
    guestsLabel: "Guests",
    guests: (count) => `${count} guest${count === 1 ? "" : "s"}`,
    room: "Room",
    board: "Meals",
    boards: { RO: "Room only", BB: "Breakfast included", HB: "Half board", FB: "Full board", AI: "All inclusive" },
    total: "Total",
    address: "Address",
    goodToKnow: "Good to Know",
    cta: "View on map",
    contact: "Questions? Reply to this email or contact us at",
  },
  fr: {
    subject: (hotel) => `✓ Votre séjour est confirmé : ${hotel}`,
    pageTitle: "Confirmation de réservation · Staymakom",
    eyebrow: "Votre séjour",
    banner: "✓ Réservation confirmée",
    bannerSub: "Tout est prêt pour votre séjour !",
    dear: "Bonjour",
    intro: "Votre séjour est confirmé. Voici le détail de votre réservation :",
    hotel: "Hôtel",
    bookingRef: "Référence :",
    checkin: "Arrivée",
    checkout: "Départ",
    from: (time) => `à partir de ${time}`,
    until: (time) => `jusqu'à ${time}`,
    nightsLabel: "Nuits",
    guestsLabel: "Voyageurs",
    guests: (count) => `${count} voyageur${count > 1 ? "s" : ""}`,
    room: "Chambre",
    board: "Repas",
    boards: { RO: "Chambre seule", BB: "Petit-déjeuner inclus", HB: "Demi-pension", FB: "Pension complète", AI: "Tout compris" },
    total: "Total",
    address: "Adresse",
    goodToKnow: "À savoir",
    cta: "Voir sur la carte",
    contact: "Une question ? Répondez à cet email ou écrivez-nous à",
  },
  he: {
    subject: (hotel) => `✓ השהייה שלך אושרה: ${hotel}`,
    pageTitle: "אישור הזמנה · Staymakom",
    eyebrow: "השהייה שלך",
    banner: "✓ ההזמנה אושרה",
    bannerSub: "הכול מוכן לשהייה שלך!",
    dear: "שלום",
    intro: "השהייה שלך אושרה. הנה פרטי ההזמנה:",
    hotel: "מלון",
    bookingRef: "מספר הזמנה:",
    checkin: "צ'ק-אין",
    checkout: "צ'ק-אאוט",
    from: (time) => `החל מ-${time}`,
    until: (time) => `עד ${time}`,
    nightsLabel: "לילות",
    guestsLabel: "אורחים",
    guests: (count) => `${count}`,
    room: "חדר",
    board: "ארוחות",
    boards: { RO: "לינה בלבד", BB: "כולל ארוחת בוקר", HB: "חצי פנסיון", FB: "פנסיון מלא", AI: "הכול כלול" },
    total: 'סה"כ',
    address: "כתובת",
    goodToKnow: "חשוב לדעת",
    cta: "לצפייה במפה",
    contact: "יש שאלה? אפשר להשיב למייל הזה או לכתוב לנו אל",
  },
  es: {
    subject: (hotel) => `✓ Tu estancia está confirmada: ${hotel}`,
    pageTitle: "Confirmación de reserva · Staymakom",
    eyebrow: "Tu estancia",
    banner: "✓ Reserva confirmada",
    bannerSub: "¡Todo listo para tu estancia!",
    dear: "Hola",
    intro: "Tu estancia está confirmada. Estos son los detalles de tu reserva:",
    hotel: "Hotel",
    bookingRef: "Referencia:",
    checkin: "Llegada",
    checkout: "Salida",
    from: (time) => `a partir de las ${time}`,
    until: (time) => `hasta las ${time}`,
    nightsLabel: "Noches",
    guestsLabel: "Viajeros",
    guests: (count) => `${count} viajero${count === 1 ? "" : "s"}`,
    room: "Habitación",
    board: "Comidas",
    boards: { RO: "Solo alojamiento", BB: "Desayuno incluido", HB: "Media pensión", FB: "Pensión completa", AI: "Todo incluido" },
    total: "Total",
    address: "Dirección",
    goodToKnow: "Bueno saber",
    cta: "Ver en el mapa",
    contact: "¿Tienes una pregunta? Responde a este correo o escríbenos a",
  },
  ru: {
    subject: (hotel) => `✓ Ваше проживание подтверждено: ${hotel}`,
    pageTitle: "Подтверждение бронирования · Staymakom",
    eyebrow: "Ваше проживание",
    banner: "✓ Бронирование подтверждено",
    bannerSub: "Всё готово к вашему приезду!",
    dear: "Здравствуйте,",
    intro: "Ваше проживание подтверждено. Детали бронирования:",
    hotel: "Отель",
    bookingRef: "Номер бронирования:",
    checkin: "Заезд",
    checkout: "Выезд",
    from: (time) => `с ${time}`,
    until: (time) => `до ${time}`,
    nightsLabel: "Ночей",
    guestsLabel: "Гости",
    guests: (count) => `${count} чел.`,
    room: "Номер",
    board: "Питание",
    boards: { RO: "Без питания", BB: "Завтрак включён", HB: "Полупансион", FB: "Полный пансион", AI: "Всё включено" },
    total: "Итого",
    address: "Адрес",
    goodToKnow: "Полезно знать",
    cta: "Показать на карте",
    contact: "Есть вопрос? Ответьте на это письмо или напишите нам:",
  },
  de: {
    subject: (hotel) => `✓ Dein Aufenthalt ist bestätigt: ${hotel}`,
    pageTitle: "Buchungsbestätigung · Staymakom",
    eyebrow: "Dein Aufenthalt",
    banner: "✓ Buchung bestätigt",
    bannerSub: "Alles ist bereit für deinen Aufenthalt!",
    dear: "Hallo",
    intro: "Dein Aufenthalt ist bestätigt. Hier sind deine Buchungsdetails:",
    hotel: "Hotel",
    bookingRef: "Buchungsnummer:",
    checkin: "Anreise",
    checkout: "Abreise",
    from: (time) => `ab ${time}`,
    until: (time) => `bis ${time}`,
    nightsLabel: "Nächte",
    guestsLabel: "Gäste",
    guests: (count) => `${count} ${count === 1 ? "Gast" : "Gäste"}`,
    room: "Zimmer",
    board: "Verpflegung",
    boards: { RO: "Nur Übernachtung", BB: "Frühstück inklusive", HB: "Halbpension", FB: "Vollpension", AI: "All-inclusive" },
    total: "Gesamt",
    address: "Adresse",
    goodToKnow: "Gut zu wissen",
    cta: "Auf der Karte ansehen",
    contact: "Fragen? Antworte auf diese E-Mail oder schreib uns an",
  },
};

export interface HotelConfirmation {
  lang: EmailLang;
  bookingId: string;
  guestName: string;
  hotelName: string;
  hotelCity?: string | null;
  hotelAddress?: string | null;
  checkinTime?: string | null;
  checkoutTime?: string | null;
  checkin: string;
  checkout: string;
  nights: number;
  partySize: number;
  roomName?: string | null;
  boardType?: string | null;
  totalPrice: number;
  currency: string;
}

const escapeHTML = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const formatCurrency = (amount: number, currency: string): string => {
  const symbols: Record<string, string> = { ILS: "₪", USD: "$", EUR: "€" };
  return `${symbols[currency] || currency}${amount.toLocaleString("en-US")}`;
};

const formatDate = (isoDate: string, lang: EmailLang): string =>
  new Date(`${isoDate}T12:00:00Z`).toLocaleDateString(DATE_LOCALE[lang], {
    weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  });

/** Les adresses importées répètent ville, code postal et pays : on garde la rue et la ville. */
export function shortAddress(address: string | null | undefined, city: string | null | undefined): string {
  const street = (address ?? "").split(",")[0].trim();
  const town = (city ?? "").trim();
  return [street, town !== street ? town : ""].filter(Boolean).join(", ");
}

export const hotelBookingRef = (bookingId: string): string => `SM-${bookingId.slice(0, 8).toUpperCase()}`;

export function buildHotelConfirmationEmail(booking: HotelConfirmation): { subject: string; html: string } {
  const { lang } = booking;
  const t = TEXTS[lang];
  const dir = lang === "he" ? ' dir="rtl"' : "";

  const cell = (label: string, value: string, wide = false) => `
                              <td ${wide ? 'colspan="2"' : 'width="50%"'} valign="top" style="padding-bottom:12px;">
                                <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${label}</p>
                                <p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#1a1a1a;">${value}</p>
                              </td>`;
  const row = (...cells: string[]) => `
                            <tr>${cells.join("")}
                            </tr>`;
  const stayDate = (date: string, timeNote: string) =>
    `${escapeHTML(formatDate(date, lang))}${timeNote ? `<br /><span style="font-weight:400;color:#555;">${escapeHTML(timeNote)}</span>` : ""}`;

  const checkinNote = booking.checkinTime ? t.from(booking.checkinTime) : "";
  const checkoutNote = booking.checkoutTime ? t.until(booking.checkoutTime) : "";
  const board = booking.boardType ? t.boards[booking.boardType] ?? booking.boardType : "";

  const address = shortAddress(booking.hotelAddress, booking.hotelCity);

  const rows = [
    row(cell(t.checkin, stayDate(booking.checkin, checkinNote)), cell(t.checkout, stayDate(booking.checkout, checkoutNote))),
    row(cell(t.nightsLabel, String(booking.nights)), cell(t.guestsLabel, t.guests(booking.partySize))),
    booking.roomName ? row(cell(t.room, escapeHTML(booking.roomName), true)) : "",
    board ? row(cell(t.board, escapeHTML(board), true)) : "",
    address ? row(cell(t.address, `📍 ${escapeHTML(address)}`, true)) : "",
    booking.totalPrice > 0 ? row(cell(t.total, `<span style="color:${BRAND_RED};">${formatCurrency(booking.totalPrice, booking.currency)}</span>`, true)) : "",
  ].join("");

  const mapQuery = [booking.hotelName, booking.hotelCity].filter(Boolean).join(", ");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  const html = `
<!DOCTYPE html>
<html lang="${lang}"${dir}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${t.pageTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
  </style>
</head>
<body style="margin:0;padding:0;background:#FAF9F6;font-family:'Inter',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td background="${HERO_IMAGE_URL}" bgcolor="#1a1a1a" style="background-image:url('${HERO_IMAGE_URL}');background-size:cover;background-position:center;padding:44px 40px;text-align:center;">
              <p style="margin:0 0 10px;color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;letter-spacing:0.25em;text-transform:uppercase;text-shadow:0 2px 12px rgba(0,0,0,0.5);">${t.eyebrow}</p>
              <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;text-shadow:0 2px 20px rgba(0,0,0,0.5);">STAYMAKOM</h1>
            </td>
          </tr>
          <tr>
            <td style="background:#FAF9F6;padding:24px 40px;text-align:center;border-bottom:1px solid #eee;">
              <p style="margin:0;font-size:16px;font-weight:700;color:${BRAND_RED};">${t.banner}</p>
              <p style="margin:6px 0 0;font-size:14px;color:#666;">${t.bannerSub}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;"${dir}>
              <p style="margin:0 0 24px;font-size:16px;color:#1a1a1a;">${t.dear} <strong>${escapeHTML(booking.guestName)}</strong>,</p>
              <p style="margin:0 0 32px;font-size:15px;color:#555;line-height:1.6;">${t.intro}</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;border-radius:8px;border:1px solid #eee;margin-bottom:32px;">
                <tr>
                  <td style="padding:24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom:16px;border-bottom:1px solid #eee;">
                          <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${t.hotel}</p>
                          <p style="margin:4px 0 0;font-size:16px;font-weight:700;color:#1a1a1a;">${escapeHTML(booking.hotelName)}</p>
                          <p style="margin:8px 0 0;font-size:12px;color:#999;">${t.bookingRef} <span style="font-weight:600;color:#1a1a1a;">${hotelBookingRef(booking.bookingId)}</span></p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top:16px;">
                          <table width="100%" cellpadding="0" cellspacing="0">${rows}
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;border-radius:8px;border:1px solid #eee;margin-bottom:32px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${t.goodToKnow}</p>
                    <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">${escapeHTML(HOTEL_VAT_TEXT[lang])}</p>
                  </td>
                </tr>
              </table>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                <tr>
                  <td align="center">
                    <a href="${mapUrl}" style="display:inline-block;background:${BRAND_RED};color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:999px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;">${t.cta}</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:14px;color:#888;line-height:1.6;">
                ${t.contact}
                <a href="mailto:${CONTACT_EMAIL}" style="color:${BRAND_RED};text-decoration:none;">${CONTACT_EMAIL}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;padding:24px 40px;text-align:center;border-top:1px solid #eee;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#1a1a1a;">STAYMAKOM</p>
              <p style="margin:6px 0 0;font-size:12px;color:#999;">The Israel most people never find.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: t.subject(booking.hotelName), html };
}
