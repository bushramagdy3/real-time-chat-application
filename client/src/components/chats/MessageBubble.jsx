import React from 'react';
import { CheckCheck } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';

export default function MessageBubble({ sender, initials, color, time, outgoing = false, children }) {
  return (
    <div className={outgoing ? 'message-row outgoing' : 'message-row incoming'}>
      {!outgoing && <Avatar color={color} className="message-avatar">{initials}</Avatar>}
      <div className="message-content">
        {!outgoing && <div className="message-byline"><strong>{sender}</strong><span>{time}</span></div>}
        <div className="message-bubble">{children}</div>
        {outgoing && <div className="message-meta">{time} <CheckCheck size={15} /></div>}
      </div>
    </div>
  );
}
