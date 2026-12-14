import Hero from '../components/landing/Hero.jsx';
import LanguageStrip from '../components/landing/LanguageStrip.jsx';
import Features from '../components/landing/Features.jsx';
import HowItWorks from '../components/landing/HowItWorks.jsx';
import TechStack from '../components/landing/TechStack.jsx';
import CallToAction from '../components/landing/CallToAction.jsx';

export default function LandingPage() {
  return (
    <>
      <Hero />
      <LanguageStrip />
      <Features />
      <HowItWorks />
      <TechStack />
      <CallToAction />
    </>
  );
}
