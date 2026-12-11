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
  return us
    ? text.replace(/broiler\/grill/g, 'broiler')
    : text.replace(/broiler\/grill/g, 'grill').replace(/\bbroiler\b/g, 'grill').replace(/\bBroiler\b/g, 'Grill').replace(/\bbroil\b/g, 'grill');
}
