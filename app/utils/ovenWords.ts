/** "Broiler" is American; British (and most other) English says "grill" (round 26, H6: en-GB read "broiler").
 *  US when the baker chose US ingredient names, else when the browser's language is en-US; otherwise "grill". */
export function prefersBroiler(): boolean {
  try {
    const place = localStorage.getItem('bh_shopping_location');
    if (place) return place === 'us' || place === 'canada';
  } catch {}
  // Round 56: Canadian English says "broil" too.
  try { return typeof navigator !== 'undefined' && /^en-(US|CA)\b/i.test(navigator.language); } catch { return false; }
}
/** English text with the oven's top element named for the reader: "broiler/grill" and "broiler" become "grill"
 *  outside the US, "broiler" in the US. French text is returned as is. */
export function ovenTopWord(text: string, us = prefersBroiler()): string {
  // Round 107: "grill/broil" read "grill/grill" outside the US and stayed "grill/broil", "grill only for the last minute",
  // "with fan" for an American reader (Megan, Columbus): one word per reader, "convection" for the fan.
  return us
    ? text.replace(/broiler\/grill/g, 'broiler').replace(/grill\/broil\b/g, 'broil').replace(/\bpre-grill\b/g, 'broiler')
        .replace(/\b(under|from) (?:the )?grill\b/g, '$1 the broiler').replace(/\b(?:the )?grill moves\b/g, 'the broiler moves')
        .replace(/\bgrill\b/g, 'broil').replace(/\bGrill\b/g, 'Broil').replace(/\bwith fan\b/g, 'on convection')
    : text.replace(/broiler\/grill/g, 'grill').replace(/grill\/broil\b/g, 'grill').replace(/\bbroiler\b/g, 'grill').replace(/\bBroiler\b/g, 'Grill').replace(/\bbroil\b/g, 'grill');
}
