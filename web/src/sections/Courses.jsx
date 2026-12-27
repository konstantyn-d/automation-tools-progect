import { Link } from 'react-router-dom'
import Chapter from '../components/Chapter.jsx'
import CourseTile from '../components/CourseTile.jsx'
import { COURSES, TOPICS } from '../data/courses.js'

export default function Courses() {
  return (
    <Chapter
      nr={1}
      id="courses"
      label="Most watched"
      title="Pick a course."
      hot="Lesson 1 is free."
      text="Each course is a row of short videos that build one thing from start to finish. Most people start with one of these six."
    >
      <div className="tiles tiles--three">
        {COURSES.slice(0, 6).map((course, i) => (
          <CourseTile key={course.slug} course={course} index={i} />
        ))}
      </div>
      <div className="topics">
        {TOPICS.map((t) => (
          <Link key={t.id} to={`/courses?topic=${t.id}`}>
            {t.label} <span>{COURSES.filter((c) => c.topic === t.id).length}</span>
          </Link>
        ))}
        <Link to="/courses" className="topics__all">
          All {COURSES.length} courses <span className="arrow">→</span>
        </Link>
      </div>
    </Chapter>
  )
}
