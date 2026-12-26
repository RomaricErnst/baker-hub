'use client';
import {formatBakeDateTime,formatClock} from '../utils/units';
import {SECONDARY_CTA} from '../lib/navButtons';
import type {CSSProperties} from 'react';

// Round 114: the "Time to mix the dough" card itself is gone: the Recipe and the lists have one button that opens the step
// due, and the record is made on the step. What is left here is shared with the starter feed's question.
export const STATUS_BUTTON:CSSProperties={...SECONDARY_CTA,width:'auto',padding:'10px 16px',fontSize:15,color:'var(--char)'};
export const STATUS_ANSWER:CSSProperties={...STATUS_BUTTON,fontWeight:600,borderColor:'var(--terra)'};
/** "6:00pm" today, "Fri 20 Nov · 6:00pm" on any other day. */
export function statusTime(at:number,now:number,fr:boolean){
  const date=new Date(at);
  return date.toDateString()===new Date(now).toDateString()?formatClock(date,fr?'fr':'en'):formatBakeDateTime(date,fr?'fr':'en');
}
