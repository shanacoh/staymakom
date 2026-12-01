import { describe, expect, it } from "vitest";
import { EMPTY_NEW_LISTING, offerErrorMessage, offerPayload, offerProblem, offerState, type OfferDraft } from "./offers";

const provider = {
  id: null, name: "Dana", provider_type: "experience" as const, language: "fr", contact_name: null, email: null, whatsapp: null,
  commission_type: null, commission_value: null, commission_fixed_unit: null, commission_min: null,
};
const draft = (patch: Partial<OfferDraft> = {}): OfferDraft => ({
  provider,
  items: [{ key: "1", kind: "experience", source: "new", listing: { ...EMPTY_NEW_LISTING, title: "Atelier été", public_price: "250,5" } }],
  requested_fields: ["photos"],
  personal_note: "",
  ...patch,
});

describe("propositions envoyées", () => {
  it("donne l'état dans l'ordre du parcours", () => {
    const base = { archived_at: null, signed_at: null, to_resign: false, first_opened_at: null, token: null };
    expect(offerState(base)).toBe("draft");
    expect(offerState({ ...base, token: "t" })).toBe("link");
    expect(offerState({ ...base, token: "t", first_opened_at: "x" })).toBe("opened");
    expect(offerState({ ...base, token: "t", signed_at: "x" })).toBe("signed");
    expect(offerState({ ...base, signed_at: "x", archived_at: "x" })).toBe("archived");
  });
  it("dit ce qui manque", () => {
    expect(offerProblem(draft())).toBeNull();
    expect(offerProblem(draft({ items: [] }))).toContain("fiche");
    expect(offerProblem(draft({ provider: { ...provider, name: " " } }))).toContain("partenaire");
    expect(offerProblem(draft({ provider: { ...provider, commission_type: "percent" } }))).toContain("commission");
    expect(offerProblem(draft({ provider: { ...provider, email: "pas un email" } }))).toContain("email");
  });
  it("prépare les nouvelles fiches et vide les champs demandés pour un hôtel", () => {
    const payload = offerPayload(draft());
    expect(payload.items[0]).toMatchObject({ kind: "experience", new: { slug: "atelier ete", public_price: "250.5", category_id: null } });
    expect(payload.requested_fields).toEqual(["photos"]);
    expect(offerPayload(draft({ provider: { ...provider, provider_type: "hotel" } })).requested_fields).toEqual([]);
  });
  it("n'envoie un minimum qu'avec un pourcentage, jamais pour un hôtel", () => {
    const percent = { ...provider, commission_type: "percent" as const, commission_value: 20, commission_min: 50 };
    expect(offerPayload(draft({ provider: percent })).provider.commission_min).toBe(50);
    expect(offerPayload(draft({ provider: { ...percent, provider_type: "hotel" } })).provider.commission_min).toBeNull();
    expect(offerPayload(draft({ provider: { ...percent, commission_type: "fixed" } })).provider.commission_min).toBeNull();
  });
  it("traduit les refus de la base", () => {
    expect(offerErrorMessage("already_linked:YAM")).toBe("Cette fiche appartient déjà à « YAM ».");
  });
});
