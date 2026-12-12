import { describe, expect, it } from 'vitest';
import { useTranslations } from '../i18n/utils';
import {
  JOB_IDS,
  applyEvent,
  buildAnnouncement,
  buildJobs,
  buildSummary,
  buildTimeline,
  completedRun,
  initialRun,
  parseContactBrief,
  parseContactNote,
  pickDefaultScale,
  runCommand,
  workflowName,
  type PipelineScale,
  type PipelineService,
} from './pipeline';

const service: PipelineService = {
  id: 'web',
  icon: '</>',
  name: 'Web & App',
  desc: 'Websites',
  stack: 'Astro / React + API',
  artifacts: 'A live website',
  example: 'Landing page',
};
const scale: PipelineScale = {
  id: 'm',
  label: 'Medium',
  hint: 'A web app',
  duration: '3-6 weeks',
  demos: 3,
  build: '2-4 weeks',
};
const t = useTranslations('en');
const jobs = buildJobs(service, scale, t);

describe('buildJobs', () => {
  it('builds the five jobs in order', () => {
    expect(jobs.map((job) => job.id)).toEqual([...JOB_IDS]);
  });

  it('puts the service and scale into the job text', () => {
    expect(jobs[0]?.lines.join(' ')).toContain('Web & App');
    expect(jobs[2]?.time).toBe('2-4 weeks');
    expect(jobs[2]?.lines.join(' ')).toContain('Astro / React + API');
    expect(jobs[3]?.time).toBe('×3');
    expect(jobs[3]?.lines.join(' ')).toContain('3');
    expect(jobs[4]?.lines.join(' ')).toContain('A live website');
  });

  it('is localised', () => {
    const vi = buildJobs(service, scale, useTranslations('vi'));
    expect(vi[0]?.name).toBe('trao-doi');
    expect(jobs[0]?.name).toBe('discuss');
  });

  it('never shows a price amount', () => {
    const text = jobs.flatMap((job) => [job.time, ...job.lines]).join(' ');
    expect(text).not.toMatch(/[$₫]|\bUSD\b|\bVND\b/);
  });
});

describe('helpers', () => {
  it('names the workflow and command after the service and scale', () => {
    expect(workflowName(service)).toBe('deliver-web');
    expect(runCommand(service, scale)).toBe('$ run deliver-web --scale=m');
  });

  it('summarises time, artifacts and example', () => {
    expect(buildSummary(service, scale)).toEqual({
      time: '3-6 weeks',
      artifacts: 'A live website',
      example: 'Landing page',
    });
    const text = buildAnnouncement(buildSummary(service, scale), t);
    expect(text).toContain('3-6 weeks');
    expect(text).toContain('A live website');
    expect(text).toContain('Landing page');
  });

  it('defaults to the medium scale, else the middle one', () => {
    expect(pickDefaultScale([{ id: 's' }, { id: 'm' }, { id: 'l' }])?.id).toBe('m');
    expect(pickDefaultScale([{ id: 'a' }, { id: 'b' }, { id: 'c' }])?.id).toBe('b');
    expect(pickDefaultScale([])).toBeUndefined();
  });
});

describe('run state machine', () => {
  const command = runCommand(service, scale);

  it('starts idle with every job pending', () => {
    expect(initialRun(5)).toEqual({
      phase: 'idle',
      statuses: ['pending', 'pending', 'pending', 'pending', 'pending'],
      log: [],
    });
  });

  it('moves a job pending, running, done without touching the others', () => {
    let state = applyEvent(initialRun(3), { type: 'begin', command });
    state = applyEvent(state, { type: 'start', job: 1, name: 'quote', note: '(1d)' });
    expect(state.statuses).toEqual(['pending', 'running', 'pending']);
    state = applyEvent(state, { type: 'end', job: 1, text: 'done' });
    expect(state.statuses).toEqual(['pending', 'done', 'pending']);
    expect(state.phase).toBe('running');
  });

  it('does not mutate the previous state', () => {
    const before = initialRun(2);
    applyEvent(before, { type: 'start', job: 0, name: 'x', note: '' });
    expect(before.statuses).toEqual(['pending', 'pending']);
  });

  it('builds a timeline that begins and finishes the run', () => {
    const timeline = buildTimeline(jobs, command, t);
    expect(timeline[0]?.event.type).toBe('begin');
    expect(timeline.at(-1)?.event.type).toBe('finish');
    const total = timeline.reduce((sum, { delay }) => sum + delay, 0);
    expect(total).toBeGreaterThan(3000);
  });

  it('completes with every job done and a log of command, jobs, lines and ok marks', () => {
    const state = completedRun(jobs, command, t);
    expect(state.phase).toBe('done');
    expect(state.statuses.every((status) => status === 'done')).toBe(true);
    expect(state.log[0]).toEqual({ kind: 'cmd', text: command });
    expect(state.log.filter((line) => line.kind === 'job')).toHaveLength(5);
    expect(state.log.filter((line) => line.kind === 'ok')).toHaveLength(5);
    expect(state.log.find((line) => line.kind === 'job')?.note).toBe('(1 session)');
  });
});

describe('parseContactBrief', () => {
  it('reads a valid brief', () => {
    expect(parseContactBrief('{"service":"web","scale":"m"}')).toEqual({
      service: 'web',
      scale: 'm',
    });
  });

  it('treats missing or malformed input as no brief', () => {
    expect(parseContactBrief(null)).toBeNull();
    expect(parseContactBrief('')).toBeNull();
    expect(parseContactBrief('not json')).toBeNull();
    expect(parseContactBrief('"web"')).toBeNull();
    expect(parseContactBrief('{"service":"web"}')).toBeNull();
    expect(parseContactBrief('{"service":1,"scale":"m"}')).toBeNull();
    expect(parseContactBrief('{"service":"","scale":"m"}')).toBeNull();
  });
});

describe('parseContactNote', () => {
  it('reads a message', () => {
    expect(parseContactNote('{"message":"Hi there"}')).toBe('Hi there');
  });

  it('treats missing, blank or malformed input as no note', () => {
    expect(parseContactNote(null)).toBeNull();
    expect(parseContactNote('')).toBeNull();
    expect(parseContactNote('not json')).toBeNull();
    expect(parseContactNote('"hi"')).toBeNull();
    expect(parseContactNote('{"service":"web","scale":"m"}')).toBeNull();
    expect(parseContactNote('{"message":"   "}')).toBeNull();
    expect(parseContactNote('{"message":5}')).toBeNull();
  });
});
