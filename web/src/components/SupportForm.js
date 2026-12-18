'use client';

import { useEffect, useRef, useState } from 'react';
import { format } from '@/lib/i18n';

const KINDS = ['question', 'bug', 'feature', 'request'];
const ERRORS = { invalid: 'errInvalid', rateLimit: 'errRateLimit', captcha: 'errCaptcha', tooShort: 'errTooShort', email: 'errEmail', system: 'errSystem', files: 'errFiles', tooLarge: 'errFiles' };
// Same limits as the CMS: up to 5 files of 5 MB, images, PDF and text files.
const FILE_ACCEPT = '.png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.log,.csv,.json,.xml,.xlf,.xliff,.html';
const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const FORM_ID = 'support-form';

const filesTooLarge = (files) => files.length > MAX_FILES || files.some((f) => f.size > MAX_BYTES);

function Field({ name, label, hint, children, ...input }) {
  const props = { id: `support-${name}`, name, ...(hint && { 'aria-describedby': `support-${name}-hint` }) };
  return (
    <div className="field">
      <label className="field-label" htmlFor={props.id}>{label}</label>
      {children ? children(props) : <input {...props} {...input} />}
      {hint && <p className="hint" id={`support-${name}-hint`}>{hint}</p>}
    </div>
  );
}

/**
 * The support page: the topic (four cards), the form and what happens next (`aside`). Posts to
 * /api/support (which forwards to the CMS) and shows the reference. "A new plugin" asks only for the
 * system (typed, with the known ones suggested), an optional description and the email address.
 * `logos`: the platforms' logos by slug, drawn on the server.
 */
export default function SupportForm({ locale, t, platforms, logos, requestable = [], initialKind = 'question', initialPlatform, initialSystem = '', turnstileSiteKey, aside }) {
  const started = useRef(null);
  const captcha = useRef(null);
  const done = useRef(null);
  const [state, setState] = useState({ status: 'idle' });
  const [kind, setKind] = useState(initialKind);
  const [platform, setPlatform] = useState(platforms.some((p) => p.slug === initialPlatform) ? initialPlatform : '');
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const request = kind === 'request';

  useEffect(() => { started.current = Date.now(); }, []);
  useEffect(() => { if (state.status === 'sent') done.current?.focus(); }, [state.status]);

  // Cloudflare Turnstile, only when a site key is configured.
  useEffect(() => {
    if (!turnstileSiteKey || document.getElementById('cf-turnstile')) return;
    const script = document.createElement('script');
    script.id = 'cf-turnstile';
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    document.head.appendChild(script);
  }, [turnstileSiteKey]);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (request) {
      // A system from our list goes as that system, any other as the typed name.
      const name = String(form.get('requestedSystem')).trim();
      const known = requestable.find((p) => p.system.toLowerCase() === name.toLowerCase());
      form.set('platform', known ? known.slug : '');
      if (known) form.delete('requestedSystem');
    }
    const attachments = form.getAll('attachments').filter((f) => f && f.size > 0);
    form.delete('attachments');
    if (filesTooLarge(attachments)) {
      setState({ status: 'error', message: t.errFiles });
      return;
    }
    for (const f of attachments) form.append('attachments', f, f.name);
    form.set('locale', locale);
    form.set('elapsedMs', String(Date.now() - started.current));
    if (form.get('cf-turnstile-response')) form.set('turnstileToken', form.get('cf-turnstile-response'));
    form.delete('cf-turnstile-response');
    setState({ status: 'sending' });
    try {
      // Multipart, so screenshots and files go along.
      const res = await fetch('/api/support', { method: 'POST', body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error('failed'), { code: body.code });
      setState({ status: 'sent', reference: body.reference, issueUrl: body.issueUrl, request });
    } catch (error) {
      setState({ status: 'error', message: t[ERRORS[error.code]] || t.errUnavailable });
      if (window.turnstile && captcha.current) window.turnstile.reset(captcha.current);
    }
  }

  if (state.status === 'sent') {
    return (
      <section className="dark-panel support-hero" role="status">
        <h1 ref={done} tabIndex={-1}>{t.sentTitle}</h1>
        <p className="lede">{format(t, state.request ? 'requestSentText' : 'sentText', { ref: state.reference })}</p>
        {state.issueUrl && (
          <p className="btn-row center"><a className="btn btn-primary" href={state.issueUrl} target="_blank" rel="noopener">{t.sentIssue}</a></p>
        )}
      </section>
    );
  }

  return (
    <>
      <section className="dark-panel support-hero">
        <h1>{t.supportHeading}</h1>
        <p className="lede">{t.supportIntro}</p>
        <div className="kind-cards" role="radiogroup" aria-label={t.fKind}>
          {KINDS.map((k) => {
            const key = `kind${k[0].toUpperCase()}${k.slice(1)}`;
            return (
              <label key={k}>
                <input type="radio" form={FORM_ID} name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
                <b>{t[key]}</b>
                <span>{t[`${key}Text`]}</span>
              </label>
            );
          })}
        </div>
      </section>

      <div className="support-grid">
        <form className="support-form" id={FORM_ID} onSubmit={submit}>
          {request ? (
            <>
              <Field name="requestedSystem" label={t.fRequestSystem} placeholder={t.fRequestName} required minLength={2} maxLength={80}
                defaultValue={requestable.find((p) => p.slug === initialPlatform)?.system || initialSystem} list="support-systems" autoComplete="off" />
              <datalist id="support-systems">{requestable.map((p) => <option key={p.slug} value={p.system} />)}</datalist>
            </>
          ) : (
            <Field name="platform" label={t.fPlatform}>
              {(props) => (
                <div className="platform-field">
                  {logos[platform]}
                  <select {...props} value={platform} onChange={(e) => setPlatform(e.target.value)}>
                    {platforms.map((p) => <option key={p.slug} value={p.slug}>{p.system}</option>)}
                    <option value="">{t.fPlatformOther}</option>
                  </select>
                </div>
              )}
            </Field>
          )}

          {!request && <Field name="subject" label={t.fSubject} required minLength={5} maxLength={140} />}
          <Field name="message" label={request ? t.fRequestMessage : t.fMessage} hint={request ? t.fRequestMessageHelp : t.fMessageHelp}>
            {(props) => <textarea {...props} rows={5} maxLength={10000} {...(!request && { required: true, minLength: 20 })} />}
          </Field>
          <Field name="email" label={t.fEmail} hint={t.fEmailHelp} type="email" required maxLength={254} autoComplete="email" />

          <details className="support-details">
            <summary><span>{request ? t.supportDetailsRequest : t.supportDetails} <em>{t.optional}</em></span></summary>
            <div>
              {!request && (
                <div className="field-pair">
                  <Field name="systemVersion" label={t.fSystemVersion} maxLength={100} />
                  <Field name="pluginVersion" label={t.fPluginVersion} maxLength={100} />
                </div>
              )}
              <div className="field-pair">
                <Field name="name" label={t.fName} maxLength={120} autoComplete="name" />
                <Field name="company" label={t.fCompany} maxLength={120} autoComplete="organization" />
              </div>
              {!request && (
                <>
                  <div className="field">
                    <span className="field-label" id="support-files">{t.fAttachments}</span>
                    <label className={`drop-zone${dragging ? ' dragging' : ''}`} onDragEnter={() => setDragging(true)} onDragLeave={() => setDragging(false)} onDrop={() => setDragging(false)}>
                      <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></svg>
                      <input type="file" name="attachments" multiple accept={FILE_ACCEPT} aria-labelledby="support-files" aria-describedby="support-files-hint" onChange={(e) => setFiles([...e.target.files])} />
                      <span>{t.chooseFiles.split('**').map((part, i) => (i === 1 ? <b key={i}>{part}</b> : part))}</span>
                      <span className="hint" id="support-files-hint">{t.fAttachmentsHelp}</span>
                      <span className={filesTooLarge(files) ? 'form-error' : 'picked'} aria-live="polite">{filesTooLarge(files) ? t.errFiles : files.map((f) => f.name).join(', ')}</span>
                    </label>
                  </div>
                  <label className="check">
                    <input type="checkbox" name="attachmentsPublic" value="true" />
                    <span>{t.fAttachmentsPublic}</span>
                  </label>
                </>
              )}
            </div>
          </details>

          {/* Left empty by people; bots fill it in. */}
          <label className="visually-hidden" aria-hidden="true">
            Website <input name="website" tabIndex={-1} autoComplete="off" />
          </label>

          {/* On small screens "What happens next" comes after the button: say it before sending, too. */}
          <p className="support-note hint">{request ? t.requestNote : t.supportPublicNote}</p>

          {turnstileSiteKey && <div ref={captcha} className="cf-turnstile" data-sitekey={turnstileSiteKey} data-language={locale} />}

          {state.status === 'error' && <p className="form-error" role="alert">{state.message}</p>}

          <button className="btn btn-primary btn-small" type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? t.sending : t.send}</button>
        </form>
        {aside}
      </div>
    </>
  );
}
