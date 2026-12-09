import { useState, useEffect, useCallback } from "react";
import { trackGiftCardPageViewed } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import V3Header from "@/components/V3Header";
import LaunchFooter from "@/components/LaunchFooter";
import giftCardHero from "@/assets/gift-card-hero.jpg";
import cardBg1 from "@/assets/desert-journey.jpg";
import cardBg2 from "@/assets/desert-kiosk-hero.png";
import cardBg3 from "@/assets/coming-soon-road.png";
import { useLanguage } from "@/hooks/useLanguage";
import { tPage } from "@/lib/translations";
import { useLocalizedNavigation } from "@/hooks/useLocalizedNavigation";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { MOBILE_BOTTOM_NAV_HEIGHT } from "@/constants/layout";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RevolutPaymentWidget from "@/components/experience/RevolutPaymentWidget";

// Décision validée par Shana 2026-05-07 : toutes les cartes cadeaux sont émises en
// shekels (ILS). C'est la devise des hôtels, ça évite les bugs de conversion au moment
// de l'application au checkout (cf. bug "card en € soustraite à un total en ₪").
type Currency = "ILS";

const AMOUNTS_ILS = [500, 1000, 1800, 2500];
const MAX_MESSAGE = 150;
// Montants acceptés (validé Shana 09/12/2026), revérifiés par le serveur.
const MIN_AMOUNT_ILS = 100;
const MAX_AMOUNT_ILS = 10000;

const CARD_BACKGROUNDS = [
  { id: "desert", src: cardBg1, labelKey: "giftCardDesignDesert" },
  { id: "pool", src: cardBg2, labelKey: "giftCardDesignPool" },
  { id: "road", src: cardBg3, labelKey: "giftCardDesignRoad" },
] as const;

const CURRENCY_SYMBOLS: Record<Currency, string> = { ILS: "₪" };

/* ─── Live Gift Card Preview ─── */
/**
 * `displayedAmount` est le montant à afficher (déjà converti dans la devise du
 * visiteur). `displayedSymbol` est le symbole correspondant. Le montant stocké en
 * base reste TOUJOURS en ILS — la preview reflète juste ce que voit l'acheteur.
 */
function GiftCardPreview({
  displayedAmount,
  displayedSymbol,
  recipientName,
  bgSrc,
}: {
  displayedAmount: number | null;
  displayedSymbol: string;
  recipientName: string;
  bgSrc: string;
}) {
  return (
    <div className="aspect-video w-full max-w-[480px] mx-auto rounded-2xl overflow-hidden relative select-none">
      {/* Background image */}
      <img src={bgSrc} alt="" className="absolute inset-0 w-full h-full object-cover" />
      {/* Dark overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/60" />

      {/* Content */}
      <div className="relative h-full flex flex-col justify-between p-5 sm:p-6">
        {/* Top: Logo */}
        <div>
          <span className="text-white/90 font-bold text-sm sm:text-base tracking-[0.25em] uppercase">
            STAYMAKOM
          </span>
        </div>

        {/* Center: Amount */}
        <div className="text-center space-y-1">
          <p className="text-white text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight drop-shadow-lg">
            {displayedAmount != null
              ? `${displayedSymbol}${Math.round(displayedAmount).toLocaleString("en-US")}`
              : `${displayedSymbol}-`}
          </p>
          <p className="text-white/60 text-xs sm:text-sm italic font-light">
            Gift of Escape
          </p>
        </div>

        {/* Bottom: Recipient */}
        <div className="flex justify-between items-end">
          <p className="text-white/70 text-xs sm:text-sm truncate max-w-[60%]">
            {recipientName ? `For ${recipientName}` : ""}
          </p>
          <p className="text-white/30 text-[10px] sm:text-xs">
            GIFT CARD
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Divider ─── */
function SectionDivider() {
  return <div className="h-px bg-border my-6" />;
}

export default function GiftCard() {
  const { navigateLocalized, getLocalizedPath } = useLocalizedNavigation();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isRTL = lang === "he";

  // Devise du SITE (toggle ₪/$ dans le header). Le stockage reste en ILS, mais
  // l'affichage et la saisie suivent la préférence visiteur.
  const { displayCurrency, convert, ilsToUsd, symbol: displaySymbol } = useCurrency();

  useEffect(() => { trackGiftCardPageViewed(); }, []);
  // ILS forcé pour le stockage (cf. type Currency en haut du fichier)
  const storedCurrency: Currency = "ILS";
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [message, setMessage] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedBg, setSelectedBg] = useState<string>(CARD_BACKGROUNDS[0].id);
  // Paiement Revolut : la commande est préparée par le serveur, puis le widget s'ouvre.
  const [payment, setPayment] = useState<{
    giftCardId: string;
    publicId: string;
    merchantPublicKey: string;
    environment: "production" | "dev";
    amount: number;
  } | null>(null);

  // Boutons préréglés : montants en ILS (ce qui sera stocké), affichage converti.
  const amounts = AMOUNTS_ILS;
  // Symbole pour l'aperçu de la carte (face visible) — ILS toujours, c'est ce que
  // le destinataire utilisera au checkout.
  const storedSymbol = CURRENCY_SYMBOLS[storedCurrency];
  const bgSrc = CARD_BACKGROUNDS.find((b) => b.id === selectedBg)?.src ?? CARD_BACKGROUNDS[0].src;

  // Auto-fill from logged-in user
  const isLoggedIn = !!user;
  useEffect(() => {
    if (user) {
      const meta = user.user_metadata;
      const name = meta?.full_name || meta?.name || user.email?.split("@")[0] || "";
      setSenderName(name);
      setSenderEmail(user.email || "");
    }
  }, [user]);

  // Le custom amount est saisi dans la devise affichée. À la submission, on convertit
  // en ILS pour le stockage. Si l'utilisateur a tapé "100" en mode USD, on stocke
  // 100 / ilsToUsd ≈ 370 ILS.
  const customAmountAsILS = customAmount
    ? displayCurrency === "ILS"
      ? parseFloat(customAmount)
      : parseFloat(customAmount) / (ilsToUsd || 1)
    : null;

  // L'amount effectif (toujours en ILS, c'est ce qui est stocké).
  const effectiveAmount = selectedAmount || customAmountAsILS;

  const handleSubmit = async () => {
    const amount = effectiveAmount;

    if (!amount || amount <= 0) {
      toast.error(
        tPage("giftCardPleaseSelectOrEnterA")
      );
      return;
    }

    if (!senderName || !senderEmail) {
      toast.error(
        tPage("giftCardPleaseFillInAllRequired")
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(senderEmail)) {
      toast.error(
        tPage("giftCardPleaseEnterAValidEmail")
      );
      return;
    }
    if (recipientEmail && !emailRegex.test(recipientEmail)) {
      toast.error(
        tPage("giftCardPleaseEnterAValidRecipient")
      );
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

  const inputClass =
    "h-[52px] text-base rounded-[10px] px-4 border-border bg-transparent focus-visible:ring-foreground/20";
  const labelClass = "text-[13px] font-bold text-foreground";

  return (
    <div className="min-h-screen bg-background">
      <V3Header />

      {/* Hero Section */}
      <section className="relative h-[38vh] md:h-[54vh] min-h-[240px] flex items-center justify-center">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${giftCardHero})` }}
        />
        <div className="absolute inset-0 bg-black/15" />
        <div className="relative z-10 text-center px-4 sm:px-6 max-w-3xl mx-auto" dir={isRTL ? "rtl" : "ltr"}>
          <span className="block font-sans font-bold tracking-[-0.04em] uppercase text-xs text-white mb-4 opacity-0 animate-hero-fade-up">
            {tPage("giftCardGiftCard")}
          </span>
          <h1 className="font-sans text-lg sm:text-2xl md:text-[28px] font-bold uppercase tracking-[0.02em] leading-[1.15] mb-3 opacity-0 animate-hero-fade-up text-white text-center">
            {tPage("giftCardHeroTitle")}
          </h1>
          <p
            className="font-sans not-italic text-white max-w-xl mx-auto opacity-0 animate-hero-fade-up text-xs sm:text-base md:text-lg"
            style={{ animationDelay: "250ms" }}
          >
            {tPage("giftCardHeroSubtitle")}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div
        className="max-w-5xl mx-auto px-4 py-8 md:py-12"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="md:grid md:grid-cols-[1fr_1.1fr] md:gap-12 md:items-start">
          {/* LEFT: Gift Card Preview (sticky on desktop) */}
          <div className="mb-8 md:mb-0 md:sticky md:top-24 space-y-4">
            <GiftCardPreview
              displayedAmount={effectiveAmount != null ? convert(effectiveAmount) : null}
              displayedSymbol={displaySymbol}
              recipientName={recipientName}
              bgSrc={bgSrc}
            />

            {/* Background chooser */}
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground text-center">
                {tPage("giftCardChooseADesign")}
              </p>
              <div className="flex justify-center gap-2">
                {CARD_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => setSelectedBg(bg.id)}
                    className={cn(
                      "w-16 h-10 sm:w-20 sm:h-12 rounded-lg overflow-hidden border-2 transition-all relative",
                      selectedBg === bg.id
                        ? "border-foreground ring-1 ring-foreground/20"
                        : "border-transparent opacity-60 hover:opacity-100"
                    )}
                  >
                    <img src={bg.src} alt={tPage(bg.labelKey)} className="w-full h-full object-cover" />
                    {selectedBg === bg.id && (
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Check className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              {tPage("giftCardPreviewUpdatesAsYouGo")}
            </p>
          </div>

          {/* RIGHT: Form */}
          <div className="space-y-0">
            {/* ── Currency notice (cartes émises en ILS, affichage en devise visiteur) ── */}
            <div className="mb-4 rounded-[10px] border-[1.5px] border-border bg-secondary/30 px-4 py-3">
              <p className="text-sm font-medium text-foreground">
                {displayCurrency === "ILS"
                  ? tPage("giftCardCurrencyIsraeliShekel")
                  : tPage("giftCardDisplayedInDollars")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {tPage("giftCardAllGiftCardsAreIssued")}
              </p>
            </div>

            {/* ── Section 1: Amount ── */}
            <div>
              <Label className={labelClass}>
                {tPage("giftCardSelectAmountLbl")}
              </Label>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {amounts.map((amt) => {
                  // amt = montant ILS (stocké). Affichage = dans devise visiteur.
                  const displayed = Math.round(convert(amt));
                  return (
                    <button
                      key={amt}
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount("");
                      }}
                      className={cn(
                        "h-14 rounded-[10px] text-base font-semibold border-[1.5px] transition-all duration-150 flex flex-col items-center justify-center leading-tight",
                        selectedAmount === amt
                          ? "bg-foreground text-background border-foreground"
                          : "bg-secondary/40 text-foreground border-border hover:border-foreground/30"
                      )}
                    >
                      <span>{displaySymbol}{displayed.toLocaleString("en-US")}</span>
                      {displayCurrency !== "ILS" && (
                        <span className={cn(
                          "text-[10px] font-normal",
                          selectedAmount === amt ? "text-background/70" : "text-muted-foreground"
                        )}>
                          ≈ {storedSymbol}{amt.toLocaleString("en-US")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom amount — saisie en devise visiteur, conversion à la sauvegarde */}
              <div className="mt-4 space-y-1.5">
                <Label htmlFor="custom-amount" className={labelClass}>
                  {tPage("giftCardAnotherAmount")}
                  <span className="text-[11px] font-normal text-muted-foreground ml-2">
                    ({tPage("giftCardInCurrency")(displaySymbol)})
                  </span>
                </Label>
                <div className="relative">
                  <span
                    className={cn(
                      "absolute top-1/2 -translate-y-1/2 text-muted-foreground text-base",
                      isRTL ? "right-4" : "left-4"
                    )}
                  >
                    {displaySymbol}
                  </span>
                  <Input
                    id="custom-amount"
                    type="number"
                    placeholder={tPage("giftCardAmountExample")(`${displaySymbol}${displayCurrency === "ILS" ? "400" : "100"}`)}
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setSelectedAmount(null);
                    }}
                    className={cn(inputClass, isRTL ? "pr-10" : "pl-10")}
                  />
                </div>
                {customAmount && customAmountAsILS != null && customAmountAsILS > 0 && displayCurrency !== "ILS" && (
                  <p className="text-[11px] text-muted-foreground">
                    {tPage("giftCardIssuedFor")(`${storedSymbol}${Math.round(customAmountAsILS).toLocaleString("en-US")}`)}
                  </p>
                )}
              </div>
            </div>

            <SectionDivider />

            {/* ── Section 2: Recipient Name ── */}
            <div className="space-y-1.5">
              <Label htmlFor="recipient-name" className={labelClass}>
                {tPage("giftCardWhoIsThisFor")}
              </Label>
              <Input
                id="recipient-name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={
                  tPage("giftCardRecipientNameOptional")
                }
                className={inputClass}
              />
            </div>

            <SectionDivider />

            {/* ── Section 3: Recipient Email (optional) ── */}
            <div className="space-y-1.5">
              <Label htmlFor="recipient-email" className={labelClass}>
                {tPage("giftCardSendToEmail")}
              </Label>
              <Input
                id="recipient-email"
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder={
                  tPage("giftCardRecipientEmailOptional")
                }
                className={inputClass}
              />
              <p className="text-xs text-muted-foreground">
                {tPage("giftCardLeaveEmptyToShareVia")}
              </p>
            </div>

            <SectionDivider />

            {/* ── Section 4: Message ── */}
            <div className="space-y-1.5">
              <Label htmlFor="message" className={labelClass}>
                {tPage("giftCardPersonalMessage")}
              </Label>
              <Textarea
                id="message"
                placeholder={
                  tPage("giftCardWriteAPersonalMessageOptional")
                }
                maxLength={MAX_MESSAGE}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-[72px] max-h-[100px] text-base rounded-[10px] px-4 py-3 border-border bg-transparent resize-y focus-visible:ring-foreground/20"
                rows={3}
              />
              <p className="text-xs text-muted-foreground text-right">
                {message.length}/{MAX_MESSAGE}
              </p>
            </div>

            <SectionDivider />

            {/* ── Section 5: Sender info ── */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sender-name" className={labelClass}>
                    {tPage("giftCardYourNameLbl")} *
                  </Label>
                  {isLoggedIn && (
                    <span className="text-[11px] text-muted-foreground">
                      {tPage("giftCardFromYourAccount")}
                    </span>
                  )}
                </div>
                <Input
                  id="sender-name"
                  required
                  value={senderName}
                  onChange={(e) => !isLoggedIn && setSenderName(e.target.value)}
                  readOnly={isLoggedIn}
                  className={cn(
                    inputClass,
                    isLoggedIn && "bg-muted/50 text-muted-foreground cursor-default"
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sender-email" className={labelClass}>
                    {tPage("giftCardYourEmailLbl")} *
                  </Label>
                  {isLoggedIn && (
                    <span className="text-[11px] text-muted-foreground">
                      {tPage("giftCardFromYourAccount")}
                    </span>
                  )}
                </div>
                <Input
                  id="sender-email"
                  type="email"
                  required
                  value={senderEmail}
                  onChange={(e) => !isLoggedIn && setSenderEmail(e.target.value)}
                  readOnly={isLoggedIn}
                  className={cn(
                    inputClass,
                    isLoggedIn && "bg-muted/50 text-muted-foreground cursor-default"
                  )}
                />
              </div>
            </div>

            {/* ── Desktop CTA ── */}
            <div className="hidden md:block pt-8">
              <Button
                className="w-full h-11 rounded-full text-sm font-semibold uppercase tracking-wide bg-[#ad1414] text-white hover:bg-[#ad1414]/90"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting
                ? tPage("giftCardProcessingLbl")
                : effectiveAmount
                  ? tPage("giftCardPayAmount")(`${storedSymbol}${Math.round(effectiveAmount).toLocaleString("en-US")}`)
                  : tPage("giftCardSendGiftCard")}
              </Button>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <section className="max-w-2xl mx-auto mt-16 mb-8 border-t border-border/40 pt-10" dir={isRTL ? "rtl" : "ltr"}>
          <div className="text-center mb-7">
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-[#a83c3c] mb-2">
              {tPage("giftCardQuestionsAnswers")}
            </p>
            <h2 className="font-sans text-sm sm:text-base font-bold uppercase text-foreground tracking-[0.03em]">
              {tPage("giftCardEverythingYouNeedToKnow")}
            </h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1" className="border-b border-border/50 last:border-b-0">
              <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline text-foreground hover:text-[#a83c3c] py-4 [&[data-state=open]]:text-[#a83c3c] transition-colors duration-200 text-start">
                {tPage("giftCardFaq1Q")}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-5">
                {tPage("giftCardFaq1A")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2" className="border-b border-border/50 last:border-b-0">
              <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline text-foreground hover:text-[#a83c3c] py-4 [&[data-state=open]]:text-[#a83c3c] transition-colors duration-200 text-start">
                {tPage("giftCardFaq2Q")}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-5">
                {tPage("giftCardFaq2A")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3" className="border-b border-border/50 last:border-b-0">
              <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline text-foreground hover:text-[#a83c3c] py-4 [&[data-state=open]]:text-[#a83c3c] transition-colors duration-200 text-start">
                {tPage("giftCardFaq3Q")}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-5">
                {tPage("giftCardFaq3A")}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>
      </div>

      {/* Mobile sticky CTA : posé juste au-dessus de la barre de navigation du bas
          (MobileBottomNav, 64 px + zone de sécurité iPhone), sinon elle le recouvre. */}
      <div
        className="md:hidden fixed left-0 right-0 z-40"
        style={{ bottom: `calc(${MOBILE_BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom, 0px))` }}
      >
        <div className="h-6 bg-gradient-to-t from-background to-transparent" />
        <div className="bg-background px-4 pb-3 pt-2">
          <Button
            className="w-full h-11 rounded-full text-sm font-semibold uppercase tracking-wide bg-[#ad1414] text-white hover:bg-[#ad1414]/90"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting
                ? tPage("giftCardProcessingLbl")
                : effectiveAmount
                  ? tPage("giftCardPayAmount")(`${storedSymbol}${Math.round(effectiveAmount).toLocaleString("en-US")}`)
                  : tPage("giftCardSendGiftCard")}
          </Button>
        </div>
      </div>

      {/* Bottom padding for mobile sticky CTA */}
      <div className="md:hidden h-40" />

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
          {payment && (
            <RevolutPaymentWidget
              publicId={payment.publicId}
              merchantPublicKey={payment.merchantPublicKey}
              amount={payment.amount}
              currency="ILS"
              lang={lang === "he" || lang === "fr" ? lang : "en"}
              environment={payment.environment}
              customerName={senderName || undefined}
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
