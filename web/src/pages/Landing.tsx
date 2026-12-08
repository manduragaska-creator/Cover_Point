import { Navbar } from '../components/landing/Navbar';
import { Hero } from '../components/landing/Hero';
import { UseCases, Showcase, Features, Testimonials, Pricing, FinalCTA } from '../components/landing/Sections';
import { MegaMarquee, LogoMarquee } from '../components/landing/MegaMarquee';
import { Footer } from '../components/landing/Footer';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <LogoMarquee />
        <UseCases />
        <Showcase />
        <Features />
        <Testimonials />
        <Pricing />
        <FinalCTA />
        <MegaMarquee />
      </main>
      <Footer />
    </div>
  );
}
