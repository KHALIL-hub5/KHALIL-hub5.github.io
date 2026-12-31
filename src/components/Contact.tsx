import { ArrowUpRight, Copy, Github, Linkedin, Mail, Send } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { content } from '../data/content'
import { contactLimits, inquiryTypes, pagesOrigin, productionOrigin, validateContactFields } from '../data/contactForm'
import { Reveal } from './Reveal'
import { SectionHeading } from './SectionHeading'

export function Contact() {
  const [status, setStatus] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sendingRef.current) return
    const form = event.currentTarget
    const formData = Object.fromEntries(new FormData(form))
    const validated = validateContactFields(formData)
    if ('error' in validated) {
      setStatus(validated.error)
      document.getElementById(`contact-${validated.field}`)?.focus()
      return
    }

    sendingRef.current = true
    setSending(true)
    setStatus('Sending your message…')
    const endpoint = window.location.origin === pagesOrigin ? `${productionOrigin}/api/contact` : '/api/contact'
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...validated.value, _gotcha: formData._gotcha }),
        signal: AbortSignal.timeout(12000),
      })
      const result = await response.json()
      if (response.ok && result?.ok === true) {
        form.reset()
        setStatus('Thanks for getting in touch. Your message was submitted.')
      } else {
        setStatus(typeof result?.message === 'string' ? result.message : 'Your message could not be sent. Please try again.')
      }
    } catch {
      setStatus('We could not confirm your submission. Please try again or use the listed email address.')
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(content.contact.email)
      setCopyStatus('Email address copied.')
    } catch {
      setCopyStatus('Could not copy automatically. You can select and copy the address from the email link.')
    }
  }

  return (
    <section className="section-shell content-section contact-section" id="contact" tabIndex={-1} aria-labelledby="contact-heading">
      <Reveal className="contact-panel">
        <div className="contact-copy">
          <SectionHeading
            id="contact-heading"
            eyebrow={content.contactSection.eyebrow}
            title={content.contactSection.title}
            description={content.contactSection.description}
          />
          <form className="contact-form" id="contact-form" aria-labelledby="contact-heading" tabIndex={-1} onSubmit={handleSubmit} onInvalid={() => setStatus('Check the highlighted field before sending.')}>
            <fieldset className="contact-fields" disabled={sending}>
              <div className="contact-form-row">
                <div className="form-field">
                  <label htmlFor="contact-name">Full name</label>
                  <input id="contact-name" name="name" autoComplete="name" maxLength={contactLimits.name} required />
                </div>
                <div className="form-field">
                  <label htmlFor="contact-email">Email</label>
                  <input id="contact-email" name="email" type="email" autoComplete="email" maxLength={contactLimits.email} required />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="contact-inquiry">I’m reaching out about</label>
                <select id="contact-inquiry" name="inquiry" defaultValue="" required>
                  <option value="" disabled>Select a category</option>
                  {inquiryTypes.map((inquiry) => <option key={inquiry}>{inquiry}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="contact-message">Message</label>
                <textarea id="contact-message" name="message" rows={5} maxLength={contactLimits.message} required />
              </div>
              <input type="text" name="_gotcha" autoComplete="off" tabIndex={-1} hidden />
            </fieldset>
            <button className="button button-primary contact-submit" type="submit" aria-disabled={sending}>
              <Send size={16} aria-hidden="true" /> {sending ? 'Sending…' : content.contactSection.action} <ArrowUpRight size={16} aria-hidden="true" />
            </button>
            <p className="form-status" role="status">{status}</p>
          </form>
        </div>
        <div className="social-links" role="group" aria-label="Contact links">
          <div className="contact-email-card">
            <a href={content.contact.emailHref}>
              <Mail size={19} aria-hidden="true" />
              <span>{content.contactSection.emailLabel}<strong>{content.contact.email}</strong></span>
            </a>
            <button type="button" onClick={copyEmail} aria-label="Copy email address" title="Copy email address">
              <Copy size={17} aria-hidden="true" />
            </button>
          </div>
          <p className="form-status copy-status" role="status">{copyStatus}</p>
          <a href={content.contact.github} target="_blank" rel="noreferrer">
            <Github size={19} aria-hidden="true" /><span>{content.contactSection.githubLabel}</span><ArrowUpRight size={15} aria-hidden="true" />
          </a>
          {content.contact.linkedin.url && (
            <a href={content.contact.linkedin.url} target="_blank" rel="noreferrer">
              <Linkedin size={19} /><span>{content.contactSection.linkedinLabel}</span><ArrowUpRight size={15} />
            </a>
          )}
          {content.contact.upwork.url && (
            <a href={content.contact.upwork.url} target="_blank" rel="noreferrer">
              <ArrowUpRight size={19} /><span>{content.contactSection.upworkLabel}</span><ArrowUpRight size={15} />
            </a>
          )}
        </div>
        <span className="contact-watermark" aria-hidden="true">KD.</span>
      </Reveal>
    </section>
  )
}
