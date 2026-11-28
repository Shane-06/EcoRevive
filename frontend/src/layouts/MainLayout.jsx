import { Outlet, useMatch } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';
import Footer from '../components/navigation/Footer';
import LandingFooter from '../components/navigation/LandingFooter';

export default function MainLayout() {
  const isLandingPage = useMatch('/');
  const isMapPage = useMatch('/map');

  return (
    <div id="page-top" className={`min-h-screen bg-warm-100 text-charcoal-900 flex flex-col${isMapPage ? ' map-public-layout' : ''}`}>
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        <Outlet />
      </main>
      {isLandingPage ? <LandingFooter /> : <Footer />}
    </div>
  );
}
