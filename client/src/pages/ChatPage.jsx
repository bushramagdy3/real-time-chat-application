import React from 'react';
import { UsersRound } from 'lucide-react';
import ChatSidebar from '../components/chats/ChatSidebar.jsx';
import ChatHeader from '../components/chats/ChatHeader.jsx';
import MessageBubble from '../components/chats/MessageBubble.jsx';
import MessageComposer from '../components/chats/MessageComposer.jsx';

export default function ChatPage() {
  return (
    <div className="app-shell chat-view">
      <ChatSidebar activeChat />
      <main className="conversation">
        <ChatHeader />
        <div className="conversation-body">
          <div className="conversation-intro">
            <span className="intro-icon"><UsersRound size={25} /></span>
            <h2>The weekend crew</h2>
            <p>A little space for your favorite people.</p>
            <div className="member-stack" aria-label="Group members">
              <span className="mini-avatar avatar-peach">S</span>
              <span className="mini-avatar avatar-lavender">J</span>
              <span className="mini-avatar avatar-yellow">A</span>
              <span className="mini-avatar avatar-me">B</span>
              <span className="member-label">You and 3 others</span>
            </div>
          </div>
          <div className="date-divider"><span /><p>TODAY</p><span /></div>
          <div className="message-list" aria-label="Messages">
            <MessageBubble sender="Sarah Miller" initials="SM" color="peach" time="10:32 AM">Hey everyone! Are we still on for Saturday?</MessageBubble>
            <MessageBubble sender="James Davis" initials="JD" color="lavender" time="10:35 AM">Absolutely! I found a lovely little spot we could try.</MessageBubble>
            <MessageBubble outgoing time="10:38 AM">I’m in! It’ll be so nice to catch up 😊</MessageBubble>
            <MessageBubble sender="Sarah Miller" initials="SM" color="peach" time="10:42 AM">Sounds like a plan ✨</MessageBubble>
          </div>
        </div>
        <MessageComposer />
      </main>
    </div>
  );
}
