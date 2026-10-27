import { describe, it, expect } from "vitest";
import { nextReward, rewardForCut } from "./loyalty";

describe("tarjeta de cliente frecuente", () => {
  it("el 5º corte tiene 50% de descuento", () => {
    expect(rewardForCut(5)).toBe("discount");
    expect(nextReward(4)).toBe("discount");
  });
  it("el 10º corte es gratis", () => {
    expect(rewardForCut(10)).toBe("free");
    expect(nextReward(9)).toBe("free");
  });
  it("otros cortes no tienen premio", () => {
    expect(rewardForCut(3)).toBeNull();
    expect(nextReward(2)).toBe("regular");
  });
  it("con 10 cortes la tarjeta está completa", () => {
    expect(nextReward(10)).toBe("complete");
  });
});
