import type { Lang } from '../i18n/utils';
import type { Algorithm } from './maze';
import { formatCount } from './format';

/** Language dependent texts of the maze scene; serialised into `data-maze-labels`. */
export interface MazeLabels {
  algos: Record<Algorithm, string>;
  generating: string;
  /** Takes `{algo}`. */
  searching: string;
  /** Takes `{algo}`, `{visited}` and `{steps}`. */
  stat: string;
  noPath: string;
}

export interface StatPart {
  text: string;
  /** Numbers are emphasised in the stats line. */
  strong: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isMazeLabels(value: unknown): value is MazeLabels {
  if (!isRecord(value) || !isRecord(value.algos)) return false;
  const { algos } = value;
  return (
    typeof algos.bfs === 'string' &&
    typeof algos.dfs === 'string' &&
    typeof algos.astar === 'string' &&
    typeof value.generating === 'string' &&
    typeof value.searching === 'string' &&
    typeof value.stat === 'string' &&
    typeof value.noPath === 'string'
  );
}

/** Reads the `data-maze-labels` attribute; null when it is missing or has the wrong shape. */
export function parseMazeLabels(raw: string | null | undefined): MazeLabels | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isMazeLabels(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Fills the stats template and returns it in pieces, so the scene can wrap the numbers in `<b>`
 * through DOM nodes (no HTML string). Numbers are formatted for `lang`.
 */
export function formatMazeStat(
  template: string,
  values: { algo: string; visited: number; steps: number },
  lang: Lang,
): StatPart[] {
  const parts: StatPart[] = [];
  for (const token of template.split(/(\{\w+\})/)) {
    if (token === '') continue;
    if (token === '{algo}') parts.push({ text: values.algo, strong: false });
    else if (token === '{visited}')
      parts.push({ text: formatCount(values.visited, lang), strong: true });
    else if (token === '{steps}')
      parts.push({ text: formatCount(values.steps, lang), strong: true });
    else parts.push({ text: token, strong: false });
  }
  return parts;
}
