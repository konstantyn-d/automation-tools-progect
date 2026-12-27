import { Link } from 'react-router-dom'
import Chapter from '../components/Chapter.jsx'
import { CheckIcon } from '../components/icons.jsx'
import { PLANS, showPrice } from '../data/site.js'

const ORDER = ['single', 'monthly', 'yearly', 'team']

export default function Pricing() {
  return (
    <Chapter
      nr={3}
      id="pricing"
      label="Pricing"
      title="Everything, or only"
      hot="the course you need."
      text="Prices without VAT. You get an invoice and pay by bank transfer."
    >
      <ul className="plans">
        {ORDER.map((id) => PLANS.find((p) => p.id === id)).map((p) => (
          <li key={p.id} className={`plan ${p.featured ? 'plan--on' : ''}`}>
            <h3>{p.name} {p.featured && <i className="chip chip--heat">Most chosen</i>}</h3>
            <p className="plan__blurb">{p.blurb}</p>
            <p className="plan__price"><b>{showPrice(p.price)}</b> {p.unit}</p>
            <Link to={`/order?product=${p.id}`} className={`key ${p.featured ? 'key--heat' : 'key--soft'}`}>
              {p.cta}
            </Link>
            <ul className="plan__list">
              {p.includes.map((line) => (
                <li key={line}><CheckIcon size={1.5} /> {line}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Chapter>
  )
}
