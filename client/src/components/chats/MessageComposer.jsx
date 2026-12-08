import React, { useState } from 'react';
import { Send } from 'lucide-react';

export default function MessageComposer({ onSend }) {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending || !content.trim()) return;

    setError('');
    setSending(true);
    try {
      await onSend(content);
      setContent('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="composer-wrap">
      {error && <p className="chat-error" role="alert">{error}</p>}
      <form className="composer" onSubmit={handleSubmit}>
        <textarea rows={3} placeholder="Write a message..." aria-label="Write a message" value={content} onChange={(event) => setContent(event.target.value)} disabled={sending} />
        <button className="send-button" type="submit" aria-label="Send message" disabled={sending || !content.trim()}><Send size={18} /><span>{sending ? 'Sending...' : 'Send'}</span></button>
      </form>
      <div className="composer-hint"><span>Be kind. It’s always a good idea.</span></div>
    </div>
  );
}
