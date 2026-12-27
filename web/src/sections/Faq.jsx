import { useState } from 'react'
import Chapter from '../components/Chapter.jsx'
import { ChevronIcon } from '../components/icons.jsx'
import { FAQ, FAQ_GROUPS } from '../data/site.js'

export default function Faq() {
  const [open, setOpen] = useState(FAQ[0].q)
  return (
    <Chapter nr={4} id="faq" label="Questions" title="What people ask us" hot="before they start.">
      <div className="faq">
        {FAQ_GROUPS.map((group) => (
          <div key={group.id} className="faq__group">
            <h3>{group.label}</h3>
            <ul>
              {FAQ.filter((item) => item.group === group.id).map((item) => (
                <li key={item.q} className={open === item.q ? 'is-open' : ''}>
                  <button onClick={() => setOpen(open === item.q ? '' : item.q)} aria-expanded={open === item.q}>
                    <span>{item.q}</span>
                    <ChevronIcon />
                  </button>
                  <div className="faq__answer"><p>{item.a}</p></div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Chapter>
  )
}
