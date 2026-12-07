import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAdminEmail, isInternalCron } from '../_shared/internal-auth.ts';
import { BRAND_RED, brandButton, brandContact, brandEmail, brandGreeting } from '../_shared/email-brand.ts';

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

interface GiftCardEmailRequest {
  code: string;
  amount: number;
  currency: string;
  sender_name: string;
  recipient_name: string;
  recipient_email: string;
  message?: string;
  valid_until: string;
  language?: string;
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
  return `${symbols[currency] || currency}${amount}`;
};

// Validation constants
const VALID_CURRENCIES = ['ILS', 'USD', 'EUR', 'GBP'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_AMOUNT = 50000;
const MAX_MESSAGE_LENGTH = 500;
const MAX_NAME_LENGTH = 100;
const MAX_CODE_LENGTH = 50;

const handler = async (req: Request): Promise<Response> => {
  console.log("send-gift-card function called");
  const corsHeaders = getCorsHeaders(req);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    // Réservé aux admins connectés et aux tâches internes.
    if (!(await getAdminEmail(req, supabase)) && !(await isInternalCron(req, supabase))) {
      return new Response(JSON.stringify({ error: 'Action réservée aux administrateurs' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { 
      code,
      amount,
      currency,
      sender_name,
      recipient_name,
      recipient_email,
      message,
      valid_until,
      language = 'en',
      preview,
    }: GiftCardEmailRequest & { preview?: boolean } = await req.json();
    
    // Server-side input validation
    const validationErrors: string[] = [];
    
    // Validate required fields exist
    if (!code || typeof code !== 'string') {
      validationErrors.push('Gift card code is required');
    } else if (code.length > MAX_CODE_LENGTH) {
      validationErrors.push(`Code must be less than ${MAX_CODE_LENGTH} characters`);
    }
    
    // Validate amount
    if (amount === undefined || amount === null || typeof amount !== 'number') {
      validationErrors.push('Amount is required');
    } else if (amount <= 0 || amount > MAX_AMOUNT) {
      validationErrors.push(`Amount must be between 1 and ${MAX_AMOUNT}`);
    }
    
    // Validate currency
    if (!currency || typeof currency !== 'string') {
      validationErrors.push('Currency is required');
    } else if (!VALID_CURRENCIES.includes(currency)) {
      validationErrors.push(`Currency must be one of: ${VALID_CURRENCIES.join(', ')}`);
    }
    
    // Validate sender_name
    if (!sender_name || typeof sender_name !== 'string') {
      validationErrors.push('Sender name is required');
    } else if (sender_name.trim().length === 0 || sender_name.length > MAX_NAME_LENGTH) {
      validationErrors.push(`Sender name must be 1-${MAX_NAME_LENGTH} characters`);
    }
    
    // Validate recipient_email
    if (!recipient_email || typeof recipient_email !== 'string') {
      validationErrors.push('Recipient email is required');
    } else if (!EMAIL_REGEX.test(recipient_email)) {
      validationErrors.push('Invalid recipient email format');
    }
    
    // Validate recipient_name if provided
    if (recipient_name && typeof recipient_name === 'string' && recipient_name.length > MAX_NAME_LENGTH) {
      validationErrors.push(`Recipient name must be less than ${MAX_NAME_LENGTH} characters`);
    }
    
    // Validate message if provided
    if (message && typeof message === 'string' && message.length > MAX_MESSAGE_LENGTH) {
      validationErrors.push(`Message must be less than ${MAX_MESSAGE_LENGTH} characters`);
    }
    
    // Validate valid_until
    if (!valid_until || typeof valid_until !== 'string') {
      validationErrors.push('Valid until date is required');
    } else {
      const validUntilDate = new Date(valid_until);
      if (isNaN(validUntilDate.getTime())) {
        validationErrors.push('Invalid valid_until date format');
      }
    }
    
    // Validate language if provided
    if (language && !['en', 'he'].includes(language)) {
      validationErrors.push('Language must be "en" or "he"');
    }
    
    // Return validation errors if any
    if (validationErrors.length > 0) {
      console.error("Validation errors:", validationErrors);
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: validationErrors }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }
    
    console.log("Processing gift card:", code, "for:", recipient_email);

    const isHebrew = language === 'he';
    const expiresAt = new Date(valid_until);
    
    // Email to recipient (habillage de référence : photo désert, bannière, carte, bouton rouge marque)
    const messageHtml = message
      ? `<table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;border-radius:8px;border:1px solid #eee;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${isHebrew ? 'ההודעה שלהם' : 'Their message'}</p>
                    <p style="margin:0;font-size:16px;color:#1a1a1a;line-height:1.6;font-style:italic;">"${escapeHTML(message)}"</p>
                  </td>
                </tr>
              </table>`
      : '';
    const codeHtml = `<table width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${BRAND_RED};border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td style="padding:28px 24px;text-align:center;">
                    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND_RED};">${isHebrew ? 'קוד הכרטיס שלך' : 'Your gift card code'}</p>
                    <p style="margin:0 0 16px;font-size:30px;font-weight:800;color:#1a1a1a;">${formatCurrency(amount, currency || 'ILS')}</p>
                    <div style="display:inline-block;border:1px dashed ${BRAND_RED};border-radius:6px;padding:12px 24px;background:#FAF9F6;">
                      <span dir="ltr" style="font-family:'Courier New',monospace;font-size:24px;font-weight:700;letter-spacing:0.15em;color:#1a1a1a;">${escapeHTML(code)}</span>
                    </div>
                    <p style="margin:16px 0 0;font-size:13px;color:#555;line-height:1.6;">${isHebrew
                      ? 'השתמש/י בקוד זה בעת ביצוע ההזמנה באתר שלנו כדי לממש את המתנה שלך.'
                      : 'Use this code during checkout on our website to redeem your gift.'}</p>
                    <p style="margin:8px 0 0;font-size:12px;color:#999;">${isHebrew
                      ? `כרטיס זה תקף עד ${expiresAt.toLocaleDateString('he-IL')}`
                      : `This gift card is valid until ${expiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`}</p>
                  </td>
                </tr>
              </table>`;

    const recipientEmailHtml = brandEmail({
      lang: isHebrew ? 'he' : 'en',
      rtl: isHebrew,
      pageTitle: isHebrew ? 'כרטיס מתנה · Staymakom' : 'Gift Card · Staymakom',
      eyebrow: isHebrew ? 'כרטיס מתנה' : 'Gift card',
      banner: isHebrew ? '🎁 קיבלת מתנה!' : '🎁 You\'ve Received a Gift!',
      body: `
              ${brandGreeting(isHebrew
                ? `<strong>${escapeHTML(sender_name)}</strong> שלח/ה לך כרטיס מתנה של Staymakom!`
                : `<strong>${escapeHTML(sender_name)}</strong> has sent you a Staymakom gift card!`)}
              ${messageHtml}
              ${codeHtml}
              ${brandButton('https://staymakom.com', isHebrew ? 'גלה חוויות' : 'Discover experiences')}
              ${brandContact(isHebrew ? 'שאלות? צור/י קשר:' : 'Questions? Contact us at')}`,
    });

    const subject = isHebrew
      ? `🎁 ${sender_name} שלח/ה לך מתנה מ-Staymakom!`
      : `🎁 ${sender_name} sent you a Staymakom gift!`;

    if (preview) {
      return new Response(
        JSON.stringify({ html: recipientEmailHtml, subject }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Send email to recipient via Resend API
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Staymakom Gifts <gifts@staymakom.com>",
        to: [recipient_email],
        reply_to: "shana@staymakom.com",
        subject,
        html: recipientEmailHtml,
      }),
    });

    if (!emailResponse.ok) {
      const error = await emailResponse.text();
      console.error("Resend API error:", error);
      throw new Error(`Failed to send email: ${error}`);
    }

    console.log("Email sent successfully to:", recipient_email);

    return new Response(
      JSON.stringify({ success: true, message: "Gift card email sent successfully" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-gift-card function:", error);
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
