import { Link } from 'react-router-dom'
import CourseFinder from '../components/CourseFinder.jsx'
import HeroLoop from '../components/HeroLoop.jsx'
import { PlayIcon } from '../components/icons.jsx'
import { COURSES } from '../data/courses.js'
import '../styles/hero.css'

export default function Hero() {
  return (
    <header className="hero" id="top">
      <div className="hero__grid" aria-hidden="true" />
      <HeroLoop />
      <div className="hero__copy">
        <Link className="hero__pill" to="/courses?sort=new">
          <b>New</b> Two new lessons every week <span className="arrow">→</span>
        </Link>
        <h1 className="h-xl">
          Learn to automate the work <em>nobody wants to do</em>
        </h1>
        <p className="hero__support">
          Short video courses on n8n, APIs, scripting and AI agents. Watch, build along, and have
          something working at the end of every lesson.
        </p>
        <div className="hero__actions">
          <Link className="key key--heat" to="/courses">
            Browse all {COURSES.length} courses <span className="arrow">→</span>
          </Link>
          <Link className="key key--soft" to="/courses/n8n-basics/1">
            <PlayIcon size={1.5} /> Watch a free lesson
          </Link>
        </div>
      </div>
      <CourseFinder />
    </header>
  )
}
