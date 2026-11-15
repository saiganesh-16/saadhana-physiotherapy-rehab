import Navbar from "./components/Navbar"
import Hero from "./components/Hero"
import About from "./components/About"
import Services from "./components/Services"
import Equipment from "./components/Equipment"
import Doctors from "./components/Doctors"
import HomeVisit from "./components/HomeVisit"
import Branches from "./components/Branches"
import Appointment from "./components/Appointment"
import Testimonials from "./components/Testimonials"
import Contact from "./components/Contact"
import Footer from "./components/Footer"


function PublicWebsite() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main>
        <Hero />

        <About />

        <Services />

        <Equipment />

        <Doctors />

        <HomeVisit />

        <Branches />

        <Appointment />

        <Testimonials />

        <Contact />

        <Footer />

        {/* Temporary sections */}


      </main>
    </div>
  )
}

export default PublicWebsite