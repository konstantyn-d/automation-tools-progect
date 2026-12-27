import { Link } from 'react-router-dom'
import GlyphField from '../components/GlyphField.jsx'
import '../styles/order.css'

// Shown when a page, course or lesson does not exist.
export default function ComingSoon({ label, title, text }) {
  return (
    <main className="soon">
      <GlyphField kind="hills" />
      <div className="soon__body">
        <p className="eyebrow">{label}</p>
        <h1 className="h-section">{title}</h1>
        <p className="lede">{text}</p>
        <Link to="/courses" className="key key--heat">
          See all courses <span className="arrow">→</span>
        </Link>
      </div>
    </main>
  )
}
