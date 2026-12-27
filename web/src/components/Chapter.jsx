import GlyphField from './GlyphField.jsx'
import Reveal from './Reveal.jsx'

const CHAPTERS = 4 // numbered chapters on the home page

// A numbered chapter: the small marker, a centred heading over glyph hills, then the content.
export default function Chapter({ nr, label, title, hot, text, id, children }) {
  return (
    <section className="chapter" id={id}>
      <div className="rail">
        <p className="chapter__mark">
          <span className="chapter__nr">
            [ <b>{String(nr).padStart(2, '0')}</b> / {String(CHAPTERS).padStart(2, '0')} ]
          </span>
          <span className="chapter__label">{label}</span>
        </p>
        <header className="chapter__head">
          <GlyphField kind="hills" />
          <Reveal>
            <h2 className="h-lg">
              {title} <em>{hot}</em>
            </h2>
            {text && <p className="chapter__text">{text}</p>}
          </Reveal>
        </header>
        {children}
      </div>
    </section>
  )
}
