import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight, Sprout } from 'lucide-react';

const footerLink = 'inline-flex min-h-9 items-center gap-1.5 rounded-sm text-sm text-[#d4e2d5] underline-offset-4 hover:text-white hover:underline focus-visible:outline-[#c2dfa1]';

const sources = [
  { name: 'OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
  { name: 'Open-Meteo', href: 'https://open-meteo.com/' },
  { name: 'ISRIC SoilGrids', href: 'https://soilgrids.org/' },
];

export default function LandingFooter() {
  return (
    <footer className="relative isolate mt-auto overflow-hidden border-t-2 border-[#a8bf86] bg-[#142c21] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <img
          src={`${import.meta.env.BASE_URL}map-canopy.jpg`}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-right opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#142c21] via-[#142c21]/95 to-[#142c21]/70" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 py-9 sm:grid-cols-3 sm:py-11 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-x-10">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-[#c2dfa1]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#dce8cb] text-[#234837]">
                <Sprout size={21} aria-hidden="true" />
              </span>
              <span className="font-serif text-3xl font-semibold leading-none tracking-tight">EcoRevive</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#d4e2d5]">
              Plan planting sites, verify trees, and follow their health over time.
            </p>
          </div>

          <nav aria-labelledby="footer-explore-heading">
            <h2 id="footer-explore-heading" className="mb-1 text-sm font-bold">Explore</h2>
            <ul>
              <li><Link to="/map" className={footerLink}>Environmental map</Link></li>
              <li><a href="#plantation-lifecycle" className={footerLink}>Plantation lifecycle</a></li>
            </ul>
          </nav>

          <nav aria-labelledby="footer-account-heading">
            <h2 id="footer-account-heading" className="mb-1 text-sm font-bold">Account</h2>
            <ul>
              <li><Link to="/login" className={footerLink}>Sign in</Link></li>
              <li><Link to="/register" className={footerLink}>Create an account</Link></li>
            </ul>
          </nav>

          <nav aria-labelledby="footer-data-heading">
            <h2 id="footer-data-heading" className="mb-1 text-sm font-bold">Data sources</h2>
            <ul>
              {sources.map(({ name, href }) => (
                <li key={href}>
                  <a href={href} className={footerLink}>
                    {name}<ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-5 border-t border-white/20 py-2.5">
          <p className="text-xs text-[#d4e2d5]">&copy; {new Date().getFullYear()} EcoRevive</p>
          <a href="#page-top" className={`${footerLink} min-h-11 font-semibold`}>
            Back to top <ArrowUp size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
