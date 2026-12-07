import React, { useEffect, useState } from 'react';
import { MessageCircle, MessageSquarePlus, UserRound, UsersRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import Brand from '../common/Brand.jsx';
import ChatListItem from './ChatListItem.jsx';
import { useChats } from '../../context/ChatsContext.jsx';
import { logOutUser } from '../../services/auth.js';
import { createChat, getChats } from '../../services/chats.js';
import { createGroup } from '../../services/groups.js';

export default function ChatSidebar() {
  const { chats, setChats, transport } = useChats();
  const [error, setError] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [username, setUsername] = useState('');
  const [chatType, setChatType] = useState('direct');
  const [groupMembers, setGroupMembers] = useState(['', '']);
  const [chatName, setChatName] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();
  const { chatId } = useParams();

  async function handleLogout() {
    if (loggingOut) return;
    setLogoutError('');
    setLoggingOut(true);
    try {
      await logOutUser();
      setChats(null);
      navigate('/', { replace: true });
    } catch (requestError) {
      setLogoutError(requestError.message);
      setLoggingOut(false);
    }
  }

  async function handleCreateChat(event) {
    event.preventDefault();
    if (transport !== 'http' || creating) return;
    if ((chatType === 'direct' && !username.trim()) || (chatType === 'group' && groupMembers.some((name) => !name.trim()))) {
      setCreateError(chatType === 'group' ? 'Enter a username for each member.' : 'Enter a username.');
      return;
    }

    setCreateError('');
    setCreating(true);
    try {
      const result = chatType === 'group'
        ? await createGroup(groupMembers.map((name) => name.trim()), chatName.trim())
        : await createChat(username.trim(), chatName.trim());
      if (!result.chat?.ChatId) throw new Error('Unable to create this chat. Please try again.');
      setChats((current) => current?.some((chat) => chat.ChatId === result.chat.ChatId) ? current : [...(current || []), result.chat]);
      setShowNewChat(false);
      setUsername('');
      setGroupMembers(['', '']);
      setChatType('direct');
      setChatName('');
      navigate(`/chats/${result.chat.ChatId}`);
    } catch (requestError) {
      if (requestError.status === 401) navigate('/login', { replace: true });
      else setCreateError(requestError.message);
    } finally {
      setCreating(false);
    }
  }

  useEffect(() => {
    if (transport !== 'http') return undefined;
    let cancelled = false;
    let loading = false;

    async function loadChats() {
      if (loading) return;
      loading = true;
      try {
        const result = await getChats();
        if (!cancelled) {
          setChats(result);
          setError('');
        }
      } catch (requestError) {
        if (cancelled) return;
        if (requestError.status === 401) {
          setChats(null);
          navigate('/login', { replace: true });
        } else {
          setError(requestError.message);
        }
      } finally {
        loading = false;
      }
    }

    loadChats();
    const timer = setInterval(loadChats, 500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [setChats, navigate, transport]);

  return (
    <aside className="sidebar" aria-label="Conversations">
      <div className="brand-row"><Brand /></div>
      <div className="sidebar-content">
        <div className="sidebar-heading">
          <div><p className="eyebrow">YOUR SPACE</p><h1>Conversations</h1></div>
          <button className="new-chat" type="button" aria-label="Start a new conversation" aria-expanded={showNewChat} disabled={transport !== 'http'} onClick={() => { setShowNewChat(!showNewChat); setCreateError(''); }}><MessageSquarePlus size={20} /></button>
        </div>
        {showNewChat && transport === 'http' && (
          <form className="new-chat-form" onSubmit={handleCreateChat}>
            <fieldset className="chat-type-choice">
              <legend>Conversation type</legend>
              <label><input type="radio" name="chatType" value="direct" checked={chatType === 'direct'} onChange={() => { setChatType('direct'); setCreateError(''); }} /> Direct</label>
              <label><input type="radio" name="chatType" value="group" checked={chatType === 'group'} onChange={() => { setChatType('group'); setCreateError(''); }} /> Group</label>
            </fieldset>
            {chatType === 'direct' ? (
              <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} maxLength={100} required /></label>
            ) : (
              <div className="group-members-fields">
                {groupMembers.map((member, index) => (
                  <div className="group-member-field" key={index}>
                    <label>Member {index + 1}<input value={member} onChange={(event) => setGroupMembers((current) => current.map((value, i) => i === index ? event.target.value : value))} maxLength={100} required /></label>
                    {index >= 2 && <button className="group-remove" type="button" onClick={() => setGroupMembers((current) => current.filter((_, i) => i !== index))} aria-label={`Remove member ${index + 1}`}>Remove</button>}
                  </div>
                ))}
                <button className="group-secondary" type="button" onClick={() => setGroupMembers((current) => [...current, ''])}>Add another member</button>
              </div>
            )}
            <label>Chat name (optional)<input value={chatName} onChange={(event) => setChatName(event.target.value)} maxLength={100} /></label>
            {createError && <p className="chat-error" role="alert">{createError}</p>}
            <button className="send-button" type="submit" disabled={creating}>{creating ? 'Creating...' : 'Create chat'}</button>
          </form>
        )}
        <div className="list-heading"><span>MESSAGES</span>{transport === 'http' && chats && <span className="chat-count">{chats.length}</span>}</div>
        <nav className="chat-list" aria-label="Recent chats">
          {transport === 'http' && <>
          {error && <p role="alert">{error}</p>}
          {chats === null ? !error && <p role="status">Loading conversations...</p> : chats.length === 0 ? <p>No conversations yet.</p> : chats.map((chat) => (
            <ChatListItem
              key={chat.ChatId}
              name={chat.ChatName?.trim() || `Chat ${chat.ChatId}`}
              color="group"
              avatar={<UsersRound size={21} />}
              to={`/chats/${chat.ChatId}`}
              active={String(chat.ChatId) === chatId}
            />
          ))}
          </>}
        </nav>
        <div className="sidebar-note">
          <div className="note-icon"><MessageCircle size={17} /></div>
          <div><strong>A little closer, every day.</strong><p>Good conversations start here.</p></div>
        </div>
      </div>
      <div className="sidebar-footer">
        <Avatar color="me"><UserRound size={20} /></Avatar>
        <div className="profile-copy"><strong>Your account</strong>{logoutError && <span className="logout-error" role="alert">{logoutError}</span>}</div>
        <button className="logout-button" type="button" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'Logging out...' : 'Log out'}</button>
      </div>
    </aside>
  );
}
