import { COURSES } from '../data/courses.js'

// Counted from the catalogue itself, so the numbers are always right.
function count() {
  const lessons = COURSES.reduce((sum, c) => sum + c.videos, 0)
  const hours = Math.round(COURSES.reduce((sum, c) => sum + c.seconds, 0) / 3600)
  return [
    [COURSES.length, 'courses', 'From a first workflow to AI agents'],
    [lessons, 'lessons', 'Four to eleven minutes each'],
    [hours, 'hours of video', 'With chapters and a transcript'],
    [COURSES.length, 'free lessons', 'Lesson 1 of every course'],
  ]
}

export default function Stats() {
  return (
    <section className="stats" aria-label="LoopCasts in numbers">
      <ul className="rail stats__row">
        {count().map(([value, unit, text]) => (
          <li key={unit}>
            <b>{value}</b>
            <span>{unit}</span>
            <small>{text}</small>
          </li>
        ))}
      </ul>
    </section>
  )
}
