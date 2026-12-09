import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAdminEmail, isInternalCron } from '../_shared/internal-auth.ts';
import { buildGiftCardEmail, sendGiftCardEmail } from '../_shared/gift-card-email.ts';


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
    // Toute langue du site est acceptée : l'email existe en hébreu, sinon il part en anglais.
    if (language && (typeof language !== 'string' || language.length > 5)) {
      validationErrors.push('Invalid language');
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

    const card = { code, amount, currency, sender_name, recipient_name, message, valid_until, language };

    if (preview) {
      const { html, subject } = buildGiftCardEmail(card);
      return new Response(
        JSON.stringify({ html, subject }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    await sendGiftCardEmail(card, recipient_email);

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
