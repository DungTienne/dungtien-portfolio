import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslations, type Lang } from '../../i18n/utils';
import {
  CONTACT_BRIEF_KEY,
  CONTACT_PREFILL_EVENT,
  applyEvent,
  buildAnnouncement,
  buildJobs,
  buildSummary,
  buildTimeline,
  completedRun,
  initialRun,
  pickDefaultScale,
  runCommand,
  workflowName,
  type ContactBrief,
  type ContactNote,
  type LogLine,
  type PipelineScale,
  type PipelineService,
  type RunState,
} from '../../lib/pipeline';
import { BUTTON_BASE, BUTTON_SOLID } from '../ui/buttonClasses';
import './ServicePipeline.css';

declare global {
  interface WindowEventMap {
    /** Fired by "send this brief"; the contact form (part 10) listens and pre-fills itself. */
    contactprefill: CustomEvent<ContactBrief | ContactNote>;
  }
}

interface Props {
  lang: Lang;
  services: PipelineService[];
  scales: PipelineScale[];
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderLogLine(line: LogLine, index: number): ReactNode {
  switch (line.kind) {
    case 'cmd':
      return (
        <span key={index} className="sp-dim">
          {line.text + '\n'}
        </span>
      );
    case 'job':
      return (
        <span key={index}>
          {'\n'}
          <span className="sp-hl">▸ {line.text}</span> <span className="sp-dim">{line.note}</span>
          {'\n'}
        </span>
      );
    case 'line':
      return <span key={index}>{`  ${line.text}\n`}</span>;
    case 'ok':
      return (
        <span key={index}>
          {'  '}
          <span className="sp-ok">{line.text}</span>
          {'\n'}
        </span>
      );
  }
}

export default function ServicePipeline({ lang, services, scales }: Props) {
  const firstService = services[0];
  const defaultScale = pickDefaultScale(scales);
  if (!firstService || !defaultScale) return null;
  return (
    <Pipeline
      lang={lang}
      services={services}
      scales={scales}
      firstService={firstService}
      defaultScale={defaultScale}
    />
  );
}

interface PipelineProps extends Props {
  firstService: PipelineService;
  defaultScale: PipelineScale;
}

function Pipeline({ lang, services, scales, firstService, defaultScale }: PipelineProps) {
  const t = useMemo(() => useTranslations(lang), [lang]);
  const uid = useId();
  const [serviceId, setServiceId] = useState(firstService.id);
  const [scaleId, setScaleId] = useState(defaultScale.id);
  const service = services.find((item) => item.id === serviceId) ?? firstService;
  const scale = scales.find((item) => item.id === scaleId) ?? defaultScale;

  // The first render is the finished run, so the server HTML is complete and readable without JS.
  const [run, setRun] = useState<RunState>(() =>
    completedRun(
      buildJobs(firstService, defaultScale, t),
      runCommand(firstService, defaultScale),
      t,
    ),
  );
  const jobs = useMemo(() => buildJobs(service, scale, t), [service, scale, t]);
  const summary = buildSummary(service, scale);

  const timers = useRef<number[]>([]);
  const logRef = useRef<HTMLPreElement>(null);

  const stop = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  const start = useCallback(
    (nextService: PipelineService, nextScale: PipelineScale) => {
      stop();
      const nextJobs = buildJobs(nextService, nextScale, t);
      const command = runCommand(nextService, nextScale);
      if (prefersReducedMotion()) {
        setRun(completedRun(nextJobs, command, t));
        return;
      }
      setRun(initialRun(nextJobs.length));
      let elapsed = 0;
      for (const { delay, event } of buildTimeline(nextJobs, command, t)) {
        elapsed += delay;
        timers.current.push(
          window.setTimeout(() => setRun((prev) => applyEvent(prev, event)), elapsed),
        );
      }
    },
    [stop, t],
  );

  // `client:visible` hydrates the island when it scrolls into view, so mounting = first visible.
  useEffect(() => {
    start(firstService, defaultScale);
    return stop;
  }, [start, stop, firstService, defaultScale]);

  useEffect(() => {
    const log = logRef.current;
    if (log && run.phase === 'running') log.scrollTop = log.scrollHeight;
  }, [run.log.length, run.phase]);

  const chooseService = (next: PipelineService) => {
    setServiceId(next.id);
    start(next, scale);
  };

  const chooseScale = (next: PipelineScale) => {
    setScaleId(next.id);
    start(service, next);
  };

  // The link itself scrolls to #lien-he (smooth unless reduced motion, see global.css).
  const sendBrief = () => {
    const brief: ContactBrief = { service: service.id, scale: scale.id };
    try {
      sessionStorage.setItem(CONTACT_BRIEF_KEY, JSON.stringify(brief));
    } catch {
      // Storage can be blocked; the event below still reaches a form that is already mounted.
    }
    window.dispatchEvent(new CustomEvent(CONTACT_PREFILL_EVENT, { detail: brief }));
  };

  const done = run.phase === 'done';
  const hintId = `${uid}-hint`;

  return (
    <div className="sp-pipe">
      <form className="sp-cfg" onSubmit={(event) => event.preventDefault()}>
        <fieldset className="sp-fieldset">
          <legend className="sp-legend">
            <span className="sp-num" aria-hidden="true">
              1
            </span>
            {t('pipeline.step1')}
          </legend>
          <div className="sp-svc-opts">
            {services.map((item) => {
              const id = `${uid}-svc-${item.id}`;
              return (
                <div className="sp-svc-opt" key={item.id}>
                  <input
                    type="radio"
                    name={`${uid}-service`}
                    id={id}
                    value={item.id}
                    checked={item.id === service.id}
                    onChange={() => chooseService(item)}
                  />
                  <label htmlFor={id}>
                    <span className="sp-ic" aria-hidden="true">
                      {item.icon}
                    </span>
                    <b>{item.name}</b>
                    <small>{item.desc}</small>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="sp-fieldset" aria-describedby={hintId}>
          <legend className="sp-legend">
            <span className="sp-num" aria-hidden="true">
              2
            </span>
            {t('pipeline.step2')}
          </legend>
          <div className="sp-seg">
            {scales.map((item) => {
              const id = `${uid}-scale-${item.id}`;
              return [
                <input
                  key={`${item.id}-input`}
                  type="radio"
                  name={`${uid}-scale`}
                  id={id}
                  value={item.id}
                  checked={item.id === scale.id}
                  onChange={() => chooseScale(item)}
                />,
                <label key={`${item.id}-label`} htmlFor={id}>
                  {item.label}
                </label>,
              ];
            })}
          </div>
          <p className="sp-hint" id={hintId}>
            {scale.hint}
          </p>
        </fieldset>

        <button
          type="button"
          className={`${BUTTON_BASE} ${BUTTON_SOLID} sp-run`}
          onClick={() => start(service, scale)}
        >
          {t('pipeline.run')}
        </button>
      </form>

      <section className="sp-wf" aria-label={t('pipeline.workflowLabel')}>
        {/* Only the final summary is announced; the animated log would be far too chatty. */}
        <p className="sr-only" role="status" aria-live="polite">
          {done ? buildAnnouncement(summary, t) : ''}
        </p>
        <div className="sp-wf-head">
          <span className="sp-wf-file">
            .github/workflows/<b>{workflowName(service)}</b>.yml
          </span>
          <span className="sp-wf-status" data-phase={done ? 'done' : 'running'}>
            {done ? t('pipeline.status.done') : t('pipeline.status.running')}
          </span>
        </div>
        <ol className="sp-jobs" aria-label={t('pipeline.jobsLabel')}>
          {jobs.map((job, index) => {
            const status = run.statuses[index] ?? 'pending';
            return (
              <li className="sp-job" key={job.id} data-status={status}>
                <span className="sp-st" aria-hidden="true">
                  {status === 'done' ? '✓' : status === 'pending' ? '·' : ''}
                </span>
                <span className="sp-jn">
                  {job.name}
                  <span className="sr-only"> ({t(`pipeline.jobState.${status}`)})</span>
                </span>
                <span className="sp-jt">{job.time}</span>
              </li>
            );
          })}
        </ol>
        {/* Scrollable, so it is focusable for keyboard users; aria-live stays off (see above). */}
        <pre
          className="sp-log"
          ref={logRef}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          role="region"
          aria-label={t('pipeline.logLabel')}
        >
          {run.log.map(renderLogLine)}
        </pre>
        {done && (
          <div className="sp-foot">
            <dl className="sp-sums">
              <div>
                <dt>{t('pipeline.summary.time')}</dt>
                <dd>{summary.time}</dd>
              </div>
              <div>
                <dt>{t('pipeline.summary.artifacts')}</dt>
                <dd>{summary.artifacts}</dd>
              </div>
              <div>
                <dt>{t('pipeline.summary.example')}</dt>
                <dd>{summary.example}</dd>
              </div>
            </dl>
            <a href="#lien-he" className={`${BUTTON_BASE} sp-send`} onClick={sendBrief}>
              {t('pipeline.send')}
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
