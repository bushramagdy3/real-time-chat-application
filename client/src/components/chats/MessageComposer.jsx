import React from 'react';
import { Image, Paperclip, Send, Smile } from 'lucide-react';

export default function MessageComposer() {
  return (
    <div className="composer-wrap">
      <div className="composer">
        <button className="icon-button" type="button" aria-label="Attach a file"><Paperclip size={20} /></button>
        <input type="text" placeholder="Write a message..." aria-label="Write a message" />
        <button className="icon-button composer-extra" type="button" aria-label="Add an image"><Image size={19} /></button>
        <button className="icon-button composer-extra" type="button" aria-label="Add an emoji"><Smile size={19} /></button>
        <button className="send-button" type="button" aria-label="Send message"><Send size={18} /><span>Send</span></button>
      </div>
      <div className="composer-hint"><span>Be kind. It’s always a good idea.</span><span>Made for staying close <span aria-hidden="true">✳</span></span></div>
    </div>
  );
}
