import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowIcon, SearchIcon } from './icons.jsx'
import { COURSES, TOPICS } from '../data/courses.js'
import { coursePrice, showPrice } from '../data/site.js'
import { highlight, matchCourse } from '../lib/search.jsx'

const SHORT = { apis: 'APIs', ai: 'AI', data: 'Data', ops: 'Reliability', business: 'Business' }

// The panel on the first screen: type or pick a topic, and the best three courses show at once.
export default function CourseFinder() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('')

  const found = useMemo(
    () =>
      COURSES.filter((c) => !topic || c.topic === topic)
        .map((course) => ({ course, hit: matchCourse(course, query) }))
        .filter((r) => r.hit)
        .sort((a, b) => b.hit.score - a.hit.score || b.course.students - a.course.students),
    [query, topic],
  )

  const search = new URLSearchParams()
  if (query.trim()) search.set('q', query.trim())
  if (topic) search.set('topic', topic)
  const target = `/courses${search.size ? `?${search}` : ''}`

  return (
    <form
      className="picker"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        navigate(target)
      }}
    >
      <div className="picker__field">
        <SearchIcon />
        <label className="sr-only" htmlFor="picker-search">What do you want to learn?</label>
        <input
          id="picker-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setTopic('') // typing searches everything, a topic can narrow it down again
          }}
          placeholder="What do you want to learn?"
          autoComplete="off"
        />
        <button className="key key--heat picker__go" aria-label="Show matching courses">
          <ArrowIcon />
        </button>
      </div>

      <div className="picker__topics" role="group" aria-label="Topic">
        {TOPICS.map((t) => (
          <button type="button" key={t.id} aria-pressed={topic === t.id} className={topic === t.id ? 'is-on' : ''} onClick={() => setTopic(topic === t.id ? '' : t.id)}>
            {SHORT[t.id] || t.label}
          </button>
        ))}
      </div>

      <ul className="picker__list">
        {found.slice(0, 3).map(({ course, hit }) => (
          <li key={course.slug}>
            <Link to={`/courses/${course.slug}`}>
              <span className="picker__text">
                <b>{highlight(course.title, query)}</b>
                <small>
                  {hit.lesson ? <>Lesson {hit.lesson.nr}: {highlight(hit.lesson.title, query)}</> : `${course.level} · ${course.videos} lessons · ${course.duration}`}
                </small>
              </span>
              <span className="picker__price">{showPrice(coursePrice(course))}</span>
            </Link>
          </li>
        ))}
        {found.length === 0 && <li className="picker__none">No course matches that. Try a shorter word.</li>}
      </ul>

      <Link to={target} className="picker__all">
        {found.length} {found.length === 1 ? 'course' : 'courses'} · first lesson free <span className="arrow">→</span>
      </Link>
    </form>
  )
}
