import React, { useEffect, useRef, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import ChatSidebar from '../components/chats/ChatSidebar.jsx';
import ChatHeader from '../components/chats/ChatHeader.jsx';
import MessageBubble from '../components/chats/MessageBubble.jsx';
import MessageComposer from '../components/chats/MessageComposer.jsx';
import { getChat, sendMessage } from '../services/chats.js';

export default function ChatPage() {
  const { chatId } = useParams();
  return <ChatView key={chatId} chatId={chatId} />;
}

function ChatView({ chatId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const active = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    active.current = true;
    getChat(chatId)
      .then((result) => { if (active.current) setData(result); })
      .catch((requestError) => {
        if (!active.current) return;
        if (requestError.status === 401) navigate('/login', { replace: true });
        else setError(requestError.message);
      });
    return () => { active.current = false; };
  }, [chatId, navigate]);

  async function refreshChat() {
    try {
      const result = await getChat(chatId);
      if (active.current) {
        setData(result);
        setRefreshError('');
      }
    } catch (requestError) {
      if (!active.current) return;
      if (requestError.status === 401) navigate('/login', { replace: true });
      else setRefreshError('Message sent, but the conversation could not be refreshed.');
    }
  }

  async function handleSend(content) {
    try {
      const result = await sendMessage(chatId, content);
      if (active.current) {
        if (result.chat && Array.isArray(result.chat.members) && Array.isArray(result.chat.messages)) {
          setData(result);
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

  const chat = data?.chat;
  const name = chat?.ChatName?.trim() || `Chat ${chatId}`;

  return (
    <div className="app-shell chat-view">
      <ChatSidebar />
      <main className="conversation">
        {error ? <p className="chat-error" role="alert">{error}</p> : !chat ? <p className="chat-error" role="status">Loading conversation...</p> : (
          <>
            <ChatHeader name={name} memberCount={chat.members.length} />
            <div className="conversation-body">
              <div className="conversation-intro">
                <span className="intro-icon"><UsersRound size={25} /></span>
                <h2>{name}</h2>
                <p>{chat.members.map((member) => member.Username).join(', ')}</p>
              </div>
              {refreshError && <p className="chat-error" role="alert">{refreshError} <button type="button" onClick={refreshChat}>Try again</button></p>}
              <div className="message-list" aria-label="Messages">
                {chat.messages.length === 0 && <p>No messages yet.</p>}
                {chat.messages.map((message) => {
                  const sender = chat.members.find((member) => member.UserId === message.SenderId)?.Username || 'Unknown user';
                  const date = new Date(message.SentAt);
                  const time = Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
                  return <MessageBubble key={message.MessageId} sender={sender} initials={sender.slice(0, 2).toUpperCase()} color="peach" time={time} outgoing={message.SenderId === data.userId}>{message.Content}</MessageBubble>;
                })}
              </div>
            </div>
            <MessageComposer onSend={handleSend} />
          </>
        )}
      </main>
    </div>
  );
}
