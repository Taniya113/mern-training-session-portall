import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import authHero from '../assets/auth-hero.jpg';
import { authService } from '../services';
import { setCredentials } from '../store/authSlice';
import { loginSchema, registerSchema, validateWithYup } from '../validations/schemas';

export default function Login({ initialMode = 'login' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [role, setRole] = useState('Admin'); // 'Admin' | 'Instructor'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [error, setError] = useState('');

  const authMutation = useMutation({
    mutationFn: ({ actionMode, payload }) =>
      actionMode === 'register'
        ? authService.register(payload)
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
          (mode === 'register' ? 'Failed to create account' : 'Failed to sign in')
      );
    },
  });

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    navigate(nextMode === 'register' ? '/register' : '/login', { replace: true });
  }

  function switchRole(nextRole) {
    setRole(nextRole);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      const validation = await validateWithYup(registerSchema, {
        name,
        email,
        password,
        role,
        specialization: role === 'Instructor' ? specialization : '',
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
              <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
              <p>
                {isRegister
                  ? 'Select your role and fill in your details to get started.'
                  : 'Sign in with your email and password to continue.'}
              </p>
            </div>

            <div className="role-tabs" role="tablist" aria-label="Select role">
              <button
                type="button"
                role="tab"
                aria-selected={role === 'Admin'}
                className={`role-tab ${role === 'Admin' ? 'active' : ''}`}
                onClick={() => switchRole('Admin')}
              >
                Admin
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'Instructor'}
                className={`role-tab ${role === 'Instructor' ? 'active' : ''}`}
                onClick={() => switchRole('Instructor')}
              >
                Instructor
              </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="form-stack" noValidate>
              {isRegister && (
                <div className="form-group">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    placeholder={
                      role === 'Admin' ? 'e.g. Anjali Sharma' : 'e.g. Rahul Verma'
                    }
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={authMutation.isPending}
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
                  disabled={authMutation.isPending}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  placeholder={
                    isRegister ? 'Minimum 6 characters' : 'Enter your password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authMutation.isPending}
                  required
                />
              </div>

              {isRegister && role === 'Instructor' && (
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
                    disabled={authMutation.isPending}
                  />
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={authMutation.isPending}
              >
                {authMutation.isPending
                  ? isRegister
                    ? 'Creating Account...'
                    : 'Signing In...'
                  : isRegister
                    ? `Sign Up as ${role}`
                    : 'Sign In'}
              </button>
            </form>

            <div className="auth-switch-footer">
              {isRegister ? (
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
