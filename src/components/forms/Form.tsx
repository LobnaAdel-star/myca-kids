'use client';

import * as React from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Input,
  Label,
  PhoneInput,
  Progress,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@/components/ui';
import { trackLead } from '@/lib/analytics';
import { isApiError } from '@/lib/api';
import { getPublicForm, submitPublicForm, type SubmitResult } from '@/lib/api/forms';
import { clientHttp } from '@/lib/api/http';
import { cn } from '@/lib/utils/cn';
import { sanitizeBasicHtml } from '@/lib/utils/safe-html';
import { safeClientActions, type SafeClientAction } from './actions';
import { FORM_COPY, FORM_SPAM_BLOCKED, rateLimitedMessage } from './messages';
import { collectMeta } from './meta';
import { isTokenExpired, submitBody } from './submit';
import { resolveDisplayMode, splitSteps, stepIndexOfField } from './steps';
import { Turnstile } from './turnstile';
import { validateValues } from './validation';
import type {
  FormDisplayOverride,
  FormField,
  FormFieldType,
  FormValue,
  FormValues,
  PublicForm,
} from './types';
import { withPrefill, type FormPrefill } from './prefill';
import { isBooleanField, isDisplayField, isFileField, isFileValue, isMultiValueField } from './types';

export interface FormProps {
  formId: number;
  displayMode?: FormDisplayOverride;
  onSubmitted?: () => void;
  /** Values the page already knows about the visitor, laid over the form's own defaults. */
  initialValues?: FormPrefill;
}

type Status =
  | 'idle'
  | 'loading_form'
  | 'ready'
  | 'submitting'
  | 'success'
  | 'validation_error'
  | 'rate_limited'
  | 'failed';

type Banner = { kind: 'danger' | 'warning'; message: string } | null;

const INPUT_TYPES: Partial<Record<FormFieldType, string>> = {
  text: 'text',
  email: 'email',
  number: 'number',
  url: 'url',
  date: 'date',
  time: 'time',
  datetime: 'datetime-local',
};

function strValue(value: FormValue): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

function normalizeDefault(field: FormField): FormValue {
  const d = field.default;
  if (d === null || d === undefined) {
    if (isBooleanField(field.type)) return false;
    if (isMultiValueField(field.type)) return [];
    return '';
  }
  if (isBooleanField(field.type)) {
    return d === true || d === 1 || d === '1' || d === 'true';
  }
  if (isMultiValueField(field.type)) {
    return Array.isArray(d) ? d.map(String) : [String(d)].filter(Boolean);
  }
  if (typeof d === 'number') return d;
  return String(d);
}

function defaultValues(fields: FormField[]): FormValues {
  const out: FormValues = {};
  for (const field of fields) {
    if (isDisplayField(field.type)) continue;
    out[field.id] = normalizeDefault(field);
  }
  return out;
}

function fieldSpanClass(field: FormField): string {
  const w = (field.width ?? '').trim().toLowerCase();
  if (w === 'half' || w === '50' || w === '50%' || w === '1/2') return 'sm:col-span-1';
  return 'sm:col-span-2';
}

function acceptFor(field: FormField): string | undefined {
  if (field.type === 'image') return 'image/*';
  const types = field.validation?.file_types;
  if (Array.isArray(types) && types.length > 0) return types.join(',');
  return undefined;
}

function collectData(fields: FormField[], values: FormValues): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const field of fields) {
    if (isDisplayField(field.type) || isFileField(field.type)) continue;
    const value = values[field.id];
    if (value === undefined || value === null) continue;
    data[field.id] = value;
  }
  return data;
}

function collectFiles(fields: FormField[], values: FormValues): Record<string, File> {
  const files: Record<string, File> = {};
  for (const field of fields) {
    if (!isFileField(field.type)) continue;
    const value = values[field.id];
    if (isFileValue(value)) files[field.id] = value;
  }
  return files;
}

function serverFieldErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isApiError(err) || !err.fieldErrors) return out;
  for (const [key, messages] of Object.entries(err.fieldErrors)) {
    if (messages.length > 0) out[key] = messages[0];
  }
  return out;
}

function triggerDownload(url: string, filename?: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  if (filename) anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

type SuccessView = { title?: string; message: string; html?: string; links: SafeClientAction[] };

function OpenUrlLink({ action }: { action: SafeClientAction }) {
  const target = action.target ?? '_blank';
  return (
    <Button asChild variant="outline">
      <a href={action.url} target={target} rel={target === '_blank' ? 'noopener noreferrer' : undefined}>
        {FORM_COPY.openLink}
      </a>
    </Button>
  );
}

function StepProgress({
  steps,
  activeIndex,
  style,
}: {
  steps: ReturnType<typeof splitSteps>;
  activeIndex: number;
  style: 'bar' | 'steps' | 'none';
}) {
  if (style === 'none') return null;
  const total = steps.length;
  const label = FORM_COPY.stepOf(activeIndex + 1, total);

  if (style === 'bar') {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Progress
          value={((activeIndex + 1) / total) * 100}
          aria-label={FORM_COPY.progressLabel}
          aria-valuetext={label}
        />
      </div>
    );
  }

  return (
    <ol aria-label={FORM_COPY.progressLabel} className="flex items-center gap-2">
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={index === activeIndex ? 'step' : undefined}
          className="flex min-w-0 flex-1 flex-col gap-1"
        >
          <span
            className={cn('h-1.5 rounded-full', index <= activeIndex ? 'bg-primary' : 'bg-surface-2')}
            aria-hidden="true"
          />
          <span
            className={cn(
              'truncate text-xs',
              index === activeIndex ? 'font-semibold text-foreground' : 'text-muted-foreground',
            )}
          >
            {step.heading?.label || FORM_COPY.stepOf(index + 1, total)}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Form({ formId, displayMode, onSubmitted, initialValues }: FormProps) {
  const [status, setStatus] = React.useState<Status>('idle');
  const [form, setForm] = React.useState<PublicForm | null>(null);
  const [values, setValues] = React.useState<FormValues>({});
  // Held once: the page hands the visitor's known values at mount, and reloading the form must not
  // resurrect them over what the visitor has since typed.
  const [prefill] = React.useState<FormPrefill | undefined>(initialValues);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [banner, setBanner] = React.useState<Banner>(null);
  const [successView, setSuccessView] = React.useState<SuccessView | null>(null);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null);
  const [stepIndex, setStepIndex] = React.useState(0);
  const honeypotRef = React.useRef('');
  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null);
  const stepFieldsRef = React.useRef<HTMLDivElement>(null);
  const stepChangedRef = React.useRef(false);

  const steps = React.useMemo(() => splitSteps(form?.fields ?? []), [form]);
  const multiStep =
    form !== null && resolveDisplayMode(form.settings.display.mode, displayMode, steps.length) === 'multi_step';
  const activeIndex = multiStep ? Math.min(stepIndex, steps.length - 1) : 0;
  const isLastStep = !multiStep || activeIndex === steps.length - 1;

  React.useEffect(() => {
    if (!stepChangedRef.current) return;
    stepChangedRef.current = false;
    if (stepHeadingRef.current) {
      stepHeadingRef.current.focus();
      return;
    }
    stepFieldsRef.current
      ?.querySelector<HTMLElement>('input:not([type="hidden"]):not([disabled]), select, textarea, button')
      ?.focus();
  }, [activeIndex]);

  const load = React.useCallback(async () => {
    try {
      const loaded = await getPublicForm(clientHttp, formId);
      setForm(loaded);
      setValues(withPrefill(defaultValues(loaded.fields), prefill));
      setFieldErrors({});
      setSuccessView(null);
      setTurnstileToken(null);
      setStepIndex(0);
      setStatus('ready');
    } catch (err) {
      setForm(null);
      setStatus('failed');
      const unavailable = isApiError(err) && err.kind === 'not_found';
      setBanner({
        kind: 'danger',
        message: unavailable ? FORM_COPY.formUnavailable : FORM_COPY.loadFailed,
      });
    }
  }, [formId, prefill]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  const setField = React.useCallback((id: string, value: FormValue) => {
    setValues((prev) => ({ ...prev, [id]: value }));
    setFieldErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setStatus((prev) => (prev === 'validation_error' || prev === 'rate_limited' || prev === 'failed' ? 'ready' : prev));
    setBanner(null);
  }, []);

  const runClientActions = React.useCallback((result: SubmitResult) => {
    const actions = safeClientActions(result.clientActions);
    const show = actions.find((action) => action.type === 'show_message');
    const html = sanitizeBasicHtml(actions.find((action) => action.type === 'show_html')?.html);
    setSuccessView({
      title: show?.title,
      message: show?.message || result.message || FORM_COPY.successFallback,
      html: html || undefined,
      links: actions.filter((action) => action.type === 'open_url' && action.url),
    });

    for (const action of actions) {
      if (action.type === 'download' && action.url) triggerDownload(action.url, action.filename);
    }

    const redirect = actions.find((action) => action.type === 'redirect');
    if (redirect?.url) {
      const url = redirect.url;
      if (redirect.delayMs) window.setTimeout(() => window.location.assign(url), redirect.delayMs);
      else window.location.assign(url);
    }
  }, []);

  const goNext = React.useCallback(() => {
    const step = steps[activeIndex];
    if (!step) return;
    const errors = validateValues(step.fields, values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setBanner({ kind: 'danger', message: FORM_COPY.validationFailed });
      setStatus('validation_error');
      window.setTimeout(() => document.getElementById(Object.keys(errors)[0])?.focus(), 0);
      return;
    }
    setBanner(null);
    setStatus('ready');
    stepChangedRef.current = true;
    setStepIndex(activeIndex + 1);
  }, [steps, activeIndex, values]);

  const goBack = React.useCallback(() => {
    setBanner(null);
    stepChangedRef.current = true;
    setStepIndex(Math.max(0, activeIndex - 1));
  }, [activeIndex]);

  const onSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!form || status === 'submitting') return;

      if (!isLastStep) {
        goNext();
        return;
      }

      const turnstile = form.settings.spamProtection.turnstile;
      const turnstileEnabled = turnstile.enabled && turnstile.siteKey !== '';
      if (turnstileEnabled && !turnstileToken) {
        setBanner({ kind: 'warning', message: FORM_COPY.turnstileRequired });
        return;
      }

      const errors = validateValues(form.fields, values);
      if (Object.keys(errors).length > 0) {
        const first = Object.keys(errors)[0];
        setFieldErrors(errors);
        setBanner({ kind: 'danger', message: FORM_COPY.validationFailed });
        setStatus('validation_error');
        if (multiStep) setStepIndex(stepIndexOfField(steps, first));
        window.setTimeout(() => document.getElementById(first)?.focus(), 0);
        return;
      }

      setStatus('submitting');
      setBanner(null);
      setFieldErrors({});

      const data = collectData(form.fields, values);
      const files = collectFiles(form.fields, values);
      const meta = collectMeta();
      const antiSpam: Record<string, string> = { honeypot: honeypotRef.current };
      if (turnstileEnabled && turnstileToken) antiSpam.turnstile_token = turnstileToken;

      const send = (token: string) =>
        submitPublicForm(clientHttp, formId, submitBody(token, data, files, meta, antiSpam));

      try {
        let result: SubmitResult;
        try {
          result = await send(form.formToken);
        } catch (err) {
          if (!isTokenExpired(err)) throw err;
          const refreshed = await getPublicForm(clientHttp, formId, form.formToken);
          setForm((current) => (current ? { ...current, formToken: refreshed.formToken } : current));
          result = await send(refreshed.formToken);
        }

        setSuccessView(null);
        setStatus('success');
        trackLead(formId, result.submissionId);
        runClientActions(result);
        onSubmitted?.();
      } catch (err) {
        if (isApiError(err)) {
          if (isTokenExpired(err)) {
            setBanner({ kind: 'warning', message: FORM_COPY.tokenExpired });
            setStatus('failed');
          } else if (err.code === FORM_SPAM_BLOCKED) {
            setBanner({ kind: 'danger', message: FORM_COPY.spamBlocked });
            setStatus('failed');
          } else if (err.kind === 'rate_limited') {
            setBanner({ kind: 'warning', message: rateLimitedMessage(err.retryAfter) });
            setStatus('rate_limited');
          } else if (err.kind === 'validation' || err.status === 422) {
            setFieldErrors(serverFieldErrors(err));
            setBanner({ kind: 'danger', message: FORM_COPY.validationFailed });
            setStatus('validation_error');
          } else {
            setBanner({ kind: 'danger', message: err.userMessage });
            setStatus('failed');
          }
        } else {
          setBanner({ kind: 'danger', message: FORM_COPY.submitFailed });
          setStatus('failed');
        }
      }
    },
    [form, formId, status, turnstileToken, values, runClientActions, onSubmitted, isLastStep, goNext, multiStep, steps],
  );

  if (status === 'idle' || status === 'loading_form') {
    return (
      <div className="flex items-center justify-center py-12" role="status" aria-live="polite">
        <Spinner />
      </div>
    );
  }

  if (!form) {
    return (
      <Alert variant="danger" title={FORM_COPY.formUnavailable}>
        <div className="flex flex-col items-start gap-3">
          <span>{banner?.message}</span>
          <Button
            variant="outline"
            onClick={() => {
              setStatus('loading_form');
              setBanner(null);
              void load();
            }}
          >
            {FORM_COPY.retry}
          </Button>
        </div>
      </Alert>
    );
  }

  if (status === 'success') {
    return (
      <Alert variant="success" title={successView?.title}>
        <div className="flex flex-col items-start gap-3">
          {successView?.html ? (
            <div
              className="max-w-none text-sm leading-relaxed [&_a]:underline [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5"
              dangerouslySetInnerHTML={{ __html: successView.html }}
            />
          ) : (
            <span>{successView?.message}</span>
          )}
          {successView?.links.map((action, index) => (
            <OpenUrlLink key={`${action.url}-${index}`} action={action} />
          ))}
        </div>
      </Alert>
    );
  }

  const turnstile = form.settings.spamProtection.turnstile;
  const turnstileEnabled = turnstile.enabled && turnstile.siteKey !== '';
  const submitLabel = form.settings.submitButton.label || FORM_COPY.submitLabel;
  const loadingLabel = form.settings.submitButton.loadingLabel || FORM_COPY.submittingLabel;
  const submitting = status === 'submitting';

  const renderControl = (field: FormField, value: FormValue, error: string | undefined): React.ReactNode => {
    const id = field.id;
    const ariaInvalid = error ? true : undefined;

    switch (field.type) {
      case 'textarea':
        return (
          <Textarea
            id={id}
            value={strValue(value)}
            onChange={(e) => setField(id, e.target.value)}
            placeholder={field.placeholder}
            readOnly={field.readonly}
            disabled={submitting}
            aria-invalid={ariaInvalid}
          />
        );
      case 'select':
        return (
          <Select
            value={strValue(value) || undefined}
            onValueChange={(v) => setField(id, v)}
            disabled={submitting}
          >
            <SelectTrigger id={id} aria-invalid={ariaInvalid}>
              <SelectValue placeholder={field.placeholder || FORM_COPY.choosePlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {field.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case 'radio':
        return (
          <RadioGroup
            value={strValue(value)}
            onValueChange={(v) => setField(id, v)}
            disabled={submitting}
          >
            {field.options.map((option) => (
              <label key={option.value} className="flex items-center gap-2 text-sm text-foreground">
                <RadioGroupItem value={option.value} />
                <span>{option.label}</span>
              </label>
            ))}
          </RadioGroup>
        );
      case 'checkbox':
      case 'consent':
      case 'terms':
        return (
          <label className="flex cursor-pointer items-start gap-2 text-sm text-foreground">
            <Checkbox
              id={id}
              checked={value === true}
              onCheckedChange={(checked) => setField(id, checked === true)}
              disabled={submitting}
            />
            <span className="leading-5">{field.label}</span>
          </label>
        );
      case 'multi_select':
      case 'checkbox_group': {
        const list = Array.isArray(value) ? value : [];
        return (
          <div className="flex flex-col gap-2">
            {field.options.map((option) => {
              const checked = list.includes(option.value);
              return (
                <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(next) => {
                      const updated = next === true ? [...list, option.value] : list.filter((x) => x !== option.value);
                      setField(id, updated);
                    }}
                    disabled={submitting}
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        );
      }
      case 'phone':
        return (
          <PhoneInput
            id={id}
            value={strValue(value)}
            onChange={(v) => setField(id, v)}
            placeholder={field.placeholder}
          />
        );
      case 'file':
      case 'image':
        return (
          <Input
            id={id}
            type="file"
            accept={acceptFor(field)}
            disabled={submitting}
            aria-invalid={ariaInvalid}
            onChange={(e) => setField(id, e.target.files?.[0] ?? null)}
          />
        );
      default:
        return (
          <Input
            id={id}
            type={INPUT_TYPES[field.type] ?? 'text'}
            value={strValue(value)}
            onChange={(e) => setField(id, e.target.value)}
            placeholder={field.placeholder}
            readOnly={field.readonly}
            disabled={submitting}
            aria-invalid={ariaInvalid}
          />
        );
    }
  };

  const renderField = (field: FormField): React.ReactNode => {
    if (field.type === 'heading') {
      return <h3 className="sm:col-span-2 text-lg font-semibold text-foreground">{field.label}</h3>;
    }
    if (field.type === 'step') {
      return (
        <div className="flex flex-col gap-1 border-b border-border pb-2 sm:col-span-2">
          <h3 className="text-lg font-semibold text-foreground">{field.label}</h3>
          {field.description && <p className="text-sm text-muted-foreground">{field.description}</p>}
        </div>
      );
    }
    if (field.type === 'paragraph') {
      return (
        <p className="sm:col-span-2 text-sm leading-relaxed text-muted-foreground">
          {field.description ?? field.label}
        </p>
      );
    }
    if (field.type === 'divider') {
      return <hr className="sm:col-span-2 border-border" />;
    }

    const value = values[field.id];
    const error = fieldErrors[field.id];
    const control = renderControl(field, value, error);

    if (isBooleanField(field.type)) {
      return (
        <div className={`flex min-w-0 flex-col gap-2 ${fieldSpanClass(field)}`}>
          {control}
          {field.description && !error && (
            <p className="text-xs text-muted-foreground">{field.description}</p>
          )}
          {error && (
            <p role="alert" className="text-xs font-medium text-danger">
              {error}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className={`flex min-w-0 flex-col gap-2 ${fieldSpanClass(field)}`}>
        {field.label && (
          <Label htmlFor={field.id}>
            {field.label}
            {field.required && (
              <span className="text-danger" aria-hidden="true">
                {' '}
                *
              </span>
            )}
          </Label>
        )}
        {control}
        {field.description && !error && (
          <p className="text-xs text-muted-foreground">{field.description}</p>
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {banner && <Alert variant={banner.kind}>{banner.message}</Alert>}

      {form.fields
        .filter((field) => field.type === 'hidden')
        .map((field) => (
          <input key={field.id} type="hidden" value={strValue(values[field.id])} />
        ))}

      {multiStep && (
        <StepProgress steps={steps} activeIndex={activeIndex} style={form.settings.display.progress} />
      )}

      {multiStep && (steps[activeIndex].heading?.label || steps[activeIndex].heading?.description) && (
        <div className="flex flex-col gap-1">
          {steps[activeIndex].heading?.label && (
            <h3 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-semibold text-foreground outline-none">
              {steps[activeIndex].heading?.label}
            </h3>
          )}
          {steps[activeIndex].heading?.description && (
            <p className="text-sm text-muted-foreground">{steps[activeIndex].heading?.description}</p>
          )}
        </div>
      )}

      <div ref={stepFieldsRef} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {(multiStep ? steps[activeIndex].fields : form.fields)
          .filter((field) => field.type !== 'hidden')
          .map((field) => (
            <React.Fragment key={field.id}>{renderField(field)}</React.Fragment>
          ))}
      </div>

      {form.settings.spamProtection.honeypot && (
        <input
          type="text"
          name="_website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          onChange={(e) => {
            honeypotRef.current = e.target.value;
          }}
          className="absolute -start-[9999px] h-px w-px overflow-hidden"
        />
      )}

      {turnstileEnabled && (
        <Turnstile siteKey={turnstile.siteKey} onToken={setTurnstileToken} />
      )}

      <div className="mt-2 flex items-center gap-3">
        {multiStep && activeIndex > 0 && (
          <Button type="button" variant="outline" size="lg" disabled={submitting} onClick={goBack}>
            {form.settings.display.backLabel || FORM_COPY.back}
          </Button>
        )}
        {isLastStep ? (
          <Button type="submit" size="lg" block disabled={submitting} className="font-semibold">
            {submitting ? (
              <>
                <Spinner size="sm" className="text-current" /> {loadingLabel}
              </>
            ) : (
              submitLabel
            )}
          </Button>
        ) : (
          <Button type="button" size="lg" block className="font-semibold" onClick={goNext}>
            {steps[activeIndex].heading?.nextLabel || form.settings.display.nextLabel || FORM_COPY.next}
          </Button>
        )}
      </div>
    </form>
  );
}
