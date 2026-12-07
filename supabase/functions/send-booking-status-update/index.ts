import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAdminEmail, isInternalCron } from "../_shared/internal-auth.ts";
import { brandButton, brandCard, brandContact, brandEmail, brandField, brandGreeting } from "../_shared/email-brand.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const ALLOWED_ORIGINS = [
  'https://staymakom.com', 'https://www.staymakom.com',
  'https://stay-makom-experiences.lovable.app',
  'http://localhost:5173', 'http://localhost:8080',
];
function getCorsHeaders(req: Request) {
  const origin = req.headers.get('Origin') || '';
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return { 'Access-Control-Allow-Origin': allowedOrigin, 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' };
}

interface BookingStatusUpdateRequest {
  bookingId: string;
  newStatus: string;
}

const escapeHTML = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const formatCurrency = (amount: number, currency: string): string => {
  const symbols: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[currency] || currency}${amount.toLocaleString()}`;
};

const formatDate = (dateStr: string, isHebrew: boolean): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString(isHebrew ? 'he-IL' : 'en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
};

const getStatusConfig = (status: string) => {
  const configs: Record<string, { 
    title: { en: string; he: string }; 
    message: { en: string; he: string }; 
    emoji: string;
  }> = {
    confirmed: {
      title: { en: 'Booking Confirmed!', he: 'ההזמנה אושרה!' },
      message: { 
        en: 'Great news! The hotel has confirmed your booking. Your experience awaits!',
        he: 'חדשות מעולות! המלון אישר את ההזמנה שלך. החוויה מחכה לך!'
      },
      emoji: '🎉'
    },
    accepted: {
      title: { en: 'Booking Accepted!', he: 'ההזמנה אושרה!' },
      message: { 
        en: 'Great news! The hotel has accepted your booking request.',
        he: 'חדשות מעולות! המלון קיבל את בקשת ההזמנה שלך.'
      },
      emoji: '✅'
    },
    cancelled: {
      title: { en: 'Booking Cancelled', he: 'ההזמנה בוטלה' },
      message: { 
        en: 'Your booking has been cancelled. If you have any questions, please contact us.',
        he: 'ההזמנה שלך בוטלה. אם יש לך שאלות, אנא צור/י קשר.'
      },
      emoji: '❌'
    },
    failed: {
      title: { en: 'Booking Could Not Be Processed', he: 'לא ניתן לעבד את ההזמנה' },
      message: { 
        en: 'Unfortunately, we couldn\'t process your booking. Please try again or contact us for assistance.',
        he: 'לצערנו, לא יכולנו לעבד את ההזמנה שלך. נסה/י שוב או צור/י קשר לעזרה.'
      },
      emoji: '⚠️'
    },
    paid: {
      title: { en: 'Payment Received', he: 'התשלום התקבל' },
      message: { 
        en: 'We\'ve received your payment. Your booking is being finalized.',
        he: 'קיבלנו את התשלום שלך. ההזמנה שלך בתהליך סיום.'
      },
      emoji: '💳'
    },
    hold: {
      title: { en: 'Booking On Hold', he: 'ההזמנה בהמתנה' },
      message: { 
        en: 'Your booking is currently on hold. We\'ll update you soon.',
        he: 'ההזמנה שלך כרגע בהמתנה. נעדכן אותך בקרוב.'
      },
      emoji: '⏸️'
    },
    pending: {
      title: { en: 'Booking Pending Review', he: 'ההזמנה ממתינה לבדיקה' },
      message: { 
        en: 'Your booking is pending review by the hotel.',
        he: 'ההזמנה שלך ממתינה לבדיקה על ידי המלון.'
      },
      emoji: '⏳'
    }
  };

  return configs[status] || configs.pending;
};

const handler = async (req: Request): Promise<Response> => {
  console.log("send-booking-status-update function called");
  const corsHeaders = getCorsHeaders(req);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { bookingId, newStatus, preview }: BookingStatusUpdateRequest & { preview?: boolean } = await req.json();
    console.log("Processing status update for booking:", bookingId, "new status:", newStatus);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Réservé aux admins connectés et aux tâches internes.
    if (!(await getAdminEmail(req, supabase)) && !(await isInternalCron(req, supabase))) {
      return new Response(JSON.stringify({ error: 'Action réservée aux administrateurs' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // En mode aperçu sans id, on prend la réservation la plus récente pour montrer un rendu réel.
    const bookingQuery = supabase
      .from("bookings")
      .select(`
        *,
        experience:experiences(title, title_he, slug, hero_image),
        hotel:hotels(name, name_he, city, city_he, hero_image),
        customer:customers(first_name, last_name, user_id)
      `);
    const { data: booking, error: bookingError } = bookingId
      ? await bookingQuery.eq("id", bookingId).single()
      : await bookingQuery.order("created_at", { ascending: false }).limit(1).single();

    if (bookingError || !booking) {
      console.error("Booking not found:", bookingError);
      throw new Error("Booking not found");
    }

    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(
      booking.customer?.user_id
    );

    if ((userError || !userData?.user?.email) && !preview) {
      console.error("User email not found:", userError);
      throw new Error("Customer email not found");
    }

    const customerEmail = userData?.user?.email || "preview@staymakom.com";
    const customerName = `${booking.customer?.first_name || ''} ${booking.customer?.last_name || ''}`.trim() || 'Guest';
    
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("locale")
      .eq("user_id", booking.customer?.user_id)
      .single();
    
    const isHebrew = profile?.locale === 'he';

    const experienceTitle = isHebrew && booking.experience?.title_he 
      ? booking.experience.title_he 
      : booking.experience?.title || 'Experience';
    
    const hotelName = isHebrew && booking.hotel?.name_he 
      ? booking.hotel.name_he 
      : booking.hotel?.name || 'Hotel';

    const hotelCity = isHebrew && booking.hotel?.city_he
      ? booking.hotel.city_he
      : booking.hotel?.city || '';

    const heroImage = booking.experience?.hero_image || booking.hotel?.hero_image || '';
    const statusConfig = getStatusConfig(newStatus || "confirmed");

    console.log("Sending status update to:", customerEmail);

    const isGoodNews = newStatus === 'confirmed' || newStatus === 'accepted';
    const heroHtml = heroImage
      ? `<img src="${escapeHTML(heroImage)}" alt="${escapeHTML(experienceTitle)}" width="100%" style="display:block;width:100%;height:200px;object-fit:cover;border-radius:8px;margin-bottom:24px;" />`
      : '';
    const details = [
      brandField(isHebrew ? 'חוויה' : 'Experience', escapeHTML(experienceTitle)),
      brandField(isHebrew ? 'מלון' : 'Hotel', `${escapeHTML(hotelName)}${hotelCity ? ` · ${escapeHTML(hotelCity)}` : ''}`),
      brandField(isHebrew ? 'תאריכים' : 'Dates', `${formatDate(booking.checkin, isHebrew)} → ${formatDate(booking.checkout, isHebrew)}`),
      brandField(isHebrew ? 'סה"כ' : 'Total', `<span style="color:#ad1414;font-size:18px;font-weight:800;">${formatCurrency(booking.total_price, booking.currency || 'ILS')}</span>`, { last: true }),
    ].join('');

    const emailHtml = brandEmail({
      lang: isHebrew ? 'he' : 'en',
      rtl: isHebrew,
      pageTitle: `${isHebrew ? statusConfig.title.he : statusConfig.title.en} · Staymakom`,
      eyebrow: isHebrew ? 'ההזמנה שלך' : 'Your booking',
      banner: `${statusConfig.emoji} ${isHebrew ? statusConfig.title.he : statusConfig.title.en}`,
      body: `
              ${brandGreeting(isHebrew ? `שלום <strong>${escapeHTML(customerName)}</strong>,` : `Hello <strong>${escapeHTML(customerName)}</strong>,`, isHebrew ? statusConfig.message.he : statusConfig.message.en)}
              ${heroHtml}
              ${brandCard(details, isHebrew ? 'פרטי ההזמנה' : 'Booking Details')}
              ${isGoodNews ? brandCard(`<p style="margin:0;font-size:14px;color:#1a1a1a;line-height:1.6;text-align:center;">${isHebrew
                ? '🌟 מחכים לראות אותך! אל תשכח/י להביא את אישור ההזמנה הזה.'
                : '🌟 We can\'t wait to see you! Don\'t forget to bring this booking confirmation.'}</p>`) : ''}
              ${brandButton('https://staymakom.com/account?tab=bookings', isHebrew ? 'צפה בהזמנות שלי' : 'View my bookings')}
              ${brandContact(isHebrew ? 'יש לך שאלות? אנחנו תמיד כאן בשבילך:' : 'Have questions? We\'re always here to help:')}`,
    });

    const subject = `${statusConfig.emoji} ${isHebrew ? statusConfig.title.he : statusConfig.title.en} - ${experienceTitle}`;

    if (preview) {
      return new Response(
        JSON.stringify({ html: emailHtml, subject }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Staymakom Reservations <reservations@staymakom.com>",
        to: [customerEmail],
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

    console.log("Booking status update sent successfully to:", customerEmail);

    return new Response(
      JSON.stringify({ success: true, message: "Booking status update sent successfully" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-booking-status-update function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
