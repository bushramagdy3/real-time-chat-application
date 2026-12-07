import React from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';

export default function RegisterPage() {
  return (
    <AuthLayout eyebrow="NICE TO MEET YOU" title="Find your people." description="Create an account and join the conversation.">
      <div className="auth-fields">
        <label>Username<input type="text" placeholder="Choose a username" autoComplete="username" /></label>
        <label>Password<input type="password" placeholder="Create a password" autoComplete="new-password" /></label>
      </div>
      <button className="auth-submit" type="button">Create account</button>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      <p className="auth-preview"><Link to="/chats">Preview conversations</Link></p>
    </AuthLayout>
  );
}
