/** Shared by Button.astro and React islands (ServicePipeline) so both stay visually identical. */
export const BUTTON_BASE =
  'inline-flex cursor-pointer items-center gap-2 border-[1.5px] border-ink px-[18px] py-[14px] font-mono text-sm leading-none font-bold no-underline transition-[transform,box-shadow,background-color,color] duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-accent hover:text-on-accent hover:shadow-hard active:translate-none active:shadow-none';

export const BUTTON_SOLID = 'bg-ink text-bg';
export const BUTTON_GHOST = 'bg-transparent text-ink';
