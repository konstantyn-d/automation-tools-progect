import Hero from '../sections/Hero.jsx'
import Stats from '../sections/Stats.jsx'
import Courses from '../sections/Courses.jsx'
import HowItWorks from '../sections/HowItWorks.jsx'
import HeatBand from '../sections/HeatBand.jsx'
import Pricing from '../sections/Pricing.jsx'
import Faq from '../sections/Faq.jsx'
import Closing from '../sections/Closing.jsx'
import '../styles/landing.css'
import '../styles/catalog.css'

// The landing page is a list of sections, top to bottom.
export default function Landing({ onNav }) {
  return (
    <>
      <main>
        <Hero />
        <Stats />
        <Courses />
        <HowItWorks />
        <HeatBand onNav={onNav} />
        <Pricing />
        <Faq />
      </main>
      <Closing onNav={onNav} />
    </>
  )
}
