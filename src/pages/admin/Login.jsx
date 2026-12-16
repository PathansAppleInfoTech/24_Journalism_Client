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
  KeyRound,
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
      <main className="grid min-h-svh place-items-center bg-[#f6f7f8]">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            size={30}
            className="animate-spin text-[#ce2638]"
          />

          <p className="text-xs font-medium text-[#737d89]">
            Checking administrator session...
          </p>
        </div>
      </main>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#f5f6f7] px-6 py-10 font-sans text-[#1b2028] max-[680px]:block max-[680px]:bg-white max-[680px]:p-0">

      {/* BACKGROUND DECORATION */}
      <div className="pointer-events-none absolute -bottom-[230px] -right-[160px] hidden size-[480px] rounded-full border border-[#ce2638]/10 md:block">
        <div className="absolute inset-[35px] rounded-full border border-[#ce2638]/10" />
        <div className="absolute inset-[75px] rounded-full border border-[#ce2638]/10" />
      </div>

      {/* MAIN LOGIN SHELL */}
      <div className="relative z-10 grid min-h-[650px] w-full max-w-[1080px] grid-cols-[0.92fr_1.08fr] overflow-hidden rounded-md border border-[#e9eaed] bg-white shadow-[0_20px_70px_rgba(20,25,32,0.07),0_3px_10px_rgba(20,25,32,0.025)] max-[900px]:grid-cols-[0.82fr_1.18fr] max-[680px]:flex max-[680px]:min-h-svh max-[680px]:flex-col max-[680px]:rounded-none max-[680px]:border-0 max-[680px]:shadow-none">

        {/* LEFT BRAND PANEL */}
        <section className="relative flex min-w-0 flex-col justify-between overflow-hidden bg-[#20242b] p-[42px] text-white max-[900px]:p-8 max-[680px]:min-h-[190px] max-[680px]:shrink-0 max-[680px]:px-[23px] max-[680px]:py-6 max-[380px]:min-h-[170px] max-[380px]:p-5">

          <div className="pointer-events-none absolute -right-[155px] top-[170px] size-[340px] rounded-full border border-white/[0.08] max-[680px]:-right-20 max-[680px]:-top-[140px]" />

          <div className="pointer-events-none absolute -right-[105px] top-[220px] size-[240px] rounded-full border border-white/[0.06] max-[680px]:-right-10 max-[680px]:-top-[100px]" />

          {/* BRAND LOGO */}
          <div className="relative z-10">
            <div className="inline-flex max-w-full items-center justify-center rounded-md bg-white px-3 py-2.5">
              <img
                src={LOGO_SRC}
                alt="24 Journalism"
                className="h-10 w-auto max-w-[210px] object-contain"
              />
            </div>
          </div>

          {/* SHOWCASE CONTENT */}
          <div className="relative z-10 my-[45px] mt-[55px] max-w-[390px] max-[680px]:my-0 max-[680px]:mt-6">

            <span className="inline-flex items-center gap-2 text-[9px] font-extrabold tracking-[0.16em] text-white/65 max-[680px]:text-[8px]">
              <span className="h-[2px] w-5 bg-[#ce2638]" />
              NEWSROOM MANAGEMENT
            </span>

            <h1 className="mt-6 font-display text-[clamp(45px,5vw,65px)] font-bold leading-[0.99] tracking-tight text-white max-[900px]:text-[52px] max-[680px]:mt-3 max-[680px]:text-[32px]">
              Journalism
              <br className="max-[680px]:hidden" />
              {' '}starts with
              <br className="max-[680px]:hidden" />
              {' '}
              <span className="text-[#ef6977]">
                access.
              </span>
            </h1>

            <p className="mt-[22px] max-w-[330px] text-xs leading-[1.9] text-white/65 max-[680px]:hidden">
              Your central workspace for managing stories,
              publishing news and keeping the newsroom moving.
            </p>

            <div className="mt-[31px] h-[2px] w-[45px] bg-[#ce2638] max-[680px]:hidden" />

            <div className="mt-[22px] flex items-center gap-2 text-[10px] font-semibold text-white/75 max-[680px]:hidden">
              <ShieldCheck size={17} className="text-[#ef6977]" />
              Authorized newsroom personnel only
            </div>
          </div>

          {/* SHOWCASE FOOTER */}
          <div className="relative z-10 flex flex-col gap-1 text-[8px] font-extrabold tracking-[0.17em] text-white/40 max-[680px]:hidden">
            <span>INDEPENDENT JOURNALISM.</span>
            <span>CLEAR PERSPECTIVE.</span>
          </div>

        </section>

        {/* RIGHT LOGIN PANEL */}
        <section className="flex min-w-0 flex-col justify-between bg-white px-12 py-[34px] pb-6 max-[900px]:px-8 max-[680px]:flex-1 max-[680px]:px-[23px] max-[680px]:py-5 max-[380px]:px-5">

          {/* TOP BAR */}
          <div className="flex items-center justify-between gap-3">

            <Link
              to="/"
              className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#777f8a] transition-colors hover:text-[#ce2638]"
            >
              <ArrowLeft size={15} />
              Back to Website
            </Link>

            <span className="inline-flex items-center gap-2 text-[8px] font-extrabold tracking-[0.12em] text-[#8b929c]">
              <span className="size-1.5 rounded-full bg-[#ce2638]" />
              ADMIN ACCESS
            </span>
          </div>

          {/* LOGIN CONTENT */}
          <div className="mx-auto my-[45px] w-full max-w-[390px] max-[680px]:my-8 max-[380px]:my-6">

            {/* LOGIN HEADING */}
            <div className="mb-[30px]">

              <div className="mb-[23px] grid size-[43px] place-items-center rounded bg-[#fff1f2] text-[#ce2638] ring-1 ring-[#ffe0e3] max-[680px]:mb-[19px] max-[680px]:size-[39px]">
                <KeyRound size={21} />
              </div>

              <span className="text-[9px] font-extrabold tracking-[0.13em] text-[#ce2638]">
                WELCOME TO THE NEWSROOM
              </span>

              <h2 className="mt-2.5 font-display text-4xl font-bold leading-[1.1] tracking-tight text-[#1b2028] max-[680px]:text-[32px] max-[380px]:text-[29px]">
                Sign in to continue.
              </h2>

              <p className="mt-2.5 text-[11px] leading-[1.8] text-[#737d89]">
                Enter your administrator credentials to access
                the 24 Journalism dashboard.
              </p>

            </div>

            {/* LOGIN FORM */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-[19px] max-[680px]:gap-[17px]"
            >

              {/* EMAIL */}
              <div className="flex flex-col gap-2">

                <label
                  htmlFor="admin-email"
                  className="text-[10px] font-bold text-[#303743]"
                >
                  Email address
                </label>

                <div className="flex h-12 items-center gap-[11px] rounded-[3px] border border-[#e4e7eb] px-[13px] text-[#89919d] transition-all focus-within:border-[#ce2638] focus-within:ring-[3px] focus-within:ring-[#ce2638]/[0.07]">

                  <Mail size={17} className="shrink-0" />

                  <input
                    id="admin-email"
                    type="email"
                    name="email"
                    placeholder="admin@24journalism.com"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setAlert(null);
                    }}
                    disabled={submitting}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-[11px] text-[#1b2028] outline-none placeholder:text-[#a5abb4] focus:border-0 focus:outline-none focus:ring-0"
                  />

                </div>
              </div>

              {/* PASSWORD */}
              <div className="flex flex-col gap-2">

                <label
                  htmlFor="admin-password"
                  className="text-[10px] font-bold text-[#303743]"
                >
                  Password
                </label>

                <div className="flex h-12 items-center gap-[11px] rounded-[3px] border border-[#e4e7eb] px-[13px] text-[#89919d] transition-all focus-within:border-[#ce2638] focus-within:ring-[3px] focus-within:ring-[#ce2638]/[0.07]">

                  <LockKeyhole size={17} className="shrink-0" />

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
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-[11px] text-[#1b2028] outline-none placeholder:text-[#a5abb4] focus:border-0 focus:outline-none focus:ring-0"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="grid size-[30px] shrink-0 place-items-center text-[#858e9a] transition-colors hover:text-[#ce2638]"
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>

                </div>
              </div>

              {/* INLINE ERROR ALERT */}
              {alert && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="flex items-start gap-3 rounded-[3px] border border-[#ffdadd] bg-[#fff2f3] px-3 py-3 text-[#b51e30]"
                >
                  <AlertCircle
                    size={17}
                    className="mt-0.5 shrink-0"
                  />

                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold">
                      {alert.title}
                    </p>

                    <p className="mt-1 text-[10px] leading-[1.7]">
                      {alert.message}
                    </p>
                  </div>
                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex h-[49px] w-full items-center justify-center gap-3 rounded-[3px] border border-[#ce2638] bg-[#ce2638] text-[11px] font-extrabold tracking-wide text-white transition-all hover:-translate-y-px hover:border-[#aa192b] hover:bg-[#aa192b] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to dashboard
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

            </form>

            {/* SECURITY */}
            <div className="mt-6 flex items-center justify-center gap-2 text-[9px] font-semibold text-[#8b929c]">
              <ShieldCheck size={16} className="text-[#ce2638]" />
              Secure administrator access
            </div>

          </div>

          {/* FOOTER */}
          <div className="flex items-center justify-between gap-2 border-t border-[#eff0f2] pt-[17px] text-[8px] font-bold tracking-[0.09em] text-[#a0a6af]">
            <span>© {new Date().getFullYear()} 24 Journalism</span>
            <span>ADMIN PORTAL</span>
          </div>

        </section>

      </div>
    </main>
  );
}