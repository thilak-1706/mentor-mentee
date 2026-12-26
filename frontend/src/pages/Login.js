import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI, extractErrorMessage } from '../services/api';
import BitLogo from '../components/BitLogo';
import { getRoleHomePath } from '../components/ProtectedRoute';

const DEMO_ACCOUNTS = [
  { role: 'Mentor A (CSE)', email: 'ananya.mentor@iecc.edu', password: 'Password@123' },
  { role: 'Mentor B (ECE)', email: 'rajesh.mentor@iecc.edu', password: 'Password@123' },
  { role: 'Admin', email: 'admin@iecc.edu', password: 'Password@123' },
  { role: 'Student (Aarav - CSE)', email: 'aarav.student@iecc.edu', password: 'Password@123' },
  { role: 'Student (Priya - CSE)', email: 'priya.student@iecc.edu', password: 'Password@123' },
  { role: 'Student (Divya - Unassigned)', email: 'divya.student@iecc.edu', password: 'Password@123' },
];

const GoogleGIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || '';

const Login = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const googleBtnRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [googleNotice, setGoogleNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAuthSuccess = (token, loggedInUser) => {
    login(token, loggedInUser);
    navigate(getRoleHomePath(loggedInUser.role));
  };

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || user) return undefined;

    let timerId = null;
    const initGoogleSignIn = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) {
        timerId = setTimeout(initGoogleSignIn, 250);
        return;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          setError('');
          setSubmitting(true);
          try {
            const res = await authAPI.googleLogin(response.credential);
            const { token, user: loggedInUser } = res.data.data;
            handleAuthSuccess(token, loggedInUser);
          } catch (err) {
            setError(extractErrorMessage(err, 'Google Sign-In failed.'));
          } finally {
            setSubmitting(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 260,
        text: 'signin_with',
        shape: 'rectangular',
      });
    };

    initGoogleSignIn();
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  });

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setGoogleNotice('');

    if (!email.trim() || !password) {
      setError('Please enter both institutional email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authAPI.login({ email: email.trim(), password });
      const { token, user: loggedInUser } = res.data.data;
      handleAuthSuccess(token, loggedInUser);
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
    setGoogleNotice('');
  };

  return (
    <div className="login-wrapper d-flex align-items-center justify-content-center p-3">
      <div className="login-card">
        <div className="text-center mb-3">
          <BitLogo showFullText />
          <h6 className="fw-bold text-dark mt-3 mb-1" style={{ letterSpacing: '0.02em' }}>
            MENTOR–MENTEE PORTAL
          </h6>
          <p className="fw-semibold mb-0" style={{ color: '#7447f5', fontSize: '0.94rem' }}>
            Hi, Welcome Back!
          </p>
        </div>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        {googleNotice && <div className="alert alert-info py-2 small">{googleNotice}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small text-dark mb-1">Institutional Email</label>
            <input
              type="email"
              className="form-control login-input"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label small text-dark mb-1">Password</label>
            <div className="input-group">
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control login-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="btn btn-light border"
                style={{ fontSize: '0.8rem', fontWeight: 600 }}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-bit-purple w-100 fw-medium mt-2"
            style={{ borderRadius: '6px', height: '42px', backgroundColor: '#7447f5' }}
            disabled={submitting}
          >
            {submitting ? 'Signing In...' : 'Login'}
          </button>
        </form>

        <div className="text-center my-3 small text-secondary">Or</div>

        <div className="d-flex justify-content-center mb-3">
          {GOOGLE_CLIENT_ID ? (
            <div ref={googleBtnRef} />
          ) : (
            <button
              type="button"
              className="google-signin-pill justify-content-center"
              disabled={submitting}
              onClick={() =>
                setGoogleNotice(
                  'To activate live Google Sign-In, add your Google OAuth Client ID to REACT_APP_GOOGLE_CLIENT_ID (frontend/.env) and GOOGLE_CLIENT_ID (backend/.env), then restart both servers.'
                )
              }
            >
              <GoogleGIcon />
              <span className="fw-medium text-dark" style={{ fontSize: '0.84rem' }}>
                Sign in with Google
              </span>
            </button>
          )}
        </div>

        <div className="border rounded-3 bg-light p-3 mt-2">
          <div className="small fw-bold text-dark mb-2">
            Demo Credentials <span className="text-muted fw-normal">(Click to fill · Password: Password@123)</span>
          </div>
          <div className="d-flex flex-column gap-1">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-sm btn-white bg-white border text-start d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-1 py-2 px-2"
                onClick={() => fillDemo(acc)}
              >
                <span className="fw-semibold text-dark" style={{ fontSize: '0.76rem' }}>
                  {acc.role}
                </span>
                <span className="text-muted text-break" style={{ fontSize: '0.73rem' }}>
                  {acc.email}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
