import React from 'react';
import { ArrowLeft, UserRoundPlus, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';

export default function ChatHeader({ name, memberCount, onAddMember, addingMember }) {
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
      <button className="icon-button add-member-toggle" type="button" onClick={onAddMember} aria-label="Add a member" aria-expanded={addingMember}><UserRoundPlus size={20} /></button>
    </header>
  );
}
