import { useEffect, useState } from 'react'
import Chapter from '../components/Chapter.jsx'
import Reveal from '../components/Reveal.jsx'
import { ChatIcon, CheckIcon, PlayIcon, SearchIcon } from '../components/icons.jsx'
import { COURSES, findCourse } from '../data/courses.js'
import { useInView } from '../lib/useInView.js'

// Four small, believable pieces of the site, one per benefit.
const example = (slug) => findCourse(slug) || COURSES[0]

function LessonMini() {
  const course = example('webhooks-from-zero')
  return (
    <div className="mini">
      <div className="mini__bar"><b>{course.title}</b><span>{course.videos} lessons</span></div>
      <ul className="mini__rows">
        {course.lessons.slice(0, 5).map((l) => (
          <li key={l.nr} className={l.nr === 2 ? 'is-on' : ''}>
            <span className="mono">{String(l.nr).padStart(2, '0')}</span>
            <span>{l.title}</span>
            <span className="mono">{l.time}</span>
          </li>
        ))}
      </ul>
      <div className="mini__float">
        <b>Comes with lesson 2</b>
        <span>Workflow <i className="chip">.json</i></span>
        <span>Sample data <i className="chip">.csv</i></span>
      </div>
    </div>
  )
}

const PROGRESS = [100, 100, 60, 0, 0]

function ProgressMini() {
  const course = example('n8n-error-handling')
  return (
    <div className="mini">
      <div className="mini__bar"><b>{course.title}</b><span>2 of {course.videos} watched</span></div>
      <ul className="mini__rows">
        {course.lessons.slice(0, 5).map((l, i) => (
          <li key={l.nr} className={i === 2 ? 'is-on' : ''}>
            <span className="mini__state">{PROGRESS[i] === 100 ? <CheckIcon size={1.5} /> : <PlayIcon size={1} />}</span>
            <span>{l.title}</span>
            <span className="mini__meter"><i style={{ width: `${PROGRESS[i]}%` }} /></span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const SEARCHES = [
  {
    query: 'retry setting',
    results: [
      ['04:12', 'n8n error handling', '…switch on Retry On Fail and set it to three tries…'],
      ['01:47', 'Idempotency and retries', '…a retry without a pause just hits the limit again…'],
    ],
  },
  {
    query: 'webhook signature',
    results: [
      ['03:05', 'Webhooks from zero', '…never trust a webhook until you checked its signature…'],
      ['06:48', 'Online payments with Stripe and Mollie', '…the signing secret lives in a credential, not in the node…'],
    ],
  },
]

// Types a query letter by letter, shows what was found, then moves on to the next one.
function SearchMini() {
  const [ref, active] = useInView({ threshold: 0.4 })
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState(0)
  const { query, results } = SEARCHES[index]

  useEffect(() => {
    if (!active) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(query.length)
      return undefined
    }
    const id =
      typed < query.length
        ? setTimeout(() => setTyped((n) => n + 1), 80)
        : setTimeout(() => {
            setIndex((i) => (i + 1) % SEARCHES.length)
            setTyped(0)
          }, 4200)
    return () => clearTimeout(id)
  }, [active, typed, query])

  return (
    <div className="mini" ref={ref} aria-hidden="true">
      <div className="mini__search"><SearchIcon /> <span>{query.slice(0, typed)}</span><i className="caret" /></div>
      <ul className={`mini__found ${typed >= query.length ? 'is-in' : ''}`}>
        {results.map(([time, course, quote]) => (
          <li key={course}>
            <span className="mono">{time}</span>
            <span><b>{course}</b>{quote}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function HelpMini() {
  return (
    <div className="mini mini--chat">
      <p><b>Ruben <span className="mono">Tuesday 21:14</span></b>My webhook works with the test URL, but nothing arrives on the production URL.</p>
      <p className="is-reply"><b>Lotte, teacher <span className="mono">Wednesday 09:30</span></b>The production URL only listens once the workflow is active. Lesson 3 shows it at 02:10.</p>
    </div>
  )
}

const CELLS = [
  { icon: PlayIcon, label: 'Lessons', lead: 'Short enough for a lunch break.', text: 'You watch, pause and build the same thing next to it. The files from the video are included.', Mini: LessonMini },
  { icon: CheckIcon, label: 'Progress', lead: 'Pick up where you stopped.', text: 'Your account remembers every lesson, and keeps your invoices and team seats in one place.', Mini: ProgressMini },
  { icon: SearchIcon, label: 'Search', lead: 'Find the exact minute.', text: 'Search in what was said, in every lesson. Subtitles come in English and Dutch.', Mini: SearchMini },
  { icon: ChatIcon, label: 'Help', lead: 'Stuck? A teacher answers.', text: 'Ask under any lesson. You hear back within a working day from the person who recorded it.', Mini: HelpMini },
]

export default function HowItWorks() {
  return (
    <Chapter
      nr={2}
      id="learn"
      label="How it works"
      title="Watch it once."
      hot="Build it yourself."
      text="Every lesson ends with something that runs on your own computer."
    >
      <div className="bench">
        {CELLS.map(({ icon: Icon, label, lead, text, Mini }) => (
          <Reveal key={label} className="bench__cell">
            <p className="bench__label"><Icon size={2} /> {label}</p>
            <h3><b>{lead}</b> {text}</h3>
            <Mini />
          </Reveal>
        ))}
      </div>
    </Chapter>
  )
}
