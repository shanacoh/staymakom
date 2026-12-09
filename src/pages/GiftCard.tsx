import { useState, useEffect, useCallback } from "react";
import { trackGiftCardPageViewed } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import V3Header from "@/components/V3Header";
import LaunchFooter from "@/components/LaunchFooter";
import giftCardHero from "@/assets/gift-card-hero.jpg";
import desertPhoto from "@/assets/hero-road-desert.jpg";
import { useLanguage } from "@/hooks/useLanguage";
import { tPage } from "@/lib/translations";
import { useLocalizedNavigation } from "@/hooks/useLocalizedNavigation";
import { useAuth } from "@/contexts/AuthContext";
import { MOBILE_BOTTOM_NAV_HEIGHT } from "@/constants/layout";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RevolutPaymentWidget from "@/components/experience/RevolutPaymentWidget";

// Toutes les cartes cadeaux sont émises et affichées en shekels (validé Shana 07/05 et 09/12/2026) :
// c'est le montant réellement débité par Revolut, pas de conversion affichée pour rester simple.
const AMOUNTS_ILS = [500, 1000, 1800, 2500];
const MAX_MESSAGE = 150;
// Montants acceptés (validé Shana 09/12/2026), revérifiés par le serveur.
const MIN_AMOUNT_ILS = 100;
const MAX_AMOUNT_ILS = 10000;
const BRAND_RED = "#ad1414";

/** Vrai si le nom contient au moins deux mots (exigence de Revolut pour le titulaire de la carte). */
const hasFirstAndLastName = (name: string) => name.trim().split(/\s+/).filter(Boolean).length >= 2;

const formatILS = (amount: number) => `₪${Math.round(amount).toLocaleString("en-US")}`;

/* ─── Aperçu de la carte : photo du désert, montant, pour / de la part de, message ─── */
function GiftCardPreview({
  amount,
  recipientName,
  senderName,
  message,
}: {
  amount: number | null;
  recipientName: string;
  senderName: string;
  message: string;
}) {
  return (
    <div className="relative w-full aspect-[1.75/1] rounded-[22px] overflow-hidden select-none shadow-sm">
      <img src={desertPhoto} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/60" />

      <div className="relative h-full flex flex-col justify-between p-5 sm:p-7 text-white">
        <div className="flex items-start justify-between gap-3">
          <span className="font-bold text-[13px] sm:text-sm tracking-[0.25em] uppercase">STAYMAKOM</span>
          <span className="text-[12px] sm:text-[13px] text-white/90 text-end leading-tight">{tPage("giftCard2Tagline")}</span>
        </div>

        <p className="text-[44px] sm:text-[56px] leading-none font-bold tracking-tight drop-shadow" dir="ltr">
          {amount ? formatILS(amount) : "₪"}
        </p>

        <div className="flex items-end justify-between gap-3 text-[13px] sm:text-[15px]">
          <p className="truncate min-w-0">
            {recipientName && (
              <>
                {tPage("giftCard2For")} <span className="font-bold">{recipientName}</span>
              </>
            )}
            {senderName && (
              <span className="text-white/85">
                {recipientName ? " · " : ""}
                {tPage("giftCard2From")} {senderName}
              </span>
            )}
          </p>
          {message && (
            <p className="italic text-white/90 truncate max-w-[45%] shrink-0">“{message}”</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GiftCard() {
  const { getLocalizedPath } = useLocalizedNavigation();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isRTL = lang === "he";

  useEffect(() => { trackGiftCardPageViewed(); }, []);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(AMOUNTS_ILS[0]);
  const [customAmount, setCustomAmount] = useState("");
  const [message, setMessage] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Paiement Revolut : la commande est préparée par le serveur, puis le widget s'ouvre.
  const [payment, setPayment] = useState<{
    giftCardId: string;
    publicId: string;
    merchantPublicKey: string;
    environment: "production" | "dev";
    amount: number;
  } | null>(null);
  // Revolut refuse un titulaire de carte en un seul mot (« shana ») : on demande prénom + nom
  // dans la fenêtre de paiement, sauf si le nom saisi en contient déjà deux.
  const [cardholderName, setCardholderName] = useState("");
  const [cardholderConfirmed, setCardholderConfirmed] = useState(false);
  const [cardholderError, setCardholderError] = useState(false);

  // Nom et email pré-remplis (et verrouillés) pour un client connecté.
  const isLoggedIn = !!user;
  useEffect(() => {
    if (user) {
      const meta = user.user_metadata;
      const name = meta?.full_name || meta?.name || user.email?.split("@")[0] || "";
      setSenderName(name);
      setSenderEmail(user.email || "");
    }
  }, [user]);

  const customAmountILS = customAmount ? parseFloat(customAmount) : null;
  const effectiveAmount = selectedAmount || (customAmountILS && customAmountILS > 0 ? customAmountILS : null);

  const handleSubmit = async () => {
    const amount = effectiveAmount;

    if (!amount || amount <= 0) {
      toast.error(tPage("giftCardPleaseSelectOrEnterA"));
      return;
    }
    if (!senderName || !senderEmail) {
      toast.error(tPage("giftCardPleaseFillInAllRequired"));
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(senderEmail)) {
      toast.error(tPage("giftCardPleaseEnterAValidEmail"));
      return;
    }
    if (recipientEmail && !emailRegex.test(recipientEmail)) {
      toast.error(tPage("giftCardPleaseEnterAValidRecipient"));
      return;
    }
    const amountILS = Math.round(amount);
    if (amountILS < MIN_AMOUNT_ILS || amountILS > MAX_AMOUNT_ILS) {
      toast.error(tPage("giftCardAmountRange"));
      return;
    }

    setIsSubmitting(true);
    try {
      // Le serveur fixe le prix, crée la commande Revolut et enregistre la carte
      // « en attente de paiement » (inutilisable tant que le paiement n'est pas reçu).
      const { data, error } = await supabase.functions.invoke("create-gift-card-order", {
        body: {
          amount: amountILS,
          sender_name: senderName,
          sender_email: senderEmail,
          recipient_name: recipientName || null,
          recipient_email: recipientEmail || null,
          message: message || null,
          language: lang,
        },
      });
      if (error || !data?.success) {
        toast.error(data?.error_code === "invalid_amount" ? tPage("giftCardAmountRange") : tPage("giftCardFailedToCreateGiftCard"));
        return;
      }
      setCardholderName(senderName.trim());
      setCardholderConfirmed(hasFirstAndLastName(senderName));
      setCardholderError(false);
      setPayment({
        giftCardId: data.gift_card_id,
        publicId: data.revolut_public_id,
        merchantPublicKey: data.merchant_public_key,
        environment: data.environment === "production" ? "production" : "dev",
        amount: data.amount,
      });
    } catch {
      toast.error(tPage("giftCardFailedToCreateGiftCard"));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Après paiement : le serveur revérifie chez Revolut, active la carte et renvoie son code. */
  const handlePaymentSuccess = useCallback(async () => {
    if (!payment) return;
    const giftCardId = payment.giftCardId;
    setPayment(null);
    setIsSubmitting(true);
    // Revolut peut mettre quelques secondes à valider : on réessaie un peu avant d'abandonner.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const { data } = await supabase.functions.invoke("confirm-gift-card-payment", {
          body: { gift_card_id: giftCardId },
        });
        if (data?.success && data.code) {
          setIsSubmitting(false);
          navigate(getLocalizedPath(`/gift-card/confirmation?code=${encodeURIComponent(data.code)}&type=amount`));
          return;
        }
      } catch {
        // on réessaie
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    // Paiement reçu mais pas encore confirmé : le webhook Revolut activera la carte et enverra l'email.
    setIsSubmitting(false);
    toast.success(tPage("giftCardPaymentPending"), { duration: 10000 });
  }, [payment, navigate, getLocalizedPath]);

  const handlePaymentError = useCallback((errorMessage: string) => {
    toast.error(errorMessage || tPage("giftCardFailedToCreateGiftCard"));
  }, []);

  const fieldClass =
    "w-full h-14 rounded-2xl border border-[#E6E1D8] bg-white px-4 text-base text-foreground placeholder:text-[#9C968C] outline-none focus:border-foreground/40 transition-colors";
  const lockedClass = "bg-[#EFEBE4] text-foreground cursor-default";
  const labelClass = "block text-[15px] font-bold text-foreground mb-2";

  const payLabel = isSubmitting
    ? tPage("giftCardProcessingLbl")
    : effectiveAmount
      ? tPage("giftCardPayAmount")(formatILS(effectiveAmount))
      : tPage("giftCardSendGiftCard");

  const payButton = (
    <button
      type="button"
      onClick={handleSubmit}
      disabled={isSubmitting}
      className="w-full h-14 rounded-full text-white text-base font-bold uppercase tracking-[0.06em] transition-opacity hover:opacity-90 disabled:opacity-60"
      style={{ backgroundColor: BRAND_RED }}
    >
      {payLabel}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <V3Header
        centerSlot={
          <span className="md:hidden text-[15px] font-bold uppercase tracking-[0.18em]" style={{ color: BRAND_RED }}>
            {tPage("giftCardGiftCard")}
          </span>
        }
      />

      {/* Hero : ordinateur uniquement. Sur téléphone, la carte arrive directement. */}
      <section className="hidden md:flex relative h-[54vh] min-h-[240px] items-center justify-center">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${giftCardHero})` }} />
        <div className="absolute inset-0 bg-black/15" />
        <div className="relative z-10 text-center px-6 max-w-3xl mx-auto" dir={isRTL ? "rtl" : "ltr"}>
          <span className="block font-sans font-bold tracking-[-0.04em] uppercase text-xs text-white mb-4 opacity-0 animate-hero-fade-up">
            {tPage("giftCardGiftCard")}
          </span>
          <h1 className="font-sans text-[28px] font-bold uppercase tracking-[0.02em] leading-[1.15] mb-3 opacity-0 animate-hero-fade-up text-white">
            {tPage("giftCardHeroTitle")}
          </h1>
          <p className="font-sans text-white max-w-xl mx-auto opacity-0 animate-hero-fade-up text-lg" style={{ animationDelay: "250ms" }}>
            {tPage("giftCardHeroSubtitle")}
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-3 sm:px-4 pt-[72px] md:pt-12 pb-8 md:pb-12" dir={isRTL ? "rtl" : "ltr"}>
        <h1 className="sr-only">{tPage("giftCardGiftCard")}</h1>
        <div className="md:grid md:grid-cols-[1fr_1fr] md:gap-12 md:items-start">
          {/* Aperçu de la carte (collé en haut sur ordinateur) */}
          <div className="mb-6 md:mb-0 md:sticky md:top-24">
            <GiftCardPreview
              amount={effectiveAmount}
              recipientName={recipientName.trim()}
              senderName={senderName.trim()}
              message={message.trim()}
            />
          </div>

          {/* Formulaire */}
          <div className="space-y-6">
            {/* Montant */}
            <div>
              <span className={labelClass}>{tPage("giftCard2Amount")}</span>
              <div className="grid grid-cols-4 gap-2" dir="ltr">
                {AMOUNTS_ILS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(amt);
                      setCustomAmount("");
                    }}
                    className={cn(
                      "h-[60px] rounded-2xl text-[15px] sm:text-base font-bold border transition-colors",
                      selectedAmount === amt
                        ? "bg-[#141414] text-white border-[#141414]"
                        : "bg-[#EFEBE4] text-foreground border-[#E6E1D8] hover:border-foreground/30"
                    )}
                  >
                    {formatILS(amt)}
                  </button>
                ))}
              </div>
              <label
                className={cn(
                  "mt-2 flex items-center gap-3 h-14 rounded-2xl border bg-white px-5 transition-colors",
                  customAmount ? "border-foreground/40" : "border-[#E6E1D8]"
                )}
              >
                <span className="text-base text-[#6F6A62] shrink-0">{tPage("giftCard2Other")}</span>
                <span className="text-base font-bold text-[#6F6A62]">₪</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={MIN_AMOUNT_ILS}
                  max={MAX_AMOUNT_ILS}
                  placeholder="400"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value);
                    setSelectedAmount(null);
                  }}
                  className="flex-1 min-w-0 bg-transparent text-xl font-bold text-foreground placeholder:text-[#9C968C] outline-none"
                  aria-label={tPage("giftCard2Other")}
                />
              </label>
            </div>

            {/* Destinataire */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="recipient-name" className={labelClass}>{tPage("giftCard2To")}</label>
                <input
                  id="recipient-name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder={tPage("giftCard2ToPh")}
                  maxLength={100}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="recipient-email" className={labelClass}>
                  {tPage("giftCard2TheirEmail")}{" "}
                  <span className="font-normal text-[#6F6A62]">{tPage("giftCard2Optional")}</span>
                </label>
                <input
                  id="recipient-email"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder={tPage("giftCard2TheirEmailPh")}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Acheteur */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="sender-name" className={labelClass}>{tPage("giftCard2FromLbl")}</label>
                <input
                  id="sender-name"
                  required
                  value={senderName}
                  onChange={(e) => !isLoggedIn && setSenderName(e.target.value)}
                  readOnly={isLoggedIn}
                  placeholder={tPage("giftCard2FromPh")}
                  maxLength={100}
                  className={cn(fieldClass, isLoggedIn && lockedClass)}
                />
              </div>
              <div>
                <label htmlFor="sender-email" className={labelClass}>{tPage("giftCard2YourEmail")}</label>
                <input
                  id="sender-email"
                  type="email"
                  required
                  value={senderEmail}
                  onChange={(e) => !isLoggedIn && setSenderEmail(e.target.value)}
                  readOnly={isLoggedIn}
                  className={cn(fieldClass, isLoggedIn && lockedClass)}
                />
              </div>
            </div>

            {/* Message */}
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="message" className="text-[15px] font-bold text-foreground">{tPage("giftCard2Message")}</label>
                <span className="text-[13px] text-[#6F6A62]">{message.length}/{MAX_MESSAGE}</span>
              </div>
              <textarea
                id="message"
                rows={3}
                maxLength={MAX_MESSAGE}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={tPage("giftCard2MessagePh")}
                className="w-full min-h-[96px] rounded-2xl border border-[#E6E1D8] bg-white px-4 py-3 text-base text-foreground placeholder:text-[#9C968C] outline-none focus:border-foreground/40 resize-none"
              />
            </div>

            {/* Bouton de paiement : ordinateur (sur téléphone, il est collé en bas d'écran) */}
            <div className="hidden md:block pt-2 space-y-3">
              {payButton}
              <p className="text-center text-[13px] text-[#6F6A62]">{tPage("giftCard2Validity")}</p>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <section className="max-w-2xl mx-auto mt-16 mb-8 border-t border-border/40 pt-10">
          <div className="text-center mb-7">
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-[#a83c3c] mb-2">
              {tPage("giftCardQuestionsAnswers")}
            </p>
            <h2 className="font-sans text-sm sm:text-base font-bold uppercase text-foreground tracking-[0.03em]">
              {tPage("giftCardEverythingYouNeedToKnow")}
            </h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {(["1", "2", "3"] as const).map((n) => (
              <AccordionItem key={n} value={`item-${n}`} className="border-b border-border/50 last:border-b-0">
                <AccordionTrigger className="text-sm sm:text-base font-medium hover:no-underline text-foreground hover:text-[#a83c3c] py-4 [&[data-state=open]]:text-[#a83c3c] transition-colors duration-200 text-start">
                  {tPage(`giftCardFaq${n}Q`)}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-5">
                  {tPage(`giftCardFaq${n}A`)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>

      {/* Bouton de paiement collé en bas sur téléphone, juste au-dessus de la barre de navigation
          (MobileBottomNav, 64 px + zone de sécurité iPhone), sinon elle le recouvre. */}
      <div
        className="md:hidden fixed left-0 right-0 z-40"
        style={{ bottom: `calc(${MOBILE_BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom, 0px))` }}
      >
        <div className="h-6 bg-gradient-to-t from-[#FAF9F6] to-transparent" />
        <div className="bg-[#FAF9F6] px-3 pb-3 pt-1 space-y-2">
          {payButton}
          <p className="text-center text-[13px] text-[#6F6A62]">{tPage("giftCard2Validity")}</p>
        </div>
      </div>

      {/* Espace en bas sur téléphone pour que le bouton collé ne cache pas la fin de la page */}
      <div className="md:hidden h-48" />

      {/* Fenêtre de paiement Revolut (même widget que les réservations) */}
      <Dialog open={!!payment} onOpenChange={(open) => !open && setPayment(null)}>
        <DialogContent
          className="max-w-xl w-[95vw] max-h-[95vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6"
          onInteractOutside={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{tPage("giftCardSecurePaymentTitle")}</DialogTitle>
            <DialogDescription>{tPage("giftCardSecurePaymentDesc")}</DialogDescription>
          </DialogHeader>
          {payment && !cardholderConfirmed && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!hasFirstAndLastName(cardholderName)) {
                  setCardholderError(true);
                  return;
                }
                setCardholderName(cardholderName.trim().replace(/\s+/g, " "));
                setCardholderConfirmed(true);
              }}
            >
              <div>
                <label htmlFor="cardholder-name" className="block text-[15px] font-bold text-foreground mb-1">
                  {tPage("giftCard2CardholderLbl")}
                </label>
                <p className="text-[13px] text-[#6F6A62] mb-2">{tPage("giftCard2CardholderHint")}</p>
                <input
                  id="cardholder-name"
                  autoFocus
                  autoComplete="cc-name"
                  value={cardholderName}
                  onChange={(e) => {
                    setCardholderName(e.target.value);
                    setCardholderError(false);
                  }}
                  className={cn(fieldClass, cardholderError && "border-destructive")}
                />
                {cardholderError && (
                  <p className="mt-1 text-[13px] text-destructive">{tPage("giftCard2CardholderError")}</p>
                )}
              </div>
              <button
                type="submit"
                className="w-full h-14 rounded-full text-white text-base font-bold uppercase tracking-[0.06em] hover:opacity-90"
                style={{ backgroundColor: BRAND_RED }}
              >
                {tPage("giftCard2Continue")}
              </button>
            </form>
          )}
          {payment && cardholderConfirmed && (
            <RevolutPaymentWidget
              publicId={payment.publicId}
              merchantPublicKey={payment.merchantPublicKey}
              amount={payment.amount}
              currency="ILS"
              lang={lang === "he" || lang === "fr" ? lang : "en"}
              environment={payment.environment}
              customerName={cardholderName || undefined}
              customerEmail={senderEmail || undefined}
              onPaymentSuccess={handlePaymentSuccess}
              onPaymentError={handlePaymentError}
            />
          )}
        </DialogContent>
      </Dialog>

      <LaunchFooter />
    </div>
  );
}
