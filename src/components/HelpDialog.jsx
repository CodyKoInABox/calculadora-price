import { useEffect, useId, useRef } from 'react'
import { HELP_SECTIONS } from '../help'

export function HelpTrigger({ onClick }) {
  return (
    <button type="button" className="icon-btn help-trigger" aria-haspopup="dialog" aria-label="Ajuda" onClick={onClick}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.2-2.4 3.8" />
        <path d="M12 17h.01" />
      </svg>
      <span className="icon-btn-label">Ajuda</span>
    </button>
  )
}

export default function HelpDialog({ open, onClose }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="help-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={event => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <div className="help-inner">
        <header className="help-head">
          <div>
            <h2 id={titleId} className="panel-title">Como usar a calculadora</h2>
            <p className="panel-subtitle tight">Explicações de cada campo, modelo e resultado.</p>
          </div>
          <button type="button" className="btn-small" onClick={onClose}>Fechar</button>
        </header>

        <nav className="help-index" aria-label="Seções da ajuda">
          {HELP_SECTIONS.map(section => (
            <a
              key={section.id}
              href={`#help-${section.id}`}
              onClick={event => {
                event.preventDefault()
                dialogRef.current?.querySelector(`#help-${section.id}`)?.scrollIntoView({ block: 'start' })
              }}
            >
              {section.title}
            </a>
          ))}
        </nav>

        {HELP_SECTIONS.map(section => (
          <section key={section.id} id={`help-${section.id}`} className="help-section">
            <h3>{section.title}</h3>
            {section.intro && <p className="footnote help-intro">{section.intro}</p>}
            <dl className="help-items">
              {section.items.map(item => (
                <div key={item.term} className="help-item">
                  <dt>{item.term}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </dialog>
  )
}
