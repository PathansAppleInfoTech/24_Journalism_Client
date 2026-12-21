import { useState } from 'react';

import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';

import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';

const LOGO_SRC = '/logo.webp';

const ERROR_DETAILS = {
  ADMIN_NOT_FOUND: {
    title: 'Account not found',
    fallback: 'No administrator account exists with this email address.',
  },
  INCORRECT_PASSWORD: {
    title: 'Incorrect password',
    fallback: 'The password you entered is incorrect. Please try again.',
  },
  ADMIN_INACTIVE: {
    title: 'Account disabled',
    fallback: 'Your administrator account is disabled. Please contact the Super Administrator.',
  },
  MISSING_CREDENTIALS: {
    title: 'Missing credentials',
    fallback: 'Please enter your email address and password.',
  },
};

// Soft fill, no border line. Focus lifts to white with a gentle glow.
const fieldShell =
  'flex h-14 items-center gap-3 rounded-full bg-[#f1f2f5] pl-5 pr-3 text-[#8a909b] transition focus-within:bg-white focus-within:text-[#ce2638] focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]';

const fieldInput =
  'h-full min-w-0 flex-1 border-0 bg-transparent text-[14px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] focus:border-0 focus:outline-none focus:ring-0 disabled:opacity-60';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    login,
    isAuthenticated,
    loading: authLoading,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  const redirectTo =
    location.state?.from?.pathname || '/admin/dashboard';

  const dateline = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  const showError = (title, message) => {
    setAlert({ title, message });

    toast.error(message, {
      id: 'admin-login-error',
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setAlert(null);
    toast.dismiss('admin-login-error');

    const cleanEmail = email.trim().toLowerCase();

    // Required field validation.
    if (!cleanEmail || !password) {
      showError(
        'Missing credentials',
        'Please enter your email address and password.'
      );
      return;
    }

    // Email format validation.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      showError(
        'Invalid email address',
        'Please enter a valid email address.'
      );
      return;
    }

    setSubmitting(true);

    try {
      await login({
        email: cleanEmail,
        password,
      });

      toast.success('Welcome back! Login successful.', {
        id: 'admin-login-success',
      });

      navigate(redirectTo, { replace: true });

    } catch (error) {
      const code = error.response?.data?.code;
      const backendMessage = error.response?.data?.message;

      const details = ERROR_DETAILS[code];

      let title = details?.title || 'Sign-in failed';
      let message =
        backendMessage ||
        details?.fallback ||
        'Unable to sign in. Please try again.';

      // Handle network and server connection errors.
      if (!error.response) {
        title = 'Connection problem';
        message =
          'Unable to connect to the server. Please check your internet connection and try again.';
      }

      showError(title, message);

    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <main className="grid min-h-svh place-items-center bg-[#f4f5f7]">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            size={30}
            className="animate-spin text-[#ce2638]"
          />

          <p className="text-[13px] font-semibold text-[#737d89]">
            Checking administrator session…
          </p>
        </div>
      </main>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <main className="grid min-h-svh place-items-center bg-[#f4f5f7] px-4 py-8 font-sans text-[#16181d] sm:px-6 lg:py-10 max-lg:block max-lg:bg-white max-lg:p-0">

      <div className="mx-auto grid min-h-[680px] w-full max-w-[1120px] overflow-hidden rounded-[32px] bg-white shadow-[0_24px_80px_rgba(18,22,31,0.1),0_3px_10px_rgba(18,22,31,0.04)] lg:grid-cols-[1.05fr_0.95fr] max-lg:flex max-lg:min-h-svh max-lg:max-w-none max-lg:flex-col max-lg:rounded-none max-lg:shadow-none">

        {/* =====================================
            BRAND PANEL
        ===================================== */}

        <section className="relative flex min-w-0 flex-col justify-between overflow-hidden bg-[#14161b] p-10 text-white max-lg:px-6 max-lg:py-7 sm:max-lg:px-10">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-[170px] top-[210px] size-[400px] rounded-full border border-white/[0.07] max-lg:-right-24 max-lg:-top-40 max-lg:size-[280px]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-[110px] top-[270px] size-[280px] rounded-full border border-white/[0.05] max-lg:-right-12 max-lg:-top-[100px] max-lg:size-[170px]"
          />

          {/* LOGO */}
          <div className="relative z-10">
            <div className="inline-flex max-w-full items-center rounded-2xl bg-white px-4 py-3">
              <img
                src={LOGO_SRC}
                alt="24 Journalism"
                className="h-10 w-auto max-w-[210px] object-contain"
              />
            </div>
          </div>

          {/* HEADLINE */}
          <div className="relative z-10 max-w-[440px] py-12 max-lg:py-0 max-lg:pt-8">
            <span className="mb-6 block h-1 w-12 rounded-full bg-[#ce2638] max-lg:mb-4" />

            <h1 className="font-display text-[clamp(52px,6vw,78px)] font-bold leading-[0.95] tracking-[0.2px] text-white max-lg:text-[40px] max-sm:text-[34px]">
              Journalism starts with{' '}
              <span className="text-[#ff7b89]">access.</span>
            </h1>

            <p className="mt-6 max-w-[360px] text-[15px] leading-[1.8] text-white/65 max-lg:hidden">
              Your central workspace for managing stories,
              publishing news and keeping the newsroom moving.
            </p>

            <div className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-white/10 px-4 py-2.5 text-[12.5px] font-semibold text-white/80 max-lg:hidden">
              <ShieldCheck size={16} className="text-[#ff7b89]" />
              Authorized newsroom personnel only
            </div>
          </div>

          {/* DATELINE */}
          <div className="relative z-10 flex flex-col gap-1 text-[12px] font-semibold text-white/45 max-lg:hidden">
            <span>{dateline}</span>
            <span>Independent journalism. Clear perspective.</span>
          </div>
        </section>

        {/* =====================================
            SIGN-IN PANEL
        ===================================== */}

        <section className="flex min-w-0 flex-col justify-between bg-white px-12 pb-7 pt-8 max-lg:flex-1 max-lg:px-6 max-lg:pt-6 sm:max-lg:px-10">

          {/* TOP BAR */}
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#f1f2f5] px-4 text-[12.5px] font-bold text-[#626a76] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              <ArrowLeft size={15} />
              Back to website
            </Link>

            <span className="inline-flex items-center gap-2 text-[12px] font-bold text-[#8a909b]">
              <span className="size-1.5 rounded-full bg-[#ce2638]" />
              Admin access
            </span>
          </div>

          {/* FORM */}
          <div className="mx-auto my-10 w-full max-w-[400px]">

            <div className="mb-9">
              <h2 className="font-display text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d] max-sm:text-[40px]">
                Sign in
              </h2>

              <p className="mt-4 text-[14px] leading-[1.7] text-[#7d8491]">
                Enter your administrator credentials to open the
                24 Journalism dashboard.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-5"
            >

              {/* EMAIL */}
              <div className="flex flex-col gap-2.5">
                <label
                  htmlFor="admin-email"
                  className="text-[13px] font-bold text-[#343943]"
                >
                  Email address
                </label>

                <div className={fieldShell}>
                  <Mail size={18} className="shrink-0" aria-hidden="true" />

                  <input
                    id="admin-email"
                    type="email"
                    name="email"
                    placeholder="Enter your administrator email"
                    autoComplete="username"
                    autoFocus
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setAlert(null);
                    }}
                    disabled={submitting}
                    aria-invalid={Boolean(alert)}
                    aria-describedby={alert ? 'login-alert' : undefined}
                    className={fieldInput}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="flex flex-col gap-2.5">
                <label
                  htmlFor="admin-password"
                  className="text-[13px] font-bold text-[#343943]"
                >
                  Password
                </label>

                <div className={fieldShell}>
                  <LockKeyhole size={18} className="shrink-0" aria-hidden="true" />

                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setAlert(null);
                    }}
                    disabled={submitting}
                    aria-invalid={Boolean(alert)}
                    aria-describedby={alert ? 'login-alert' : undefined}
                    className={fieldInput}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="grid size-10 shrink-0 place-items-center rounded-full text-[#858e9a] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* INLINE ERROR ALERT */}
              {alert && (
                <div
                  id="login-alert"
                  role="alert"
                  aria-live="assertive"
                  className="flex items-start gap-3 rounded-2xl bg-[#fff4f5] px-4 py-3.5 text-[#b42332] ring-1 ring-[#f6d3d8]"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />

                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold">{alert.title}</p>

                    <p className="mt-0.5 text-[13px] leading-[1.6] text-[#8f414a]">
                      {alert.message}
                    </p>
                  </div>
                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex h-14 w-full items-center justify-center gap-3 rounded-full bg-[#ce2638] text-[14.5px] font-bold text-white shadow-[0_12px_28px_rgba(206,38,56,0.3)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in to dashboard
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

            </form>

            <div className="mt-7 flex items-center justify-center gap-2 text-[12.5px] font-semibold text-[#8a909b]">
              <ShieldCheck size={16} className="text-[#ce2638]" />
              Secure administrator access
            </div>

          </div>

          {/* FOOTER */}
          <div className="flex items-center justify-between gap-2 border-t border-[#eceef1] pt-5 text-[12px] font-semibold text-[#a3a9b4]">
            <span>© {new Date().getFullYear()} 24 Journalism</span>
            <span>Admin portal</span>
          </div>

        </section>

      </div>
    </main>
  );
}