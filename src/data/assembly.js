/* Scroll plan of the project section, in percent of the screen height.
   LEAD: the machine above stays in place while its parts turn into the new surface.
   ENTER: the project ring unfolds. STEP: way from one project to the next. HOLD: rest at the end. */
export const LEAD = 130;
export const ENTER = 40;
export const STEP = 62;
export const HOLD = 25;

/* Everything else (reduced motion, very low windows, small phones) gets a plain row of projects. */
export const PINNED = '(min-width: 861px) and (min-height: 560px) and (prefers-reduced-motion: no-preference), (min-height: 620px) and (prefers-reduced-motion: no-preference)';
