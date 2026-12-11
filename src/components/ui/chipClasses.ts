/** Shared by Chip.astro and the ThemeToggle island so both stay visually identical. */
export const CHIP_BASE =
  'inline-block cursor-pointer border-[1.5px] border-ink bg-bg px-[10px] py-[9px] font-mono text-xs leading-none font-bold text-ink no-underline';

/** Inverted look for the active language link / pressed toggle (mockup `aria-pressed="true"`). */
export const CHIP_ACTIVE =
  'aria-pressed:bg-ink aria-pressed:text-bg aria-[current=page]:bg-ink aria-[current=page]:text-bg';
