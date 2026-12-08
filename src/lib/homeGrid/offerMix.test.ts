import { describe, expect, it } from "vitest";
import { mixOffers } from "./offerMix";

const kinds = (list: { kind: string; exp: string }[]) => list.map((o) => o.exp).join(",");

describe("mixOffers", () => {
  it("garde une seule famille dans son ordre", () => {
    expect(kinds(mixOffers(["a", "b"], ["x"], "live"))).toBe("a,b");
    expect(kinds(mixOffers(["a", "b"], ["x"], "stay"))).toBe("x");
  });

  it("entremêle 3 expériences seules pour 1 avec hôtel en mode all", () => {
    expect(kinds(mixOffers(["a", "b", "c", "d", "e"], ["x", "y"], "all"))).toBe("a,b,c,x,d,e,y");
  });

  it("continue avec la famille restante quand l'autre est épuisée", () => {
    expect(kinds(mixOffers(["a"], ["x", "y", "z"], "all"))).toBe("a,x,y,z");
    expect(kinds(mixOffers([], ["x", "y"], "all"))).toBe("x,y");
    expect(kinds(mixOffers(["a", "b"], [], "all"))).toBe("a,b");
  });
});
