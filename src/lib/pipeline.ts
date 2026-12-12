/** Pure logic behind ServicePipeline; free of DOM/React imports so Vitest can run it. */
import type { UiKey } from '../i18n/utils';

export type Translate = (key: UiKey, params?: Record<string, string | number>) => string;

export interface PipelineService {
  id: string;
  icon: string;
  name: string;
  desc: string;
  stack: string;
  artifacts: string;
  example: string;
}

export interface PipelineScale {
  id: string;
  label: string;
  hint: string;
  duration: string;
  demos: number;
  build: string;
}

export const JOB_IDS = ['discuss', 'quote', 'build', 'demo', 'handover'] as const;
export type JobId = (typeof JOB_IDS)[number];

export interface PipelineJob {
  id: JobId;
  /** Shown as the job name, like a CI job id. */
  name: string;
  /** Short time note under the name ("1 session", "2-4 weeks"). */
  time: string;
  lines: string[];
}

export interface PipelineSummary {
  time: string;
  artifacts: string;
  example: string;
}

/** Delay before each log line / before a job is marked done, in ms (as in the mockup). */
export const LINE_DELAY = 280;
export const JOB_END_DELAY = 300;

/** The scale preselected on load: "m" (medium), else the middle entry. */
export function pickDefaultScale<T extends { id: string }>(scales: readonly T[]): T | undefined {
  return scales.find((scale) => scale.id === 'm') ?? scales[Math.floor(scales.length / 2)];
}

export function workflowName(service: Pick<PipelineService, 'id'>): string {
  return `deliver-${service.id}`;
}

export function runCommand(
  service: Pick<PipelineService, 'id'>,
  scale: Pick<PipelineScale, 'id'>,
): string {
  return `$ run ${workflowName(service)} --scale=${scale.id}`;
}

export function buildJobs(
  service: PipelineService,
  scale: PipelineScale,
  t: Translate,
): PipelineJob[] {
  return [
    {
      id: 'discuss',
      name: t('pipeline.job.discuss'),
      time: t('pipeline.time.discuss'),
      lines: [t('pipeline.line.discuss1'), t('pipeline.line.discuss2', { service: service.name })],
    },
    {
      id: 'quote',
      name: t('pipeline.job.quote'),
      time: t('pipeline.time.quote'),
      lines: [t('pipeline.line.quote1'), t('pipeline.line.quote2')],
    },
    {
      id: 'build',
      name: t('pipeline.job.build'),
      time: scale.build,
      lines: [t('pipeline.line.build1', { stack: service.stack }), t('pipeline.line.build2')],
    },
    {
      id: 'demo',
      name: t('pipeline.job.demo'),
      time: t('pipeline.time.demo', { demos: scale.demos }),
      lines: [t('pipeline.line.demo1', { demos: scale.demos })],
    },
    {
      id: 'handover',
      name: t('pipeline.job.handover'),
      time: t('pipeline.time.handover'),
      lines: [
        t('pipeline.line.handover1', { artifacts: service.artifacts }),
        t('pipeline.line.handover2'),
      ],
    },
  ];
}

export function buildSummary(service: PipelineService, scale: PipelineScale): PipelineSummary {
  return { time: scale.duration, artifacts: service.artifacts, example: service.example };
}

/** One sentence for the screen-reader live region, spoken once when the run completes. */
export function buildAnnouncement(summary: PipelineSummary, t: Translate): string {
  return t('pipeline.announce', { ...summary });
}

// ---------- run state machine ----------

export type JobStatus = 'pending' | 'running' | 'done';
export type LogKind = 'cmd' | 'job' | 'line' | 'ok';

export interface LogLine {
  kind: LogKind;
  text: string;
  /** Dimmed suffix, used by `job` lines for the time note. */
  note?: string;
}

export interface RunState {
  phase: 'idle' | 'running' | 'done';
  statuses: JobStatus[];
  log: LogLine[];
}

export type RunEvent =
  | { type: 'begin'; command: string }
  | { type: 'start'; job: number; name: string; note: string }
  | { type: 'line'; text: string }
  | { type: 'end'; job: number; text: string }
  | { type: 'finish' };

export interface TimedEvent {
  /** Milliseconds to wait after the previous event. */
  delay: number;
  event: RunEvent;
}

export function initialRun(jobCount: number): RunState {
  return { phase: 'idle', statuses: Array.from({ length: jobCount }, () => 'pending'), log: [] };
}

function withStatus(statuses: JobStatus[], job: number, status: JobStatus): JobStatus[] {
  return statuses.map((current, index) => (index === job ? status : current));
}

export function applyEvent(state: RunState, event: RunEvent): RunState {
  switch (event.type) {
    case 'begin':
      return { ...state, phase: 'running', log: [{ kind: 'cmd', text: event.command }] };
    case 'start':
      return {
        ...state,
        statuses: withStatus(state.statuses, event.job, 'running'),
        log: [...state.log, { kind: 'job', text: event.name, note: event.note }],
      };
    case 'line':
      return { ...state, log: [...state.log, { kind: 'line', text: event.text }] };
    case 'end':
      return {
        ...state,
        statuses: withStatus(state.statuses, event.job, 'done'),
        log: [...state.log, { kind: 'ok', text: event.text }],
      };
    case 'finish':
      return { ...state, phase: 'done' };
  }
}

/** The whole run as timed events: begin, then per job start / lines / end, then finish. */
export function buildTimeline(
  jobs: readonly PipelineJob[],
  command: string,
  t: Translate,
): TimedEvent[] {
  const events: TimedEvent[] = [{ delay: 0, event: { type: 'begin', command } }];
  jobs.forEach((job, index) => {
    events.push({
      delay: 0,
      event: { type: 'start', job: index, name: job.name, note: `(${job.time})` },
    });
    for (const text of job.lines) events.push({ delay: LINE_DELAY, event: { type: 'line', text } });
    events.push({
      delay: JOB_END_DELAY,
      event: { type: 'end', job: index, text: t('pipeline.log.done') },
    });
  });
  events.push({ delay: 0, event: { type: 'finish' } });
  return events;
}

/** The state after the run has finished: what is shown before hydration and with reduced motion. */
export function completedRun(
  jobs: readonly PipelineJob[],
  command: string,
  t: Translate,
): RunState {
  return buildTimeline(jobs, command, t).reduce(
    (state, { event }) => applyEvent(state, event),
    initialRun(jobs.length),
  );
}

// ---------- hand-off to the contact form (part 10) ----------

export const CONTACT_BRIEF_KEY = 'contactBrief';
export const CONTACT_PREFILL_EVENT = 'contactprefill';

/** Ids of the chosen service and scale, as stored in sessionStorage and sent with the event. */
export interface ContactBrief {
  service: string;
  scale: string;
}

/** Reads a stored brief; anything malformed is treated as "no brief". */
export function parseContactBrief(raw: string | null | undefined): ContactBrief | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const service: unknown = Reflect.get(parsed, 'service');
  const scale: unknown = Reflect.get(parsed, 'scale');
  if (typeof service !== 'string' || typeof scale !== 'string' || !service || !scale) return null;
  return { service, scale };
}

/** A ready-made message (the DevTools console `tien.hire()`), as stored/sent in place of a brief. */
export interface ContactNote {
  message: string;
}

/** Reads a stored note; anything malformed (or blank) is treated as "no note". */
export function parseContactNote(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const message: unknown = Reflect.get(parsed, 'message');
  return typeof message === 'string' && message.trim() ? message : null;
}
