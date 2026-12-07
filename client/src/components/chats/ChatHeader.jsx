import React from 'react';
import { ArrowLeft, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';

export default function ChatHeader({ name, memberCount }) {
  return (
    <header className="conversation-header">
      <Link className="icon-button mobile-back" to="/chats" aria-label="Back to conversations"><ArrowLeft size={20} /></Link>
      <div className="conversation-identity">
        <Avatar color="group" className="header-avatar"><UsersRound size={22} /></Avatar>
        <div>
          <div className="header-title">{name}</div>
          <p>{memberCount} {memberCount === 1 ? 'member' : 'members'}</p>
        </div>
      </div>
    </header>
  );
}
