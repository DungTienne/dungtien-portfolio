import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SyntheticEvent,
} from 'react';
import { useTranslations, type Lang } from '../../i18n/utils';
import {
  buildBriefMessage,
  fieldErrorKey,
  firstInvalidField,
  isFormField,
  parseServerErrorCode,
  parseServerFieldErrors,
  type FormField,
} from '../../lib/contactForm';
import {
  CONTACT_NEEDS,
  validateContactFields,
  type ContactFields,
  type FieldErrors,
} from '../../lib/contactSchema';
import {
  CONTACT_BRIEF_KEY,
  CONTACT_PREFILL_EVENT,
  parseContactBrief,
  parseContactNote,
} from '../../lib/pipeline';
import { BUTTON_BASE, BUTTON_SOLID } from '../ui/buttonClasses';
import { loadTurnstile, type TurnstileApi } from './turnstileClient';
import './ContactForm.css';

interface Props {
  lang: Lang;
  /** Public Turnstile site key (`PUBLIC_TURNSTILE_SITE_KEY`); empty when not configured. */
  siteKey: string;
  /** Address shown in the no-JavaScript fallback. */
  email: string;
  services: { id: string; name: string }[];
  scales: { id: string; label: string }[];
}

type Phase = 'idle' | 'sending' | 'ok' | 'error';
type CaptchaState = 'loading' | 'ready' | 'unavailable';

const API_URL = '/api/contact';
const EMPTY_VALUES: ContactFields = { name: '', email: '', need: 'hire', message: '' };

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function currentTheme(): 'light' | 'dark' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export default function ContactForm({ lang, siteKey, email, services, scales }: Props) {
  const t = useMemo(() => useTranslations(lang), [lang]);
  const uid = useId();
  const [values, setValues] = useState<ContactFields>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [captcha, setCaptcha] = useState<CaptchaState>(siteKey ? 'loading' : 'unavailable');
  const [flying, setFlying] = useState(false);

  const inputs = useRef<Record<FormField, HTMLInputElement | HTMLTextAreaElement | null>>({
    name: null,
    email: null,
    message: null,
  });
  const honeypot = useRef<HTMLInputElement>(null);
  const captchaSlot = useRef<HTMLDivElement>(null);
  const captchaGroup = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const token = useRef<string | null>(null);

  // ---------- Turnstile ----------
  const renderWidget = useCallback(
    (api: TurnstileApi) => {
      const slot = captchaSlot.current;
      if (!slot) return;
      token.current = null;
      const id = api.render(slot, {
        sitekey: siteKey,
        theme: currentTheme(),
        language: lang,
        callback: (value) => {
          token.current = value;
          setErrors((prev) => ({ ...prev, turnstileToken: undefined }));
        },
        'expired-callback': () => {
          token.current = null;
        },
        'timeout-callback': () => {
          token.current = null;
        },
        'error-callback': () => {
          token.current = null;
          setCaptcha('unavailable');
        },
      });
      widget.current = { api, id };
      setCaptcha('ready');
    },
    [siteKey, lang],
  );

  const removeWidget = useCallback(() => {
    if (widget.current) {
      widget.current.api.remove(widget.current.id);
      widget.current = null;
    }
    token.current = null;
  }, []);

  // `client:visible` hydrates the island when the form scrolls into view, so this is "first visible".
  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;
    loadTurnstile().then(
      (api) => {
        if (!cancelled) renderWidget(api);
      },
      () => {
        if (!cancelled) setCaptcha('unavailable');
      },
    );
    // The widget cannot change theme in place, so draw it again when the site theme flips.
    const onTheme = () => {
      const api = widget.current?.api;
      if (!api) return;
      removeWidget();
      renderWidget(api);
    };
    window.addEventListener('themechange', onTheme);
    return () => {
      cancelled = true;
      window.removeEventListener('themechange', onTheme);
      removeWidget();
    };
  }, [siteKey, renderWidget, removeWidget]);

  /** A token works once, so every attempt that reaches the server needs a fresh one. */
  const resetCaptcha = () => {
    token.current = null;
    if (widget.current) widget.current.api.reset(widget.current.id);
  };

  // ---------- pre-fill from the service pipeline ----------
  useEffect(() => {
    const apply = (raw: string | null | undefined) => {
      // A ready-made note (DevTools console) wins over a service/scale brief.
      const brief = parseContactBrief(raw);
      const message =
        parseContactNote(raw) ?? (brief ? buildBriefMessage(brief, services, scales, t) : null);
      if (message === null) return;
      // Keep anything the visitor already typed; only an empty message gets the template.
      setValues((prev) => ({
        ...prev,
        need: 'hire',
        message: prev.message.trim() ? prev.message : message,
      }));
    };
    const consume = () => {
      try {
        const raw = sessionStorage.getItem(CONTACT_BRIEF_KEY);
        sessionStorage.removeItem(CONTACT_BRIEF_KEY);
        apply(raw);
      } catch {
        // Storage can be blocked; the event path below still works.
      }
    };
    consume();
    const onPrefill = (event: CustomEvent) => {
      try {
        sessionStorage.removeItem(CONTACT_BRIEF_KEY);
      } catch {
        // See above.
      }
      apply(JSON.stringify(event.detail));
    };
    window.addEventListener(CONTACT_PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(CONTACT_PREFILL_EVENT, onPrefill);
  }, [services, scales, t]);

  // ---------- fields ----------
  const setField =
    (field: keyof ContactFields) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setValues((prev) => ({ ...prev, [field]: value }));
      // Once a field shows an error, re-check while typing so the message goes away as soon as it is fixed.
      if (isFormField(field) && errors[field]) {
        const next = validateContactFields({ ...values, [field]: value })[field];
        setErrors((prev) => ({ ...prev, [field]: next }));
      }
    };

  const checkOnBlur = (field: FormField) => () => {
    // An untouched, empty field stays quiet; the submit button reports it later.
    if (!values[field].trim() && !errors[field]) return;
    setErrors((prev) => ({ ...prev, [field]: validateContactFields(values)[field] }));
  };

  const chooseNeed = (need: ContactFields['need']) => setValues((prev) => ({ ...prev, need }));

  const focusFirstInvalid = (found: FieldErrors) => {
    const field = firstInvalidField(found);
    if (field) inputs.current[field]?.focus();
    else if (found.turnstileToken) captchaGroup.current?.focus();
  };

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase === 'sending') return;

    const found: FieldErrors = validateContactFields(values);
    if (!token.current) found.turnstileToken = 'required';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setPhase('idle');
      focusFirstInvalid(found);
      return;
    }

    setPhase('sending');
    let response: Response;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...values,
          lang,
          turnstileToken: token.current,
          website: honeypot.current?.value ?? '',
        }),
      });
    } catch {
      resetCaptcha();
      setPhase('error');
      return;
    }

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      // A non-JSON reply is treated as a generic server error below.
    }
    resetCaptcha();

    if (response.ok) {
      setValues(EMPTY_VALUES);
      setErrors({});
      setPhase('ok');
      if (!prefersReducedMotion()) setFlying(true);
      return;
    }

    const code = parseServerErrorCode(payload);
    if (response.status === 403 && code === 'CAPTCHA_FAILED') {
      setErrors({ turnstileToken: 'invalid' });
      setPhase('idle');
      captchaGroup.current?.focus();
      return;
    }
    if (response.status === 400 && code === 'VALIDATION_ERROR') {
      const serverErrors = parseServerFieldErrors(payload);
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        setPhase('idle');
        focusFirstInvalid(serverErrors);
        return;
      }
    }
    setPhase('error');
  };

  // ---------- render helpers ----------
  const textField = (field: FormField) => {
    const code = errors[field];
    const errorId = `${uid}-${field}-err`;
    return {
      id: `${uid}-${field}`,
      name: field,
      value: values[field],
      onChange: setField(field),
      onBlur: checkOnBlur(field),
      'aria-required': true as const,
      'aria-invalid': code ? (true as const) : undefined,
      'aria-describedby': code ? errorId : undefined,
    };
  };
  const errorText = (field: FormField) => {
    const code = errors[field];
    return code ? (
      <span className="cf-err" id={`${uid}-${field}-err`}>
        {t(fieldErrorKey(field, code))}
      </span>
    ) : null;
  };

  const sending = phase === 'sending';
  const captchaErrorId = `${uid}-captcha-err`;
  const captchaError = errors.turnstileToken;
  const captchaMessage = captchaError
    ? captcha === 'unavailable'
      ? t('contact.captchaUnavailable')
      : t('contact.captchaError')
    : null;

  return (
    <form
      className={flying ? 'cf-form cf-fly' : 'cf-form'}
      aria-label={t('contact.formLabel')}
      noValidate
      onSubmit={submit}
    >
      <div className="cf-two">
        <div className="cf-field">
          <label htmlFor={`${uid}-name`}>{t('contact.name')}</label>
          <input
            {...textField('name')}
            ref={(el) => {
              inputs.current.name = el;
            }}
            autoComplete="name"
            placeholder={t('contact.namePlaceholder')}
          />
          {errorText('name')}
        </div>
        <div className="cf-field">
          <label htmlFor={`${uid}-email`}>{t('contact.email')}</label>
          <input
            {...textField('email')}
            ref={(el) => {
              inputs.current.email = el;
            }}
            type="email"
            autoComplete="email"
            placeholder={t('contact.emailPlaceholder')}
          />
          {errorText('email')}
        </div>
      </div>

      <fieldset className="cf-fieldset">
        <legend className="cf-legend">{t('contact.need')}</legend>
        <div className="cf-seg">
          {CONTACT_NEEDS.map((need) => {
            const id = `${uid}-need-${need}`;
            return [
              <input
                key={`${need}-input`}
                type="radio"
                name={`${uid}-need`}
                id={id}
                value={need}
                checked={values.need === need}
                onChange={() => chooseNeed(need)}
              />,
              <label key={`${need}-label`} htmlFor={id}>
                {t(`contact.need.${need}`)}
              </label>,
            ];
          })}
        </div>
      </fieldset>

      <div className="cf-field">
        <label htmlFor={`${uid}-message`}>{t('contact.message')}</label>
        <textarea
          {...textField('message')}
          ref={(el) => {
            inputs.current.message = el;
          }}
          rows={5}
          placeholder={t('contact.messagePlaceholder')}
        />
        {errorText('message')}
      </div>

      {/* Honeypot: invisible to people and screen readers, tempting to bots (ADR-005). */}
      <div className="cf-hp" aria-hidden="true">
        <label>
          {t('contact.honeypot')}
          <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div
        className="cf-captcha"
        role="group"
        tabIndex={-1}
        ref={captchaGroup}
        aria-labelledby={`${uid}-captcha-label`}
        aria-describedby={captchaMessage ? captchaErrorId : undefined}
      >
        <span className="cf-captcha-label" id={`${uid}-captcha-label`}>
          {t('contact.captchaLabel')}
        </span>
        <div className="cf-captcha-slot" ref={captchaSlot} />
        {captcha === 'loading' && (
          <span className="cf-captcha-note">{t('contact.captchaLoading')}</span>
        )}
        {captcha === 'unavailable' && (
          <span className="cf-captcha-note">{t('contact.captchaUnavailable')}</span>
        )}
        {captchaMessage && (
          <span className="cf-err" id={captchaErrorId} role="alert">
            {captchaMessage}
          </span>
        )}
      </div>

      <div className="cf-foot">
        <button
          type="submit"
          className={`${BUTTON_BASE} ${BUTTON_SOLID} cf-send`}
          disabled={sending}
          aria-busy={sending}
        >
          {sending ? t('contact.sending') : t('contact.submit')}
        </button>
        <noscript>
          <p className="cf-noscript">{t('contact.noscript')}</p>
          <a href={`mailto:${email}`} className={`${BUTTON_BASE} ${BUTTON_SOLID}`}>
            {t('contact.mailto')}
          </a>
        </noscript>
        <p className="cf-status" data-phase={phase} role="status">
          {phase === 'ok'
            ? t('contact.success')
            : phase === 'error'
              ? t('contact.serverError')
              : ''}
        </p>
      </div>

      <svg
        className="cf-plane"
        viewBox="0 0 64 64"
        aria-hidden="true"
        onAnimationEnd={() => setFlying(false)}
      >
        <path
          d="M4 30 60 6 44 58 32 38Z"
          fill="var(--color-surface)"
          stroke="var(--color-ink)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M32 38 60 6" stroke="var(--color-ink)" strokeWidth="3" />
      </svg>
    </form>
  );
}
