import { useEffect } from 'react';
import { Benefits } from '../components/benefits/Benefits.jsx';
import { CalculatorSection } from '../components/calculator/CalculatorSection.jsx';
import { Configurator } from '../components/configurator/Configurator.jsx';
import { Faq } from '../components/faq/Faq.jsx';
import { PitchGuide } from '../components/guide/PitchGuide.jsx';
import { Hero } from '../components/hero/Hero.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { Nav } from '../components/layout/Nav.jsx';
import { LocationSection } from '../components/location/LocationSection.jsx';
import { Showcase } from '../components/showcase/Showcase.jsx';
import { TechnicalData } from '../components/technical/TechnicalData.jsx';
import { Intro } from '../intro/Intro.jsx';

export function Home() {
  // tautan langsung ke satu bagian, misalnya .../#lokasi: halamannya sudah berada di sana saat animasi pembuka terangkat
  useEffect(() => {
    if (performance.getEntriesByType('navigation')[0]?.type === 'reload') return; // saat dimuat ulang, peramban mengembalikan letak terakhir
    document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }, []);

  return (
    <>
      <Intro />
      <Nav />
      <main>
        <Hero />
        <Benefits />
        <Showcase />
        <Configurator />
        <CalculatorSection />
        <TechnicalData />
        <PitchGuide />
        <LocationSection />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
