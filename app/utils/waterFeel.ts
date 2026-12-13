// Round 38 (1): one source for how a water target is described in words (water line, cool-water line, Maestro).
/** How a water target feels to the hand (round 38, item 1, owner: never "warmer than the room", which depends on
 *  the room). The hand sits near 33.5 °C whatever the kitchen, so the words follow the water's own temperature, on
 *  the hydrotherapy scale: cool 18–27 °C, tepid 27.5–33.5 °C (still cool to the skin: below 33.5 °C "cold sensation
 *  increases"), neutral 33.5–35.5, warm 35.5–36.5, hot 36.5–40 for immersion (Kellogg 1903 and Abbott 1914 via NDNR;
 *  a whirlpool protocol's scale; Cornell DEA 3500 thermal sensation notes). The owner's 27–31 / 32–37 bands moved one
 *  degree up at 32–33 °C, which those scales still call tepid: barely cool to 33 °C, lukewarm 34–37 °C. Above 37 °C a
 *  hand reads water as warm (bakers dissolve active dry yeast in "warm water, 38–43 °C"). Below 18 °C the same scales
 *  say cold (13–18 °C) and very cold: "cold" / « froide » (a measured source whose target is that low). Judged on the
 *  whole degree. */
export const WATER_FEEL_BANDS = { coldTo: 17, coolTo: 26, barelyCoolTo: 33, lukewarmTo: 37 } as const;
/** Round 60 (h): how far above the kitchen a cool or tepid water target reads as lukewarm. */
export const WATER_LUKEWARM_ABOVE_KITCHEN_C = 9;
export type WaterFeel = 'cold' | 'cool' | 'barelyCool' | 'lukewarm' | 'warm';
export function waterFeel(targetC: number): WaterFeel {
  const c = Math.round(targetC);
  return c <= WATER_FEEL_BANDS.coldTo ? 'cold' : c <= WATER_FEEL_BANDS.coolTo ? 'cool' : c <= WATER_FEEL_BANDS.barelyCoolTo ? 'barelyCool' : c <= WATER_FEEL_BANDS.lukewarmTo ? 'lukewarm' : 'warm';
}
/** "cool to the touch" / « fraîche au toucher » … the phrase before ", about 23 °C". Round 52 (P2, Nantes: « à peine
 *  fraîche, environ 27 °C » in a 21 °C kitchen): water in the tepid band that is warmer than the kitchen is "barely
 *  warm" / « à peine tiède » (the hand that has been in the room feels it warm); in a warmer kitchen it stays "barely
 *  cool". */
export function waterFeelWords(targetC: number, fr: boolean, kitchenC?: number): string {
  const f = waterFeel(targetC);
  // Round 60 (h, FB C9: "cool to the touch, about 79 °F" in a 63 °F house): water far warmer than a cold kitchen
  // (9 °C or more: the round 38 case, 23 °C water in a 15 °C kitchen, stays "cool to the touch") feels warm to the hand that has been in that room.
  // Said as round 52 says tepid water warmer than the kitchen ("barely warm"), so 26 °C in a 17 °C house never reads
  // warmer than 32 °C in a 22 °C one.
  if (f === 'cool' && kitchenC !== undefined && Math.round(targetC) - Math.round(kitchenC) >= WATER_LUKEWARM_ABOVE_KITCHEN_C) return fr ? 'à peine tiède' : 'barely warm';
  if (f === 'barelyCool' && kitchenC !== undefined && Math.round(targetC) > Math.round(kitchenC)) return fr ? 'à peine tiède' : 'barely warm';
  return fr
    ? { cold: 'froide', cool: 'fraîche au toucher', barelyCool: 'à peine fraîche', lukewarm: 'tiède', warm: 'chaude' }[f]
    : { cold: 'cold', cool: 'cool to the touch', barelyCool: 'barely cool', lukewarm: 'lukewarm', warm: 'warm' }[f];
}
