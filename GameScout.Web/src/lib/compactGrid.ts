/**
 * Column layout shared by the compact header, every row and their placeholders so they line up on wide screens:
 * handle · thumbnail · title · price · best ever · verdict · remove.
 * Below lg, rows collapse to handle · thumbnail · details · remove.
 */
export const COMPACT_GRID =
  'grid grid-cols-[1.25rem_4.5rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 lg:grid-cols-[1.25rem_5.75rem_minmax(0,1fr)_12rem_6.5rem_9.75rem_1.5rem]'
