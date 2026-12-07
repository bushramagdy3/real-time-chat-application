import React from 'react';
import { ArrowLeft, ChevronDown, Ellipsis, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';

export default function ChatHeader() {
  return (
    <header className="conversation-header">
      <div className="conversation-identity">
        <Link className="icon-button mobile-back" to="/chats" aria-label="Back to conversations"><ArrowLeft size={20} /></Link>
        <Avatar color="group" className="header-avatar"><UsersRound size={22} /></Avatar>
        <div>
          <div className="header-title">The weekend crew <ChevronDown size={16} /></div>
          <p><span className="header-status" /> 4 members <span className="header-divider">·</span> Group chat</p>
        </div>
      </div>
      <div className="header-actions">
        <button className="icon-button" type="button" aria-label="Conversation options"><Ellipsis size={21} /></button>
      </div>
    </header>
  );
}
