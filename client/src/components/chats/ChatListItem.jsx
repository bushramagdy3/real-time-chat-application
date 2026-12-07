import React from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';

export default function ChatListItem({ name, time, preview, color, avatar, online, to, active }) {
  const content = (
    <>
      <Avatar color={color} online={online}>{avatar}</Avatar>
      <span className="chat-copy">
        <span className="chat-name">{name}{time && <span className="chat-time">{time}</span>}</span>
        {preview && <span className="chat-preview">{preview}</span>}
      </span>
    </>
  );

  if (to) {
    return <Link className={active ? 'chat-item active' : 'chat-item'} to={to} aria-current={active ? 'page' : undefined}>{content}</Link>;
  }
  return <div className="chat-item">{content}</div>;
}
