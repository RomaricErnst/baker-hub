/** The − and + of a stepper, drawn (round 114). */
export function StepSign({ plus = false }: { plus?: boolean }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d={plus ? 'M2 9h14M9 2v14' : 'M2 9h14'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
}
