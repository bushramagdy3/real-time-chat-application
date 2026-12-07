import React from 'react';
import { Hash, LogIn, MessageCircle, MessageSquarePlus, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import Brand from '../common/Brand.jsx';
import ChatListItem from './ChatListItem.jsx';

export default function ChatSidebar({ activeChat = false }) {
  return (
    <aside className="sidebar" aria-label="Conversations">
      <div className="brand-row">
        <Brand />
        <Link className="icon-button sidebar-menu" to="/login" aria-label="Open sign-in page"><LogIn size={19} /></Link>
      </div>
      <div className="sidebar-content">
        <div className="sidebar-heading">
          <div><p className="eyebrow">YOUR SPACE</p><h1>Conversations</h1></div>
          <button className="new-chat" type="button" aria-label="Start a new conversation"><MessageSquarePlus size={20} /></button>
        </div>
        <div className="list-heading"><span>MESSAGES</span><span className="chat-count">5</span></div>
        <nav className="chat-list" aria-label="Recent chats">
          <ChatListItem name="The weekend crew" time="10:42 AM" preview="Sarah: Sounds like a plan ✨" color="group" avatar={<UsersRound size={21} />} to="/chats/1" active={activeChat} />
          <ChatListItem name="Sarah Miller" time="9:18 AM" preview="See you there!" color="peach" avatar="SM" online />
          <ChatListItem name="James Davis" time="Yesterday" preview="Thanks, I appreciate it." color="lavender" avatar="JD" />
          <ChatListItem name="Design friends" time="Yesterday" preview="Alex: Just shared the photos" color="blue" avatar={<Hash size={21} />} />
          <ChatListItem name="Alex Lee" time="Monday" preview="That’s so lovely, thank you!" color="yellow" avatar="AL" />
        </nav>
        <div className="sidebar-note">
          <div className="note-icon"><MessageCircle size={17} /></div>
          <div><strong>A little closer, every day.</strong><p>Good conversations start here.</p></div>
        </div>
      </div>
      <div className="sidebar-footer">
        <Avatar color="me" online>BM</Avatar>
        <div className="profile-copy"><strong>Bushra Magdy</strong><span>Available</span></div>
        <Link className="icon-button" to="/login" aria-label="Open sign-in page"><LogIn size={19} /></Link>
      </div>
    </aside>
  );
}
