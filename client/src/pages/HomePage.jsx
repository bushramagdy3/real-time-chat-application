import React from 'react';
import { Heart, MessageCircle, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import Header from '../components/common/Header.jsx';
import { useChats } from '../context/ChatsContext.jsx';

export default function HomePage() {
  const { transport, setTransport } = useChats();
  return (
    <div className="home-page">
      <Header />
      <main className="home-main">
        <section className="home-hero">
          <div className="home-copy">
            <p className="eyebrow">A LITTLE CLOSER, EVERY DAY</p>
            <h1>Good conversations feel like <em>home.</em></h1>
            <p>A simple space to keep up with your people, share the little things, and stay close wherever life takes you.</p>
            <fieldset className="transport-choice">
              <legend>Connection method</legend>
              <label><input type="radio" name="transport" value="http" checked={transport === 'http'} onChange={(event) => setTransport(event.target.value)} /> HTTP</label>
              <label><input type="radio" name="transport" value="websocket" checked={transport === 'websocket'} onChange={(event) => setTransport(event.target.value)} /> WebSockets</label>
            </fieldset>
            <div className="home-actions">
              <Link className="primary-link" to="/register">Get started</Link>
              <Link className="secondary-link" to="/login">I already have an account</Link>
            </div>
          </div>
          <div className="home-illustration" aria-hidden="true">
            <div className="home-card">
              <div className="home-card-heading"><span className="home-card-icon"><UsersRound size={22} /></span><span><strong>The weekend crew</strong><small>4 members · Group chat</small></span></div>
              <div className="home-date">TODAY</div>
              <div className="home-bubble home-bubble-in">Hey! Are we still on for Saturday?</div>
              <div className="home-bubble home-bubble-out">Absolutely, can’t wait! ✨</div>
              <div className="home-bubble home-bubble-in">It’ll be so nice to catch up 😊</div>
              <div className="home-input">Write a message... <MessageCircle size={18} /></div>
            </div>
            <div className="floating-note"><Heart size={17} fill="currentColor" /> A little more connected</div>
          </div>
        </section>
        <section className="home-features" aria-label="About Gather">
          <div><MessageCircle size={20} /><span><strong>Good conversations</strong><small>Make room for the everyday.</small></span></div>
          <div><UsersRound size={20} /><span><strong>All your people</strong><small>One-on-one or all together.</small></span></div>
          <div><Heart size={20} /><span><strong>Made for connection</strong><small>Simple, thoughtful, and yours.</small></span></div>
        </section>
      </main>
    </div>
  );
}
