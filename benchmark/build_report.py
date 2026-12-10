#!/usr/bin/env python3
"""Builds design-document.pdf from benchmark/results.json.

Rubric format rules: PDF, max 3 pages, single-spaced, 11-12 pt font, bullets.
All text (tables included) is 11 pt; the script fails if the PDF exceeds 3 pages.

    python3 benchmark/build_report.py
Requires: pip install reportlab pypdf
"""
import argparse, json, os, sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--results', default=os.path.join(HERE, 'results.json'))
ap.add_argument('--out', default=os.path.join(HERE, '..', 'design-document.pdf'))
args = ap.parse_args()
data = json.load(open(args.results))
meta, cases = data['meta'], data['cases']

FS = 11
body = ParagraphStyle('b', fontName='Helvetica', fontSize=FS, leading=FS * 1.2)
bul = ParagraphStyle('bul', parent=body, leftIndent=11, bulletIndent=1, bulletFontSize=FS)
sub = ParagraphStyle('sub', parent=body, leftIndent=24, bulletIndent=14, bulletFontSize=FS)
h1 = ParagraphStyle('h1', fontName='Helvetica-Bold', fontSize=12, leading=14, spaceAfter=1)
h2 = ParagraphStyle('h2', fontName='Helvetica-Bold', fontSize=12, leading=13.5, spaceBefore=4, spaceAfter=1,
                    textColor=colors.HexColor('#1f3a5f'))
cell = ParagraphStyle('c', parent=body, leading=FS * 1.2)
cellb = ParagraphStyle('cb', parent=cell, fontName='Helvetica-Bold')

story = []
C = lambda t: '<font face="Courier" size="11">%s</font>' % t   # monospace token, 11 pt


def H(t): story.append(Paragraph(t, h2))
def B(*items):
    for t in items: story.append(Paragraph(t, bul, bulletText='•'))
def S(*items):
    for t in items: story.append(Paragraph(t, sub, bulletText='–'))


def grid(rows, widths, header=True):
    t = Table(rows, colWidths=[w * cm for w in widths], repeatRows=1 if header else 0)
    st = [('GRID', (0, 0), (-1, -1), 0.4, colors.grey), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
          ('TOPPADDING', (0, 0), (-1, -1), 0.8), ('BOTTOMPADDING', (0, 0), (-1, -1), 1.2),
          ('LEFTPADDING', (0, 0), (-1, -1), 3), ('RIGHTPADDING', (0, 0), (-1, -1), 3)]
    if header: st.append(('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#e6edf5')))
    t.setStyle(TableStyle(st))
    return t


story.append(Paragraph('Design Document – Real-Time Chat Application (CSEN 503)', h1))
story.append(Paragraph('React (Vite) web clients on phones, a Node.js/Express + <b>ws</b> server and SQL Server on one laptop, '
                       'all on one local Wi-Fi / hotspot. Two application-layer protocols: HTTP polling and WebSocket.', body))

# ------------------------------------------------------------------ 1
H('1. Network / Link and Transport Layers')
B('<b>LAN only:</b> phones open the Vite “Network” URL (e.g. %s). Vite proxies %s and %s to the server on port 3000, so no code or configuration is edited on a phone. '
  '%s confirms a phone can reach the server.' % (C('http://192.168.x.x:5173'), C('/api'), C('/ws'), C('GET /health')),
  '<b>TCP only</b> (Node %s + ws): ordering and reliability are required, so UDP was rejected. Each client has its own TCP connection; the server serves them in parallel.' % C('http.Server'),
  '<b>No loss:</b> a message is written to SQL Server before it is acknowledged or broadcast; the database is the source of truth.',
  '<b>No duplication:</b> every WebSocket send carries a %s; the server keeps an in-memory receipt per (user, chat, id), so a retry never inserts twice. Each socket also remembers the MessageIds it was sent.' % C('clientMessageId'),
  '<b>Cut-off clients:</b> on close a socket leaves all rooms and empty rooms are deleted. A heartbeat pings every socket every 4 s and terminates any that missed the previous ping, so a phone in airplane mode is dropped after 4–8 s and the connection count falls; other clients are unaffected.',
  '<b>Reconnect / offline sync:</b> a dropped client reconnects with back-off (0.5–10 s) and sends %s; the server answers with the full authorised %s, so missed messages appear without a refresh. HTTP clients simply resume their 500 ms poll.' % (C('chat:join'), C('chat:history')))

# ------------------------------------------------------------------ 2
H('2. Application Layer – Two Protocols')
story.append(Paragraph('<b>Protocol A – HTTP polling</b> (HTTP/1.1, JSON bodies, cookie session on every request)', body))
S('<b>Messages:</b> send = %s with body %s → 201; receive = %s every 500 ms → %s (members and all messages); list chats = %s.' % (
  C('POST /chats/:id/messages'), C('{content}'), C('GET /chats/:id'), C('{chat, userId}'), C('GET /chats')),
  '<b>Rules:</b> %s must be a non-empty string; the user must be a chat member. Errors use HTTP codes (400 bad input, 401 not logged in, 404 not a member / unknown chat, 500 server).' % C('content'))
story.append(Paragraph('<b>Protocol B – WebSocket</b> (JSON text frames, one event per frame, field %s names the event)' % C('type'), body))
S('<b>URL:</b> %s through the Vite proxy (or %s directly). The express-session cookie is checked during the HTTP Upgrade; no valid session → HTTP 401, no socket.' % (C('ws://&lt;host&gt;:5173/ws'), C('ws://&lt;host&gt;:3000/ws')),
  '<b>Client → server:</b> %s – enter the chat room and ask for its history; %s – send a message (must join first).' % (C('chat:join {chatId}'), C('message:send {chatId, clientMessageId, content}')),
  '<b>Server → client:</b> %s – all authorised messages, sent after a join; %s – a new message pushed to every member in the room; %s – acknowledgement to the sender; %s – explicit failure.' % (
      C('chat:history {chatId, messages[]}'), C('message:new {chatId, messageId, senderId, content, createdAt, clientMessageId}'),
      C('message:sent {clientMessageId, messageId}'), C('error {message}')),
  '<b>Rules:</b> frames ≤ 64 KB; %s is a positive integer; membership is re-checked on every send; malformed JSON, unknown %s, empty content or a non-member get an %s event and the socket stays open.' % (C('chatId'), C('type'), C('error')))

fields_intro = (Paragraph('<b>Message fields</b> (stored once in SQL Server; HTTP uses these PascalCase names, WebSocket events use camelCase, and SentAt is sent as createdAt):', body))
fields = [
    ('MessageId', 'Integer, unique, assigned by the database when the row is inserted; increasing order, used to detect duplicates.'),
    ('ChatId', 'Integer id of the direct or group chat the message belongs to; selects the room and the recipients.'),
    ('SenderId', 'Integer UserId of the author, taken from the login session on the server (a client cannot fake it).'),
    ('Content', 'The text exactly as typed (UTF-8): newlines, quotes, Arabic and special characters are kept unchanged.'),
    ('SentAt', 'UTC time assigned by the server on insert (sent as an ISO-8601 string in WebSocket events); used for ordering.'),
    ('clientMessageId', 'WebSocket only: UUID string made by the sender; the idempotency key for retries, echoed back so the sender can match its pending bubble.'),
]
rows = [[Paragraph('<b>Field</b>', cellb), Paragraph('<b>Meaning</b>', cellb)]] + \
       [[Paragraph(C(a) if False else '<font face="Courier" size="11">%s</font>' % a, cell), Paragraph(b, cell)] for a, b in fields]
story.append(KeepTogether([fields_intro, Spacer(1, 1.5), grid(rows, [4.1, 13.7])]))
story.append(Spacer(1, 2))
B('<b>How the protocols differ:</b> HTTP is request/response, so the client pulls every 500 ms (latency ≤ poll interval + processing, about 2 requests per second per idle client, repeated headers) but works through any HTTP proxy. '
  'WebSocket keeps one full-duplex TCP connection after the upgrade, so the server pushes instantly and idle clients cost nothing. '
  'Both share one message object and one database; messages sent over HTTP reach WebSocket rooms through a 500 ms database sync, so the two protocols interoperate.')

# ------------------------------------------------------------------ 3
H('3. Additional Functionalities')
story.append(Paragraph('<b>A. Registration and persistent storage</b>', body))
S('<b>What:</b> users register and log in; all users, chats and messages survive restarts and are available from any device after login.',
  '<b>How / design decision:</b> passwords are stored hashed (%s) in %s; login creates a cookie session. Four tables (Users, Chats, ChatMembers, Messages) with foreign keys; the database is the single source of truth, so the server keeps no message state of its own.' % (C('PWDENCRYPT'), 'SQL Server'),
  '<b>Known limits:</b> sessions live in server memory (a restart logs everyone out; data is kept); no TLS on the LAN; no password reset or username change.')
story.append(Paragraph('<b>B. Group chat</b>', body))
S('<b>What:</b> create a group from ≥ 2 other registered usernames (optional name) and add members later; every message reaches every member.',
  '<b>How / design decision:</b> one stored copy of each message per chat, linked to a membership table (ChatMembers), instead of one copy per member; membership is checked on every read and send, so non-members never receive anything.',
  '<b>Known limits:</b> members cannot be removed or leave; no admin roles, renaming or read receipts.')

# ------------------------------------------------------------------ 4
H('4. Real-Time Server Metrics')
B('%s (and the auto-refreshing <b>Live metrics</b> page) shows: active WebSocket connections, open chat rooms, total messages sent (HTTP + WebSocket), messages in the last minute, uptime. '
  'The connection count is read from the live ws client set, so it changes on connect, close or heartbeat timeout; counters reset on restart.' % C('GET /metrics'))

# ------------------------------------------------------------------ 5
H('5. Performance Evaluation')
lat = lambda k: cases[k]['latencyMs']
n = meta['samplesPerCase']
mb = meta.get('messageBytes')
size_txt = ('single-line plain-text message of %d–%d bytes (e.g. %s)' % (mb['min'], mb['max'], C('bench-ab12c-ws-direct-7'))) if mb else 'single-line plain-text message'
same = meta['runFromServerHost']
B('<b>Metrics:</b> (1) latency \u2013 time from the sender starting a send until the <i>last</i> recipient has the message, measured with one monotonic clock (%s) so no clock sync is needed; '
  '(2) HTTP requests a recipient issues per delivered message (network overhead); (3) reliability \u2013 lost and duplicated deliveries, cross-checked with %s.' % (C('performance.now()'), C('/metrics')),
  '<b>Setup:</b>')
S('<b>Message size:</b> %s.' % size_txt,
  '<b>Clients:</b> direct chat = 2 (1 sender + 1 recipient); group chat = 4 (1 sender + 3 recipients).',
  '<b>Protocols:</b> HTTP polling (recipients poll every %d ms like the web UI) and WebSocket (recipients joined, waiting for %s).' % (meta['pollIntervalMs'], C('message:new')),
  '<b>Network / distance:</b> %s.' % ('server and benchmark client on the <b>same laptop</b> (ASUS Vivobook 14, SQL Server Express, Node.js) over loopback: distance = none, no Wi-Fi delay included'
      if same else 'benchmark client on a separate device on the same LAN as the server'),
  '<b>Samples:</b> %d messages per case (\u2265 10 required), sent at random 0.3\u20130.8 s gaps so sends hit every phase of the poll cycle. Latency includes the membership check and the SQL Server insert.' % n)

hdr = ['Case', 'n', 'Mean', 'Median', 'p95', 'Min–Max', 'Std', 'Req/msg', 'Lost/Dup']
rows = [[Paragraph('<b>%s</b>' % h, cellb) for h in hdr]]
f = lambda v: '%g' % v
for key, label in [('httpDirect', 'HTTP direct'), ('httpGroup', 'HTTP group'), ('wsDirect', 'WS direct'), ('wsGroup', 'WS group')]:
    c = cases[key]; L = c['latencyMs']
    rows.append([Paragraph(x, cell) for x in [label, str(L['n']), f(L['mean']), f(L['median']), f(L['p95']),
                 '%s–%s' % (f(L['min']), f(L['max'])), f(L['stdev']), f(c['recipientHttpRequestsPerMessage']),
                 '%d / %d' % (c['lostDeliveries'], c['duplicatedDeliveries'])]])
story.append(KeepTogether([
    Paragraph('<b>Table 1.</b> Latency in ms (sender → last recipient); Req/msg = recipient HTTP requests per delivered message.', body),
    Spacer(1, 1.5), grid(rows, [2.7, 0.8, 1.4, 1.7, 1.3, 2.8, 1.3, 1.9, 1.9])]))
story.append(Spacer(1, 2))

hd, hg, wd, wg = (lat(k) for k in ('httpDirect', 'httpGroup', 'wsDirect', 'wsGroup'))
lost = sum(c['lostDeliveries'] for c in cases.values()); dup = sum(c['duplicatedDeliveries'] for c in cases.values())
d = meta.get('serverMetricsDelta')
B('<b>Latency:</b> WebSocket %s ms mean vs %s ms for HTTP polling (%.1f× lower). HTTP waits 0–500 ms for the next poll (observed %s–%s ms, std %s ms); WebSocket pushes immediately (std %s ms).' % (
    f(wd['mean']), f(hd['mean']), hd['mean'] / wd['mean'], f(hd['min']), f(hd['max']), f(hd['stdev']), f(wd['stdev'])),
  '<b>Overhead:</b> each HTTP recipient made %s requests per message (direct) and the three group pollers %s in total; WebSocket recipients made none after the upgrade.' % (
    f(cases['httpDirect']['recipientHttpRequestsPerMessage']), f(cases['httpGroup']['recipientHttpRequestsPerMessage'])),
  '<b>Direct vs group:</b> with 3 recipients HTTP rose from %s to %s ms (the slowest of three independent poll phases decides), WebSocket stayed at %s vs %s ms (one push to all).' % (
    f(hd['mean']), f(hg['mean']), f(wg['mean']), f(wd['mean'])),
  '<b>Reliability:</b> %d lost and %d duplicated deliveries in all cases%s.' % (lost, dup, (' (server counter rose by %d, expected %d)' % (d['observedMessages'], d['expectedMessages'])) if d else ''),
  '<b>Limit:</b> a scripted client on localhost; real phones add Wi-Fi delay and variation, so absolute values would be higher.')

doc = SimpleDocTemplate(args.out, pagesize=A4, leftMargin=1.6 * cm, rightMargin=1.6 * cm, topMargin=1.3 * cm, bottomMargin=1.2 * cm,
                        title='Design Document – Real-Time Chat Application', author='CSEN 503 Team')
doc.build(story)
from pypdf import PdfReader
pages = len(PdfReader(args.out).pages)
print('wrote', os.path.abspath(args.out), '- pages:', pages)
if pages > 3:
    sys.exit('ERROR: report exceeds 3 pages')
