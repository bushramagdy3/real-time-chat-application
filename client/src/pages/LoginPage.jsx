import React from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';

export default function LoginPage() {
  return (
    <AuthLayout eyebrow="A LITTLE CLOSER, EVERY DAY" title="Welcome back." description="Pick up where the conversation left off.">
      <div className="auth-fields">
        <label>Username<input type="text" placeholder="Enter your username" autoComplete="username" /></label>
        <label>Password<input type="password" placeholder="Enter your password" autoComplete="current-password" /></label>
      </div>
      <button className="auth-submit" type="button">Sign in</button>
      <p className="auth-switch">New to Gather? <Link to="/register">Create an account</Link></p>
      <p className="auth-preview"><Link to="/chats">Preview conversations</Link></p>
    </AuthLayout>
  );
}
