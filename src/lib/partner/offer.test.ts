import { describe, expect, it } from "vitest";
import { canFillSection, isRequested, visibleFields } from "./offer";
import type { ListingField } from "./types";

const field = (key: string, value: unknown): ListingField => ({
  section: "practical", key, required: true, value, source: "staymakom", state: "to_fill", confirmed_at: null,
});

describe("proposition partenaire : champs demandés", () => {
  const fields = [field("meeting_point", null), field("address", "1 Sea Road"), field("day_contact", null), field("duration", "")];

  it("montre tout sans proposition", () => {
    expect(visibleFields(fields, null)).toHaveLength(4);
  });
  it("cache les champs vides non demandés, garde les remplis et les demandés", () => {
    expect(visibleFields(fields, ["meeting_point"]).map((f) => f.key)).toEqual(["meeting_point", "address"]);
  });
  it("n'ouvre l'écran de saisie que si quelque chose y est demandé", () => {
    expect(canFillSection("practical", [])).toBe(false);
    expect(canFillSection("practical", ["public_price"])).toBe(true);
    expect(canFillSection("rules", ["available_days"])).toBe(true);
    expect(canFillSection("rules", null)).toBe(true);
  });
  it("sait ce qui est demandé", () => {
    expect(isRequested(null, "photos")).toBe(true);
    expect(isRequested(["address"], "photos")).toBe(false);
  });
});
