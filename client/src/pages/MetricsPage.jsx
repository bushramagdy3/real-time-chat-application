import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/metrics.css';

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return `${days}d ${hours}h ${minutes}m ${remainingSeconds}s`;
}

export default function MetricsPage() {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let inFlight = false;
    const controller = new AbortController();

    async function loadMetrics() {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await fetch('/api/metrics', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Metrics request failed');
        const data = await response.json();
        if (active) {
          setMetrics(data);
          setError('');
        }
      } catch (requestError) {
        if (active) setError('Unable to load metrics. Retrying automatically.');
      } finally {
        inFlight = false;
      }
    }

    loadMetrics();
    const timer = setInterval(loadMetrics, 1000);
    return () => {
      active = false;
      clearInterval(timer);
      controller.abort();
    };
  }, []);

  const items = metrics && [
    ['Active WebSocket connections', metrics.activeWebSocketConnections],
    ['Total messages sent', metrics.messagesSentTotal],
    ['Messages sent during the last minute', metrics.messagesSentLastMinute],
    ['Open WebSocket chat rooms', metrics.openChatRooms],
    ['Server uptime', formatUptime(metrics.uptimeSeconds)],
  ];

  return (
    <main className="metrics-screen">
      <div className="metrics-page">
        <Link className="metrics-back" to="/">← Back to home</Link>
        <p className="eyebrow">SERVER MONITORING</p>
        <h1>Live metrics</h1>
        <p>Updates every second. Message counts reset when the server restarts.</p>
        {!metrics && !error && <p role="status">Loading metrics...</p>}
        {error && <p className="metrics-error" role="alert">{error}</p>}
        {items && (
          <dl className="metrics-grid" aria-label="Current server metrics">
            {items.map(([label, value]) => (
              <div className="message-bubble metrics-card" key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </main>
  );
}
