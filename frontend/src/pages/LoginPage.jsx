import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ErrorAlert from '../components/common/ErrorAlert';
import { ArrowLeft, ArrowRight, HeartPulse, Loader2, LockKeyhole, Mail, MapPin, ShieldCheck, Sprout } from 'lucide-react';
import { ROLES } from '../utils/constants';
import { resolvePostLoginRedirect } from '../utils/navigation';

const fieldClass = 'w-full rounded-xl border border-[#d7e2d3] bg-[#f7f9f4] py-3.5 pl-11 pr-4 text-base text-[#193729] placeholder:text-charcoal-500 transition-colors hover:border-forest-300 focus:border-forest-700 focus:bg-white focus:outline-forest-700';

const signInRoles = [
  { role: ROLES.CONTRIBUTOR, label: 'Contributor', description: 'Submit plantings and track your impact.', Icon: Sprout, color: 'bg-[#e9efd8] text-[#375426]' },
  { role: ROLES.CARETAKER, label: 'Caretaker', description: 'Monitor tree health and log field visits.', Icon: HeartPulse, color: 'bg-[#deefe8] text-[#20554a]' },
  { role: ROLES.ADMIN, label: 'Admin', description: 'Review planting evidence and manage verifications.', Icon: ShieldCheck, color: 'bg-[#ece9d8] text-[#56502d]' },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const heading = useRef(null);
  const emailInput = useRef(null);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (selectedRole) emailInput.current?.focus();
  }, [selectedRole]);

  const changeRole = () => {
    setPassword('');
    setError(null);
    setSelectedRole(null);
    heading.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRole || submitting) return;
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const userData = await login({ email: email.trim(), password, role: selectedRole.role });
      const from = location.state?.from;
      const requestedRoute = from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : undefined;
      const targetRoute = resolvePostLoginRedirect(userData?.role, requestedRoute);
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col justify-center bg-[#f1f4eb] bg-[radial-gradient(ellipse_at_top_right,_#dce8d7,_#f5f6ef_65%)] px-4 py-5 text-[#193729] sm:px-8 sm:py-9">
      <div className="mx-auto w-full max-w-[68rem]">
        <header className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
          <Link to="/" aria-label="EcoRevive home" className="inline-flex shrink-0 items-center gap-2.5 rounded-lg">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#214b35] text-[#e2efcf]">
              <Sprout size={22} aria-hidden="true" />
            </span>
            <span className="font-serif text-2xl font-semibold leading-none tracking-tight sm:text-[1.7rem]">EcoRevive</span>
          </Link>
          <Link to="/map" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[#28533b] transition-colors hover:bg-[#e2ebd9] sm:px-3">
            <MapPin size={16} aria-hidden="true" /> Public map
          </Link>
        </header>

        <div className="overflow-hidden rounded-[1.4rem] border border-[#d7e2d3] bg-[#fffefa] shadow-[0_18px_60px_-34px_#1d3c2cbf] md:grid md:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)]">
          <div className="relative h-32 overflow-hidden bg-[#304b35] min-[370px]:h-40 sm:h-52 md:min-h-[35rem] md:h-full">
            <img
              src={`${import.meta.env.BASE_URL}sign-in-woodland.jpg`}
              alt=""
              decoding="sync"
              className="absolute inset-0 h-full w-full object-cover object-[center_39%] md:object-[center_56%]"
            />
          </div>

          <section aria-labelledby="sign-in-title" className="flex flex-col justify-center px-5 py-7 sm:px-10 sm:py-10 lg:px-[3.75rem] lg:py-12">
            <div className="mb-6 sm:mb-8">
              <h1 ref={heading} tabIndex={-1} id="sign-in-title" className="font-serif text-[clamp(2.25rem,4.4vw,3.25rem)] font-semibold leading-[1.04] tracking-tight">
                Sign In to EcoRevive
              </h1>
              {!selectedRole && <p className="mt-3 text-sm text-charcoal-600 sm:text-base">Choose your role to continue.</p>}
            </div>

            {selectedRole ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-[#d7e2d3] bg-[#f2f6ee] px-3 text-sm">
                  <p>Signing in as <strong>{selectedRole.label}</strong></p>
                  <button type="button" onClick={changeRole} disabled={submitting} className="flex min-h-11 items-center gap-1.5 rounded-lg font-semibold text-forest-800 underline-offset-4 hover:underline disabled:opacity-50">
                    <ArrowLeft size={15} aria-hidden="true" /> Change role
                  </button>
                </div>
                <ErrorAlert title="Sign-in failed" message={error} onDismiss={() => setError(null)} />
                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email Address</label>
                    <div className="relative">
                      <Mail size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-forest-700" />
                      <input
                        ref={emailInput}
                        id="email"
                        type="email"
                        required
                        autoComplete="username"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className="mb-2 block text-sm font-semibold">Password</label>
                    <div className="relative">
                      <LockKeyhole size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-forest-700" />
                      <input
                        id="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#214b35] px-5 text-sm font-bold text-white transition-colors hover:bg-[#163c29] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <><Loader2 size={17} aria-hidden="true" className="animate-spin" /> Signing In...</>
                    ) : (
                      <>Sign In <ArrowRight size={17} aria-hidden="true" /></>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <ul aria-label="Sign-in roles" className="space-y-3">
                {signInRoles.map(({ role, label, description, Icon, color }) => (
                  <li key={role}>
                    <button
                      type="button"
                      aria-labelledby={`sign-in-${role}`}
                      aria-describedby={`sign-in-${role}-description`}
                      onClick={() => setSelectedRole({ role, label })}
                      className="flex w-full items-center gap-3 rounded-xl border border-[#d7e2d3] bg-[#f7f9f4] p-3 text-left transition-colors hover:border-forest-400 hover:bg-forest-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:gap-4 sm:p-4"
                    >
                      <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${color}`}><Icon size={20} aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span id={`sign-in-${role}`} className="block text-base font-bold leading-snug">{label}</span>
                        <span id={`sign-in-${role}-description`} className="mt-0.5 block text-sm leading-snug text-charcoal-600">{description}</span>
                      </span>
                      <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-forest-700" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-6 border-t border-[#dce5d9] pt-4 text-sm text-charcoal-600 sm:mt-7">
              New to EcoRevive?{' '}
              <Link to="/register" className="font-bold text-[#28533b] underline decoration-forest-400 underline-offset-4 hover:decoration-forest-800">
                Create an account
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
