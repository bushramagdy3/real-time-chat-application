import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import { useChats } from '../context/ChatsContext.jsx';
import { loginUser } from '../services/HTTP/auth.js';

export default function LoginPage() {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { setChats, transport } = useChats();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const username = values.get('username').trim();
    if (!username) {
      setError('Please enter a username.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const result = await loginUser(username, values.get('password'));
      if (transport === 'http') {
        if (!Array.isArray(result.chats)) throw new Error('Unable to load conversations. Please try again.');
        setChats(result.chats);
      } else {
        setChats(null);
      }
      form.reset();
      navigate('/chats', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout eyebrow="A LITTLE CLOSER, EVERY DAY" title="Welcome back." description="Pick up where the conversation left off.">
      <form onSubmit={handleSubmit}>
        <div className="auth-fields">
          <label>Username<input name="username" type="text" placeholder="Enter your username" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required /></label>
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Signing in...' : 'Sign in'}</button>
        <p className="auth-switch">New to Gather? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}
