import { Link } from 'react-router-dom'
import GlyphField from '../components/GlyphField.jsx'
import Reveal from '../components/Reveal.jsx'
import { Wordmark } from '../components/Nav.jsx'
import { PlayIcon } from '../components/icons.jsx'
import { COURSES, TOPICS } from '../data/courses.js'

export default function Closing({ onNav }) {
  return (
    <footer className="closing">
      <section className="closing__call">
        <div className="hero__grid" aria-hidden="true" />
        <GlyphField kind="plumes" fps={14} />
        <Reveal className="closing__copy">
          <h2 className="h-md">Start with one lesson <em>tonight.</em></h2>
          <p>No account needed. Press play and see if the teacher and the pace suit you.</p>
          <div className="hero__actions">
            <Link to="/courses/n8n-basics/1" className="key key--heat"><PlayIcon size={1.5} /> Watch a free lesson</Link>
            <Link to="/courses" className="key key--soft">Browse the courses</Link>
          </div>
        </Reveal>
      </section>

      <div className="rail closing__dir">
        <div className="closing__brand">
          <Wordmark />
          <p>Video courses on automation, made above a bike shop in Ghent.</p>
        </div>
        <ul>
          <li>Courses</li>
          {TOPICS.slice(0, 4).map((t) => <li key={t.id}><Link to={`/courses?topic=${t.id}`}>{t.label}</Link></li>)}
          <li><Link to="/courses">All {COURSES.length} courses</Link></li>
        </ul>
        <ul>
          <li>LoopCasts</li>
          <li><button onClick={() => onNav('learn')}>How it works</button></li>
          <li><button onClick={() => onNav('pricing')}>Pricing</button></li>
          <li><button onClick={() => onNav('faq')}>Questions</button></li>
          <li><a href="mailto:support@loopcasts.example">support@loopcasts.example</a></li>
        </ul>
        <ul>
          <li>Account</li>
          <li><Link to="/login">Sign in</Link></li>
          <li><Link to="/account">My courses</Link></li>
          <li><Link to="/order">Order</Link></li>
          <li><Link to="/admin">Staff</Link></li>
        </ul>
      </div>
      <div className="closing__legal">
        <div className="rail">
          <span className="closing__status"><i /> Questions answered within a working day</span>
          <span>© 2026 LoopCasts BV · Your data stays in the EU</span>
        </div>
      </div>
    </footer>
  )
}
