import { afterEach, describe, expect, it, vi } from "vitest";
import { ensureStayCredit, paymentNotConfirmedReason, type StayBooking, type StayCredit } from "./credit";
import { sejourConfirmationBlocks, stayCreditEmail } from "./email";

const booking = (over: Partial<StayBooking> = {}): StayBooking => ({
  id: "b1",
  hg_booking_id: "HG1",
  experience_id: "e1",
  hotel_id: "h1",
  hotel_name: "Hotel",
  customer_name: "Dana",
  customer_email: "client@example.com",
  checkin: "2027-01-10",
  checkout: "2027-01-12",
  nights: 2,
  status: "confirmed",
  is_cancelled: false,
  payment_status: "paid",
  revolut_order_id: "ord_1",
  paid_amount: 1200,
  sell_price: 1200,
  currency: "ILS",
  preferred_lang: "en",
  client_locale: null,
  created_at: "2027-01-01T10:00:00Z",
  experiences2: { id: "e1", offer_type: "sejour", title: "Stay", title_fr: null, title_he: null },
  hotels2: { id: "h1", name: "Hotel", name_fr: null, name_he: null },
  ...over,
});

/** Faux client base : compte de réservations par commande, crédit existant, émission. */
function fakeAdmin(opts: { sameOrderCount?: number; existing?: StayCredit | null; afterIssue?: StayCredit | null }) {
  const issued: string[] = [];
  let credit = opts.existing ?? null;
  const admin = {
    issued,
    from(table: string) {
      const q: Record<string, unknown> = {};
      q.select = () => q;
      q.eq = () => q;
      q.maybeSingle = async () => ({ data: table === "promo_codes" ? credit : null });
      if (table === "bookings_hg") {
        q.select = () => ({ eq: async () => ({ count: opts.sameOrderCount ?? 1 }) });
      }
      return q;
    },
    rpc: async (name: string, args: { p_booking_id: string }) => {
      if (name === "issue_stay_credit") {
        issued.push(args.p_booking_id);
        credit = opts.afterIssue ?? null;
      }
      return { error: null };
    },
  };
  return admin;
}

function mockRevolut(state: string, amount = 1200, currency = "ILS") {
  vi.stubGlobal("Deno", { env: { get: () => "" } });
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ state, amount: amount * 100, currency }), { status: 200 })));
}

const CREDIT: StayCredit = {
  id: "c1",
  code: "STAY-AB12CD34",
  discount_amount: 300,
  valid_until: "2027-02-11T21:59:59Z",
  owner_email: "client@example.com",
  credit_notified_at: null,
  is_active: true,
};

afterEach(() => vi.unstubAllGlobals());

describe("émission du crédit : seulement après paiement confirmé par Revolut", () => {
  it("réservation marquée payée mais commande Revolut non payée : pas de crédit", async () => {
    mockRevolut("PENDING");
    const admin = fakeAdmin({ afterIssue: CREDIT });
    const res = await ensureStayCredit(admin, booking());
    expect(res.credit).toBeNull();
    expect(res.reason).toMatch(/PENDING/);
    expect(admin.issued).toEqual([]);
  });

  it("commande Revolut payée : crédit émis", async () => {
    mockRevolut("COMPLETED");
    const admin = fakeAdmin({ afterIssue: CREDIT });
    const res = await ensureStayCredit(admin, booking());
    expect(res.credit?.code).toBe("STAY-AB12CD34");
    expect(admin.issued).toEqual(["b1"]);
  });

  it("sans commande Revolut (ex. réservation créée sans paiement) : pas de crédit", async () => {
    const admin = fakeAdmin({});
    expect(await paymentNotConfirmedReason(admin, booking({ revolut_order_id: null }))).toMatch(/aucune commande/);
  });

  it("une même commande Revolut pour deux réservations : refus", async () => {
    mockRevolut("COMPLETED");
    const admin = fakeAdmin({ sameOrderCount: 2 });
    expect(await paymentNotConfirmedReason(admin, booking())).toMatch(/plusieurs/);
  });

  it("montant payé chez Revolut inférieur à la réservation : refus", async () => {
    mockRevolut("COMPLETED", 300);
    const admin = fakeAdmin({});
    expect(await paymentNotConfirmedReason(admin, booking())).toMatch(/inférieur/);
  });

  it("réservation annulée ou package : jamais de crédit", async () => {
    const admin = fakeAdmin({});
    expect(await paymentNotConfirmedReason(admin, booking({ is_cancelled: true }))).toMatch(/non confirmée/);
    const res = await ensureStayCredit(admin, booking({ experiences2: { id: "e1", offer_type: "package", title: "P", title_fr: null, title_he: null } }));
    expect(res.credit).toBeNull();
  });

  it("crédit déjà émis : renvoyé tel quel, sans nouvel appel à Revolut", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const admin = fakeAdmin({ existing: CREDIT });
    const res = await ensureStayCredit(admin, booking());
    expect(res.credit?.id).toBe("c1");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("contenu des emails du séjour", () => {
  const data = {
    includes: ["Breakfast for two", "STAYMAKOM surprises"],
    nearby: [{ title: "Wine tasting", image: "https://img/x.jpg", url: "https://www.staymakom.com/standalone-experience/wine" }],
    plannedCreditAmount: 300,
  };

  it("confirmation : inclus, code du crédit, date d'expiration, lien et expériences autour", () => {
    const html = sejourConfirmationBlocks(data, CREDIT, "en");
    expect(html).toContain("Breakfast for two");
    expect(html).toContain("STAY-AB12CD34");
    expect(html).toContain("₪300");
    expect(html).toContain("11 February 2027");
    expect(html).toContain("/launch/experiences?mode=live");
    expect(html).toContain("Wine tasting");
    expect(html).not.toMatch(/green|#2e7d32|#e8f5e9/i);
  });

  it("confirmation avant paiement confirmé : annonce le crédit sans code", () => {
    const html = sejourConfirmationBlocks(data, null, "fr");
    expect(html).toContain("300");
    expect(html).not.toContain("STAY-");
    expect(html).toContain("Autour de l&#039;hôtel");
  });

  it("confirmation envoyée à une autre adresse : pas de code", () => {
    expect(sejourConfirmationBlocks(data, CREDIT, "en", { hideCredit: true })).not.toContain("STAY-");
  });

  it("email du crédit en hébreu : sens de lecture et lien en langue", () => {
    const { html, subject } = stayCreditEmail({ lang: "he", guestName: "Dana", hotelName: "Hotel", credit: CREDIT, nearby: [] });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("confirmation-hero-desert-road.jpg");
    expect(subject).toContain("₪300");
  });
});
