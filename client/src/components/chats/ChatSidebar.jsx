import React, { useEffect, useState } from 'react';
import { MessageCircle, MessageSquarePlus, UserRound, UsersRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import Brand from '../common/Brand.jsx';
import ChatListItem from './ChatListItem.jsx';
import { useChats } from '../../context/ChatsContext.jsx';
import { getChats } from '../../services/chats.js';

export default function ChatSidebar() {
  const { chats, setChats } = useChats();
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { chatId } = useParams();

  useEffect(() => {
    if (chats !== null) return undefined;

    let cancelled = false;
    getChats()
      .then((result) => {
        if (!cancelled) setChats(result);
      })
      .catch((requestError) => {
        if (cancelled) return;
        if (requestError.status === 401) {
          navigate('/login', { replace: true });
        } else {
          setError(requestError.message);
        }
      });
    return () => { cancelled = true; };
  }, [chats, setChats, navigate]);

  return (
    <aside className="sidebar" aria-label="Conversations">
      <div className="brand-row"><Brand /></div>
      <div className="sidebar-content">
        <div className="sidebar-heading">
          <div><p className="eyebrow">YOUR SPACE</p><h1>Conversations</h1></div>
          <button className="new-chat" type="button" aria-label="Start a new conversation"><MessageSquarePlus size={20} /></button>
        </div>
        <div className="list-heading"><span>MESSAGES</span>{chats && <span className="chat-count">{chats.length}</span>}</div>
        <nav className="chat-list" aria-label="Recent chats">
          {error ? <p role="alert">{error}</p> : chats === null ? <p role="status">Loading conversations...</p> : chats.length === 0 ? <p>No conversations yet.</p> : chats.map((chat) => (
            <ChatListItem
              key={chat.ChatId}
              name={chat.ChatName?.trim() || `Chat ${chat.ChatId}`}
              color="group"
              avatar={<UsersRound size={21} />}
              to={`/chats/${chat.ChatId}`}
              active={String(chat.ChatId) === chatId}
            />
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="note-icon"><MessageCircle size={17} /></div>
          <div><strong>A little closer, every day.</strong><p>Good conversations start here.</p></div>
        </div>
      </div>
      <div className="sidebar-footer">
        <Avatar color="me"><UserRound size={20} /></Avatar>
        <div className="profile-copy"><strong>Your account</strong></div>
      </div>
    </aside>
  );
}
