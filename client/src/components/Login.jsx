import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import authHero from '../assets/auth-hero.jpg';
import { authService, sessionService } from '../services';
import { setCredentials } from '../store/authSlice';
import {
  forgotOtpSchema,
  loginSchema,
  registerSchema,
  validateWithYup,
  verifyOtpSchema,
} from '../validations/schemas';

export default function Login({ initialMode = 'login' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [role, setRole] = useState('Instructor'); // 'Admin' | 'Instructor'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [testingOtp, setTestingOtp] = useState('');
  const [error, setError] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => sessionService.getPublicOverview(),
  });

  const hasAdmin = Boolean(overviewQuery.data?.stats?.hasAdmin);
  const effectiveRole = mode === 'register' && hasAdmin ? 'Instructor' : role;

  const authMutation = useMutation({
    mutationFn: ({ actionMode, payload }) =>
      actionMode === 'register'
        ? authService.register(payload)
        : actionMode === 'verify-otp'
          ? authService.verifyForgotOtp(payload)
          : authService.login(payload),
    onSuccess: (data) => {
      dispatch(setCredentials(data.user));
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
      navigate('/dashboard', { replace: true });
    },
    onError: (err) => {
      setError(
        err.message ||
          (mode === 'register' ? 'Failed to create account' : 'Authentication failed')
      );
    },
  });

  const sendOtpMutation = useMutation({
    mutationFn: (targetEmail) => authService.requestForgotOtp(targetEmail),
    onSuccess: (data) => {
      setOtpSent(true);
      setTestingOtp(data.otp || '');
      setOtp('');
      setError('');
    },
    onError: (err) => {
      setError(err.message || 'Failed to generate OTP');
    },
  });

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setOtpSent(false);
    setTestingOtp('');
    setOtp('');
    if (nextMode === 'register' || nextMode === 'login') {
      navigate(nextMode === 'register' ? '/register' : '/login', { replace: true });
    }
  }

  function switchRole(nextRole) {
    if (mode === 'register' && hasAdmin && nextRole === 'Admin') {
      return;
    }
    setRole(nextRole);
    setError('');
  }

  async function handleSendOtp(e) {
    if (e) e.preventDefault();
    setError('');

    const validation = await validateWithYup(forgotOtpSchema, { email });
    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    sendOtpMutation.mutate(validation.values.email);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'forgot') {
      if (!otpSent) {
        await handleSendOtp();
        return;
      }

      const validation = await validateWithYup(verifyOtpSchema, { email, otp });
      if (!validation.valid) {
        setError(validation.message);
        return;
      }

      authMutation.mutate({
        actionMode: 'verify-otp',
        payload: validation.values,
      });
      return;
    }

    if (mode === 'register') {
      const validation = await validateWithYup(registerSchema, {
        name,
        email,
        password,
        role: effectiveRole,
        specialization: effectiveRole === 'Instructor' ? specialization : '',
      });

      if (!validation.valid) {
        setError(validation.message);
        return;
      }

      authMutation.mutate({
        actionMode: 'register',
        payload: validation.values,
      });
      return;
    }

    const validation = await validateWithYup(loginSchema, { email, password });
    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    authMutation.mutate({
      actionMode: 'login',
      payload: {
        email: validation.values.email,
        password: validation.values.password,
      },
    });
  }

  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const busy = authMutation.isPending || sendOtpMutation.isPending;

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-hero-panel">
          <div className="auth-hero-copy">
            <span className="brand-pill">MERN Training Portal</span>
            <h1>Organize Training Sessions Effortlessly</h1>
            <p>
              Schedule workshops, assign expert instructors, enrol trainees, and
              track real-time session progress in one unified workspace.
            </p>
          </div>

          <div className="auth-hero-image-wrap">
            <img
              src={authHero}
              alt="Training session management portal illustration"
              className="auth-hero-image"
            />
          </div>

          <div className="auth-highlights">
            <span>Admin &amp; Instructor Roles</span>
            <span>Capacity Guards</span>
            <span>Live Status Tracking</span>
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="login-card">
            <div className="auth-card-top">
              <Link to="/" className="btn btn-outline btn-sm back-home-btn">
                &larr; Back to Home
              </Link>
            </div>

            <div className="login-header">
              <h2>
                {isForgot
                  ? 'Login with OTP'
                  : isRegister
                    ? 'Create your account'
                    : 'Welcome back'}
              </h2>
              <p>
                {isForgot
                  ? 'Testing Mode: Enter your email to get an instant OTP and sign in.'
                  : isRegister
                    ? hasAdmin
                      ? 'An Admin already exists. Register as an Instructor to continue.'
                      : 'Select your role and fill in your details to get started.'
                    : 'Sign in with your email and password to continue.'}
              </p>
            </div>

            {!isForgot && (
              <div className="role-tabs" role="tablist" aria-label="Select role">
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveRole === 'Admin'}
                  disabled={isRegister && hasAdmin}
                  title={
                    isRegister && hasAdmin
                      ? 'Only one Admin account is allowed'
                      : 'Admin'
                  }
                  className={`role-tab ${effectiveRole === 'Admin' ? 'active' : ''}`}
                  onClick={() => switchRole('Admin')}
                >
                  Admin {isRegister && hasAdmin ? '(Exists)' : ''}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveRole === 'Instructor'}
                  className={`role-tab ${effectiveRole === 'Instructor' ? 'active' : ''}`}
                  onClick={() => switchRole('Instructor')}
                >
                  Instructor
                </button>
              </div>
            )}

            {error && <div className="alert alert-error">{error}</div>}

            {isForgot && otpSent && testingOtp && (
              <div className="alert alert-info">
                Testing Mode OTP: <strong>{testingOtp}</strong>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-stack" noValidate>
              {isRegister && (
                <div className="form-group">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    placeholder={
                      effectiveRole === 'Admin'
                        ? 'e.g. Anjali Sharma'
                        : 'e.g. Rahul Verma'
                    }
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="auth-email">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={busy || (isForgot && otpSent)}
                  required
                />
              </div>

              {!isForgot && (
                <div className="form-group">
                  <div className="label-row">
                    <label htmlFor="auth-password">Password</label>
                    {!isRegister && (
                      <div className="forgot-wrap">
                        <button
                          type="button"
                          className="link-btn forgot-btn"
                          onClick={() => switchMode('forgot')}
                        >
                          Forgot Password?
                        </button>
                        <span className="forgot-tooltip" role="tooltip">
                          Testing Mode: Instant OTP login (no email/SMS needed)
                        </span>
                      </div>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    placeholder={
                      isRegister ? 'Minimum 6 characters' : 'Enter your password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
              )}

              {isForgot && otpSent && (
                <div className="form-group">
                  <div className="label-row">
                    <label htmlFor="auth-otp">Enter 6-Digit OTP</label>
                    <button
                      type="button"
                      className="link-btn"
                      disabled={busy}
                      onClick={() => handleSendOtp()}
                    >
                      {sendOtpMutation.isPending ? 'Resending...' : 'Resend OTP'}
                    </button>
                  </div>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
              )}

              {isRegister && effectiveRole === 'Instructor' && (
                <div className="form-group">
                  <label htmlFor="auth-specialization">
                    Specialization <span className="optional-label">(Optional)</span>
                  </label>
                  <input
                    id="auth-specialization"
                    type="text"
                    placeholder="e.g. MERN Stack, Cloud & DevOps"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    disabled={busy}
                  />
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                {busy
                  ? 'Please wait...'
                  : isForgot
                    ? otpSent
                      ? 'Verify OTP & Login'
                      : 'Send OTP'
                    : isRegister
                      ? `Sign Up as ${effectiveRole}`
                      : 'Sign In'}
              </button>
            </form>

            <div className="auth-switch-footer">
              {isForgot ? (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => switchMode('login')}
                >
                  &larr; Back to Sign In
                </button>
              ) : isRegister ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchMode('login')}
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchMode('register')}
                  >
                    Register Account
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
