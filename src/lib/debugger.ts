/** Pure logic behind DebuggerIntro; kept free of Astro/DOM imports so Vitest can run it. */

export const MAX_VISIBLE_VARS = 6;

export interface DebuggerVar {
  name: string;
  value: string;
}

export interface VariableRow extends DebuggerVar {
  /** Introduced or changed by the current step; the pane flashes these rows. */
  isNew: boolean;
}

export interface CodeToken {
  text: string;
  kind: 'plain' | 'keyword' | 'type' | 'string';
}

/**
 * The Variables pane after running steps 0..stepIndex: each step adds or overwrites variables
 * (a rewritten variable keeps its original row), and only the `limit` most recent rows show.
 */
export function visibleVars(
  steps: readonly { vars: readonly DebuggerVar[] }[],
  stepIndex: number,
  limit = MAX_VISIBLE_VARS,
): VariableRow[] {
  const last = clampStep(stepIndex, steps.length);
  if (last < 0) return [];
  const merged = new Map<string, string>();
  for (const step of steps.slice(0, last + 1)) {
    for (const { name, value } of step.vars) merged.set(name, value);
  }
  const fresh = new Set(steps[last]?.vars.map((v) => v.name));
  return [...merged]
    .slice(-limit)
    .map(([name, value]) => ({ name, value, isNew: fresh.has(name) }));
}

/** Keeps a step index inside `0..count-1`; -1 when there are no steps. */
export function clampStep(step: number, count: number): number {
  if (count <= 0) return -1;
  return Math.max(0, Math.min(count - 1, Math.trunc(step)));
}

/** Scroll progress through the sticky section: 0 when its top is at the viewport top, 1 at the end. */
export function scrollProgress(top: number, sectionHeight: number, viewportHeight: number): number {
  const total = sectionHeight - viewportHeight;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, -top / total));
}

/** Maps progress (0..1) to the step shown; the last step owns the final slice, never an overflow. */
export function stepFromProgress(progress: number, count: number): number {
  if (count <= 0) return -1;
  const clamped = Math.max(0, Math.min(0.999, progress));
  return clampStep(Math.floor(clamped * count), count);
}

/** Replaces every `{name}` placeholder, so the owner edits the name only in profile.json. */
export function substituteName(text: string, name: string): string {
  return text.split('{name}').join(name);
}

/** Applies `substituteName` to the code tokens and variable values of a step. */
export function withName<T extends { code: readonly CodeToken[]; vars: readonly DebuggerVar[] }>(
  step: T,
  name: string,
): Omit<T, 'code' | 'vars'> & { code: CodeToken[]; vars: DebuggerVar[] } {
  return {
    ...step,
    code: step.code.map((token) => ({ ...token, text: substituteName(token.text, name) })),
    vars: step.vars.map((v) => ({ ...v, value: substituteName(v.value, name) })),
  };
}

/** Splits a caption around its highlight so the template can wrap the match in `<mark>`. */
export function splitHighlight(
  caption: string,
  highlight?: string,
): { before: string; match: string; after: string } {
  const at = highlight ? caption.indexOf(highlight) : -1;
  if (!highlight || at === -1) return { before: caption, match: '', after: '' };
  return {
    before: caption.slice(0, at),
    match: highlight,
    after: caption.slice(at + highlight.length),
  };
}

/** Toolbox keys: every group's items in file order, each name once. */
export function flattenSkills(groups: readonly { items: readonly string[] }[]): string[] {
  return [...new Set(groups.flatMap((group) => group.items))];
}
