import React from 'react';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import ChatSidebar from '../components/chats/ChatSidebar.jsx';

export default function ChatsPage() {
  return (
    <div className="app-shell chat-list-page">
      <ChatSidebar />
      <main className="list-welcome">
        <span className="welcome-icon"><MessageCircle size={28} /></span>
        <h2>A little closer, every day.</h2>
        <p>Choose a conversation to catch up with your people.</p>
        <Link className="welcome-link" to="/chats/1">Open a conversation</Link>
      </main>
    </div>
  );
}
