import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import ChatSidebar from '../components/chats/ChatSidebar.jsx';
import ChatHeader from '../components/chats/ChatHeader.jsx';
import MessageBubble from '../components/chats/MessageBubble.jsx';
import MessageComposer from '../components/chats/MessageComposer.jsx';
import { useChats } from '../context/ChatsContext.jsx';
import { getChat, sendMessage } from '../services/HTTP/chats.js';
import { addChatMember } from '../services/HTTP/groups.js';
import ChatSocket from '../services/WebSocket/chatSocket.js';

function normalizeMessage(message) {
  return {
    MessageId: message.MessageId ?? message.messageId ?? `client:${message.clientMessageId || ''}`,
    ClientMessageId: message.ClientMessageId ?? message.clientMessageId ?? null,
    SenderId: message.SenderId ?? message.senderId,
    Content: message.Content ?? message.content ?? '',
    SentAt: message.SentAt ?? message.createdAt ?? new Date().toISOString(),
  };
}

function mergeMessages(current, incoming) {
  const merged = [];
  const byClientId = new Map();
  const byMessageId = new Map();

  [...current, ...incoming.map(normalizeMessage)].forEach((message) => {
    const existingIndex = (message.ClientMessageId && byClientId.get(message.ClientMessageId))
      ?? byMessageId.get(String(message.MessageId));
    const index = existingIndex ?? merged.length;
    merged[index] = existingIndex === undefined ? message : { ...merged[index], ...message };
    if (message.ClientMessageId) byClientId.set(message.ClientMessageId, index);
    if (message.MessageId != null) byMessageId.set(String(message.MessageId), index);
  });

  return merged.sort((a, b) => new Date(a.SentAt) - new Date(b.SentAt));
}

export default function ChatPage() {
  const { chatId } = useParams();
  return <ChatView key={chatId} chatId={chatId} />;
}

function ChatView({ chatId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberUsername, setMemberUsername] = useState('');
  const [memberError, setMemberError] = useState('');
  const [memberStatus, setMemberStatus] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [socketStatus, setSocketStatus] = useState('connecting');
  const [socketError, setSocketError] = useState('');
  const { transport } = useChats();
  const active = useRef(false);
  const revision = useRef(0);
  const messagesEnd = useRef(null);
  const navigate = useNavigate();
  const socketRef = useRef(null);

  const chat = data?.chat;
  const messageCount = chat?.messages.length;
  const lastMessageId = chat?.messages[messageCount - 1]?.MessageId;

  useLayoutEffect(() => {
    messagesEnd.current?.scrollIntoView({ block: 'end' });
  }, [transport, messageCount, lastMessageId]);

  useEffect(() => {
    if (transport === 'websocket') {
      let cancelled = false;
      active.current = true;
      setData(null);
      setError('');
      setSocketError('');
      getChat(chatId).then((result) => {
        if (cancelled) return;
        setData({ ...result, chat: { ...result.chat, messages: [] } });
        const socket = new ChatSocket(chatId, {
          onStatus: setSocketStatus,
          onError: (message) => setSocketError(message),
          onHistory: (messages) => setData((current) => current ? { ...current, chat: { ...current.chat, messages: mergeMessages(current.chat.messages, messages) } } : current),
          onMessage: (message) => setData((current) => current ? { ...current, chat: { ...current.chat, messages: mergeMessages(current.chat.messages, [message]) } } : current),
          onOutgoing: ({ clientMessageId, content }) => setData((current) => current ? { ...current, chat: { ...current.chat, messages: mergeMessages(current.chat.messages, [{ clientMessageId, senderId: current.userId, content, createdAt: new Date().toISOString() }]) } } : current),
          onSendFailure: (clientMessageId) => setData((current) => current ? { ...current, chat: { ...current.chat, messages: current.chat.messages.filter((message) => message.ClientMessageId !== clientMessageId) } } : current),
          onAcknowledgement: ({ clientMessageId, messageId }) => setData((current) => current ? { ...current, chat: { ...current.chat, messages: current.chat.messages.map((message) => message.ClientMessageId === clientMessageId ? { ...message, MessageId: messageId } : message) } } : current),
        });
        socketRef.current = socket;
        socket.connect();
      }).catch((requestError) => {
        if (cancelled) return;
        if (requestError.status === 401) navigate('/login', { replace: true });
        else setError(requestError.message);
      });
      return () => {
        cancelled = true;
        active.current = false;
        socketRef.current?.close();
        socketRef.current = null;
      };
    }
    if (transport !== 'http') return undefined;
    active.current = true;
    let cancelled = false;
    let loading = false;

    async function loadChat() {
      if (loading) return;
      loading = true;
      const requestRevision = revision.current;
      try {
        const result = await getChat(chatId);
        if (!cancelled && requestRevision === revision.current) {
          setData(result);
          setError('');
          setRefreshError('');
        }
      } catch (requestError) {
        if (cancelled || requestRevision !== revision.current) return;
        if (requestError.status === 401) navigate('/login', { replace: true });
        else setError(requestError.message);
      } finally {
        loading = false;
      }
    }

    loadChat();
    const timer = setInterval(loadChat, 500);
    return () => {
      cancelled = true;
      active.current = false;
      clearInterval(timer);
    };
  }, [chatId, navigate, transport]);

  async function handleSend(content) {
    if (transport === 'websocket') {
      if (!socketRef.current) throw new Error('The WebSocket connection is not ready yet.');
      setSocketError('');
      try {
        await socketRef.current.sendMessage(content);
      } catch (requestError) {
        setSocketError(requestError.message);
        throw requestError;
      }
      return;
    }
    if (transport !== 'http') return;
    revision.current += 1;
    try {
      const result = await sendMessage(chatId, content);
      revision.current += 1;
      if (active.current) {
        if (result.chat && Array.isArray(result.chat.members) && Array.isArray(result.chat.messages)) {
          setData(result);
          setError('');
          setRefreshError('');
        } else {
          setRefreshError('Message sent, but the conversation could not be refreshed.');
        }
      }
    } catch (requestError) {
      if (active.current && requestError.status === 401) navigate('/login', { replace: true });
      throw requestError;
    }
  }

  async function handleAddMember(event) {
    event.preventDefault();
    if (addingMember || !memberUsername.trim()) return;
    setMemberError('');
    setMemberStatus('');
    setAddingMember(true);
    try {
      await addChatMember(chatId, memberUsername.trim());
      setMemberUsername('');
      setShowAddMember(false);
      setMemberStatus('Member added.');
    } catch (requestError) {
      if (requestError.status === 401) navigate('/login', { replace: true });
      else setMemberError(requestError.message);
    } finally {
      setAddingMember(false);
    }
  }

  const name = chat?.ChatName?.trim() || `Chat ${chatId}`;

  if (transport === 'websocket') {
    return <div className="app-shell chat-view"><ChatSidebar /><main className="conversation">
      {!chat ? (error ? <p className="chat-error" role="alert">{error}</p> : <p className="chat-error" role="status">Loading conversation...</p>) : <>
        <ChatHeader name={name} memberCount={chat.members.length} addingMember={showAddMember} onAddMember={() => { setShowAddMember((current) => !current); setMemberError(''); setMemberStatus(''); }} />
        <div className="conversation-body"><div className="conversation-intro"><span className="intro-icon"><UsersRound size={25} /></span><h2>{name}</h2><p>{chat.members.map((member) => member.Username).join(', ')}</p></div>
          <p role="status">{socketStatus === 'connected' ? 'Connected' : socketStatus === 'reconnecting' ? 'Reconnecting…' : socketStatus === 'error' ? 'Connection error' : 'Connecting…'}</p>
          {showAddMember && <form className="add-member-form" onSubmit={handleAddMember}><label>Username<input value={memberUsername} onChange={(event) => setMemberUsername(event.target.value)} maxLength={100} required /></label><button className="send-button" type="submit" disabled={addingMember}>{addingMember ? 'Adding...' : 'Add member'}</button>{memberError && <p className="chat-error" role="alert">{memberError}</p>}</form>}
          {memberStatus && <p className="member-status" role="status">{memberStatus}</p>}{socketError && <p className="chat-error" role="alert">{socketError}</p>}
          <div className="message-list" aria-label="Messages">{chat.messages.length === 0 && <p>No messages yet.</p>}{chat.messages.map((message) => {
            const sender = chat.members.find((member) => Number(member.UserId) === Number(message.SenderId))?.Username || 'Unknown user';
            const date = new Date(message.SentAt); const time = Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
            return <MessageBubble key={`${message.MessageId}`} sender={sender} initials={sender.slice(0, 2).toUpperCase()} color="peach" time={time} outgoing={Number(message.SenderId) === Number(data.userId)}>{message.Content}</MessageBubble>;
          })}</div><div className="message-scroll-anchor" ref={messagesEnd} aria-hidden="true" /></div>
        <MessageComposer onSend={handleSend} />
      </>}
    </main></div>;
  }

  return (
    <div className="app-shell chat-view">
      <ChatSidebar />
      <main className="conversation">
        {transport === 'http' && (!chat ? (error ? <p className="chat-error" role="alert">{error}</p> : <p className="chat-error" role="status">Loading conversation...</p>) : (
          <>
            <ChatHeader name={name} memberCount={chat.members.length} addingMember={showAddMember} onAddMember={() => { setShowAddMember((current) => !current); setMemberError(''); setMemberStatus(''); }} />
            <div className="conversation-body">
              <div className="conversation-intro">
                <span className="intro-icon"><UsersRound size={25} /></span>
                <h2>{name}</h2>
                <p>{chat.members.map((member) => member.Username).join(', ')}</p>
              </div>
              {showAddMember && <form className="add-member-form" onSubmit={handleAddMember}>
                <label>Username<input value={memberUsername} onChange={(event) => setMemberUsername(event.target.value)} maxLength={100} required /></label>
                <button className="send-button" type="submit" disabled={addingMember}>{addingMember ? 'Adding...' : 'Add member'}</button>
                {memberError && <p className="chat-error" role="alert">{memberError}</p>}
              </form>}
              {memberStatus && <p className="member-status" role="status">{memberStatus}</p>}
              {error && <p className="chat-error" role="alert">{error}</p>}
              {refreshError && <p className="chat-error" role="alert">{refreshError} Trying again...</p>}
              <div className="message-list" aria-label="Messages">
                {chat.messages.length === 0 && <p>No messages yet.</p>}
                {chat.messages.map((message) => {
                  const sender = chat.members.find((member) => member.UserId === message.SenderId)?.Username || 'Unknown user';
                  const date = new Date(message.SentAt);
                  const time = Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
                  return <MessageBubble key={message.MessageId} sender={sender} initials={sender.slice(0, 2).toUpperCase()} color="peach" time={time} outgoing={message.SenderId === data.userId}>{message.Content}</MessageBubble>;
                })}
              </div>
              <div className="message-scroll-anchor" ref={messagesEnd} aria-hidden="true" />
            </div>
            <MessageComposer onSend={handleSend} />
          </>
        ))}
      </main>
    </div>
  );
}
