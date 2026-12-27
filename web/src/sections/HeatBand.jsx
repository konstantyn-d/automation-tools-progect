import { Link } from 'react-router-dom'
import GlyphField from '../components/GlyphField.jsx'
import Reveal from '../components/Reveal.jsx'
import { COURSES, price } from '../data/site.js'

export default function HeatBand({ onNav }) {
  return (
    <section className="heat">
      <GlyphField kind="hall" cell={8} />
      <Reveal className="heat__copy">
        <h2 className="h-lg">One subscription opens all {COURSES.length} courses</h2>
        <p>And the two new lessons that come out every Tuesday and Friday. It never renews by itself.</p>
        <div className="heat__actions">
          <Link to="/order?product=yearly" className="key key--white">Get a year for {price('yearly')}</Link>
          <button className="key key--ghost" onClick={() => onNav('pricing')}>Compare the options</button>
        </div>
      </Reveal>
    </section>
  )
}
