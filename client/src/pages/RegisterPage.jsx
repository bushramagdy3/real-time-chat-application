import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import { registerUser } from '../services/HTTP/auth.js';

export default function RegisterPage() {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const username = values.get('username').trim();
    const password = values.get('password');

    if (!username) {
      setError('Please enter a username.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await registerUser(username, password);
      form.reset();
      setRegistered(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout eyebrow="NICE TO MEET YOU" title="Find your people." description="Create an account and join the conversation.">
      {registered ? (
        <div className="auth-success" role="status">
          <p>Your account has been created.</p>
          <Link className="auth-submit auth-submit-link" to="/login">Go to sign in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="auth-fields">
            <label>Username<input name="username" type="text" placeholder="Choose a username" autoComplete="username" maxLength={100} required /></label>
            <label>Password<input name="password" type="password" placeholder="Create a password" autoComplete="new-password" maxLength={128} required /></label>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      )}
    </AuthLayout>
  );
}
