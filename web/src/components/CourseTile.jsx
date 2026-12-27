import { Link } from 'react-router-dom'
import { topicLabel } from '../data/courses.js'
import { coursePrice, showPrice } from '../data/site.js'
import { highlight } from '../lib/search.jsx'

// A course in a ruled grid: number and topic, title, summary, price. No cover for now.
export default function CourseTile({ course, query = '', lesson = null, isNew = false, owned = false, index = 0 }) {
  return (
    <Link to={`/courses/${course.slug}`} className="tile" style={{ '--i': Math.min(index, 11) }}>
      <span className="tile__topic">
        <b>{course.nr}</b> {topicLabel(course.topic)}
        {isNew && <i className="chip chip--heat">New</i>}
      </span>
      <h3>{highlight(course.title, query)}</h3>
      {lesson ? (
        <p>
          Lesson {lesson.nr}: {highlight(lesson.title, query)}
        </p>
      ) : (
        <p>{course.summary}</p>
      )}
      <footer>
        <span>
          {course.level} · {course.videos} lessons · {course.duration}
        </span>
        <span className={`tile__price ${owned ? 'is-owned' : ''}`}>{owned ? 'In your account' : showPrice(coursePrice(course))}</span>
      </footer>
    </Link>
  )
}
