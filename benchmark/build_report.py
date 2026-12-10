#!/usr/bin/env python3
"""Builds design-document.pdf (max 3 pages) from benchmark/results.json.

    python3 benchmark/build_report.py --setup "Server: <laptop>, Wi-Fi 5 GHz; client: <device>"

If results.json does not exist yet, the performance table is left as
clearly marked placeholders (no estimated numbers are ever written).
Requires: pip install reportlab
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
ap.add_argument('--setup', default='')
args = ap.parse_args()

data = None
if os.path.exists(args.results):
    data = json.load(open(args.results))

body = ParagraphStyle('b', fontName='Helvetica', fontSize=9, leading=11.2, spaceAfter=0)
bul = ParagraphStyle('bul', parent=body, leftIndent=9, bulletIndent=0, spaceAfter=0.6)
h1 = ParagraphStyle('h1', fontName='Helvetica-Bold', fontSize=15, leading=18, spaceAfter=3)
h2 = ParagraphStyle('h2', fontName='Helvetica-Bold', fontSize=10.5, leading=12.5, spaceBefore=7, spaceAfter=1.5,
                    textColor=colors.HexColor('#1f3a5f'))
cell = ParagraphStyle('c', parent=body, fontSize=7.8, leading=9.4)
cellb = ParagraphStyle('cb', parent=cell, fontName='Helvetica-Bold')
PEND = '<font color="#b00020"><b>[pending]</b></font>'

story = []
def H(t): story.append(Paragraph(t, h2))
def B(items):
    for t in items: story.append(Paragraph(t, bul, bulletText='•'))
def P(t): story.append(Paragraph(t, body))

story.append(Paragraph('Design Document – Real-Time Chat Application', h1))
P('CSEN 503 – client–server messaging over HTTP polling and WebSocket. Stack: React (Vite) clients on phones, '
  'Node.js/Express + <font face="Courier">ws</font> server and SQL Server on one laptop, same Wi-Fi / hotspot.')

H('1. Network / Link Layer')
B(['All devices share one local Wi-Fi (or phone hotspot); traffic never leaves the LAN. Phones open the Vite “Network” URL '
   '(e.g. <font face="Courier">http://192.168.x.x:5173</font>); Vite proxies <font face="Courier">/api</font> and <font face="Courier">/ws</font> to the server on port 3000, '
   'so a client needs no code or configuration change.',
   '<font face="Courier">GET /health</font> (via <font face="Courier">/api/health</font>) confirms a phone can reach the server. A phone on another network simply cannot connect.'])

H('2. Transport Layer')
B(['<b>TCP only</b> (Node <font face="Courier">http.Server</font> + <font face="Courier">ws</font>): ordering and reliability are required, so UDP was rejected. Each browser has its own TCP connection; the server handles many in parallel.',
   '<b>Bi-directional:</b> HTTP is request/response; WebSocket is full-duplex frames on the same port 3000 (HTTP Upgrade).',
   '<b>No loss:</b> a message is written to SQL Server before it is acknowledged or broadcast; the database is the source of truth.',
   '<b>No duplication:</b> WebSocket sends carry a <font face="Courier">clientMessageId</font>; the server keeps an in-memory receipt per (user, chat, id), so a retry after a network blip never inserts twice. Each socket also tracks the MessageIds it has been sent.',
   '<b>Closed / cut-off clients:</b> on <font face="Courier">close</font> the socket is removed from all rooms and empty rooms are deleted. '
   'A heartbeat (<font face="Courier">server/websocket/heartbeat.js</font>) pings every socket every 4 s and terminates any that did not answer the previous ping, '
   'so a phone that lost Wi-Fi without a close frame is dropped after 4–8 s and the connection count falls; other clients are unaffected.',
   '<b>Reconnect / offline sync:</b> after a drop the client reconnects (exponential back-off 0.5–10 s) and re-sends <font face="Courier">chat:join</font>; '
   'the server answers with the full authorised <font face="Courier">chat:history</font>, so missed messages appear without a manual refresh. HTTP clients just resume the 500 ms poll.'])

H('3. Application Layer – Two Protocols (selected on the home page)')
B(['<b>HTTP polling:</b> send = <font face="Courier">POST /chats/:id/messages {content}</font>; receive = <font face="Courier">GET /chats/:id</font> every 500 ms (JSON, cookie session on every request). '
   'Works anywhere HTTP works; latency is bounded by the poll interval and each client generates ~2 requests/s even when idle.',
   '<b>WebSocket:</b> <font face="Courier">ws://&lt;server&gt;/ws</font>; the express-session cookie is validated during the upgrade (401 if absent). '
   'Client→server: <font face="Courier">chat:join {chatId}</font>, <font face="Courier">message:send {chatId, clientMessageId, content}</font>. '
   'Server→client: <font face="Courier">chat:history</font>, <font face="Courier">message:new</font>, <font face="Courier">message:sent</font>, <font face="Courier">error</font>. '
   'Rooms are keyed by chatId; membership is re-checked on every send. Messages sent over HTTP reach WebSocket clients through a 500 ms database sync per room, so both protocols interoperate.',
   '<b>Encapsulation:</b> one logical message {MessageId, ChatId, SenderId, Content, SentAt (UTC)} for both protocols (WebSocket adds <font face="Courier">clientMessageId</font>); the UI normalises both. '
   'Malformed JSON, missing fields and non-members get explicit <font face="Courier">error</font> events / HTTP 4xx codes.'])

H('4. Additional Functionalities')
B(['<b>Registration &amp; persistent storage:</b> passwords are stored hashed (<font face="Courier">PWDENCRYPT</font>); login creates a cookie session. Users, Chats, ChatMembers and Messages are SQL Server tables with foreign keys, '
   'so history survives a server restart and is available from any device after login.',
   '<b>Group chat:</b> create a group from ≥ 2 other registered usernames (optional name); members can be added later by an existing member. One message reaches every member (poll or push); membership is enforced on every send path.'])

H('5. Real-time Server Metrics')
B(['<font face="Courier">GET /metrics</font> (UI page <b>Live metrics</b>, refreshed automatically) returns: active WebSocket connections, open chat rooms, total messages sent (HTTP + WebSocket), messages in the last minute, uptime. '
   'Connection count is read live from the <font face="Courier">ws</font> client set, so it rises on connect and falls when a socket closes or is terminated by the heartbeat. Counters are process-local and reset on restart.'])

# ---------------- Performance evaluation ----------------
H('6. Performance Evaluation')
meta = data['meta'] if data else None
n = meta['samplesPerCase'] if meta else None
setup_txt = args.setup.strip() or '<font color="#b00020"><b>[fill in: laptop model, Wi-Fi band/hotspot, client device]</b></font>'
where = ''
if meta:
    where = ('the benchmark client ran on the server laptop itself (loopback)' if meta['runFromServerHost']
             else 'the benchmark client ran on a separate device on the same LAN')
P('<b>Metrics.</b> (1) <b>End-to-end latency</b>: time from the sender starting a send until the <i>last</i> recipient has the message, '
  'measured with one monotonic clock (<font face="Courier">performance.now()</font>) in one benchmark process, so no clock synchronisation is needed; '
  '(2) <b>recipient HTTP requests per delivered message</b> (network overhead), counted at the client; '
  '(3) <b>delivery correctness</b>: lost and duplicated deliveries (target 0/0), cross-checked against the server’s <font face="Courier">/metrics</font> message counter.')
P('<b>Method &amp; setup.</b> <font face="Courier">benchmark/benchmark.js</font> logs in four throw-away users, creates one direct chat (sender + 1 recipient) and one group chat (sender + 3 recipients) and, for each of '
  'HTTP and WebSocket, sends %s messages per case (≥ 10 required) at random 0.3–0.8 s gaps so sends hit random phases of the 500 ms poll cycle. '
  'HTTP recipients poll <font face="Courier">GET /chats/:id</font> every 500 ms exactly like the UI; WebSocket recipients are joined and wait for <font face="Courier">message:new</font>. '
  'Latency therefore includes the membership check and the SQL Server insert. Setup: %s%s.'
  % (n if n else 'N', setup_txt, ('; ' + where) if where else ''))

def f(v): return '%g' % v
hdr = ['Protocol', 'Chat (recipients)', 'n', 'Mean', 'Median', 'p95', 'Min–Max', 'Std', 'Req/msg', 'Lost/Dup']
rows = [[Paragraph('<b>%s</b>' % h, cellb) for h in hdr]]
order = [('httpDirect', 'HTTP polling', 'Direct (1)'), ('httpGroup', 'HTTP polling', 'Group (3)'),
         ('wsDirect', 'WebSocket', 'Direct (1)'), ('wsGroup', 'WebSocket', 'Group (3)')]
for key, proto, chat in order:
    if data:
        c = data['cases'][key]; L = c['latencyMs']
        rows.append([Paragraph(x, cell) for x in [proto, chat, str(L['n']), f(L['mean']), f(L['median']), f(L['p95']),
                     '%s–%s' % (f(L['min']), f(L['max'])), f(L['stdev']), f(c['recipientHttpRequestsPerMessage']),
                     '%d / %d' % (c['lostDeliveries'], c['duplicatedDeliveries'])]])
    else:
        rows.append([Paragraph(x, cell) for x in [proto, chat] + ['<font color="#b00020"><b>TBD</b></font>'] * 8])
tbl = Table(rows, colWidths=[2.3*cm, 2.3*cm, 0.9*cm, 1.2*cm, 1.4*cm, 1.2*cm, 2.4*cm, 1.3*cm, 1.7*cm, 1.9*cm], repeatRows=1)
tbl.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.4, colors.grey), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#e6edf5')),
                         ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('TOPPADDING', (0, 0), (-1, -1), 1.5), ('BOTTOMPADDING', (0, 0), (-1, -1), 1.5)]))
story.append(Spacer(1, 3))
story.append(KeepTogether([Paragraph('<b>Table 1.</b> Latency in ms (sender → last recipient); Req/msg = HTTP requests issued by recipients per delivered message.', cell), Spacer(1, 2), tbl]))
story.append(Spacer(1, 3))

if data:
    c = data['cases']
    hd, hg, wd, wg = (c[k] for k in ('httpDirect', 'httpGroup', 'wsDirect', 'wsGroup'))
    ratio = hd['latencyMs']['mean'] / wd['latencyMs']['mean'] if wd['latencyMs']['mean'] else float('nan')
    lost = sum(x['lostDeliveries'] for x in c.values()); dup = sum(x['duplicatedDeliveries'] for x in c.values())
    d = meta.get('serverMetricsDelta')
    chk = ''
    if d:
        chk = (' The server’s <font face="Courier">/metrics</font> counter rose by %d messages (expected %d).' % (d['observedMessages'], d['expectedMessages']))
    P('<b>Results.</b> WebSocket delivered a direct-chat message in %s ms on average (median %s, p95 %s) against %s ms for HTTP polling (%s× %s). '
      'HTTP latency is dominated by the 500 ms poll interval: a message arriving at a random point of the cycle waits 0–500 ms plus request time, observed range %s–%s ms; '
      'WebSocket pushes immediately, so its latency is essentially the database insert plus network time (standard deviation %s ms vs %s ms for HTTP). '
      'Each HTTP recipient issued %s requests per delivered message in the direct chat, WebSocket recipients none after the upgrade. '
      '<b>Direct vs group:</b> with 3 recipients instead of 1, mean latency was %s ms (HTTP) and %s ms (WebSocket), versus %s ms and %s ms for direct chat; '
      'the group figure is the time until the <i>slowest</i> of three recipients, and HTTP polling issued %s requests per message in total (3 pollers) against %s for direct. '
      '<b>Correctness:</b> %d lost and %d duplicated deliveries across all cases.%s'
      % (f(wd['latencyMs']['mean']), f(wd['latencyMs']['median']), f(wd['latencyMs']['p95']), f(hd['latencyMs']['mean']),
         ('%.1f' % ratio), ('lower' if ratio >= 1 else 'higher'), f(hd['latencyMs']['min']), f(hd['latencyMs']['max']),
         f(wd['latencyMs']['stdev']), f(hd['latencyMs']['stdev']), f(hd['recipientHttpRequestsPerMessage']),
         f(hg['latencyMs']['mean']), f(wg['latencyMs']['mean']), f(hd['latencyMs']['mean']), f(wd['latencyMs']['mean']),
         f(hg['recipientHttpRequestsPerMessage']), f(hd['recipientHttpRequestsPerMessage']), lost, dup, chk))
else:
    P('<b>Results.</b> %s – to be written after running <font face="Courier">node benchmark/benchmark.js</font> and rebuilding this report; no values are estimated.' % PEND)

H('7. Demo Checklist Mapping')
B(['All clients connect → Network URL + <font face="Courier">/health</font>; Live metrics page shows the connection count. '
   'Cut-off client → airplane-mode a phone; count drops within ≈ 8 s, others keep chatting. '
   'Instant sync → send while a phone is offline; on reconnect <font face="Courier">chat:history</font> restores the messages.',
   'No loss / duplication → database-first writes + <font face="Courier">clientMessageId</font> receipts. Two protocols → selectable on the home page. Two extra features → registration + SQL Server storage, group chat.'])

H('8. Known Limitations')
B(['<b>Registration / storage:</b> sessions are in server memory, so a server restart logs everyone out (data is kept); the WebSocket receipt map is also lost on restart. HTTP/WS run unencrypted on the LAN (no TLS), so passwords and messages are not protected from LAN sniffing; no password reset or username change.',
   '<b>Group chat:</b> members can be added but not removed and cannot leave; no admin roles, rename or read receipts.',
   '<b>Connections &amp; metrics:</b> a WebSocket is opened only while a chat page is open, and HTTP-polling clients are stateless, so the connection count equals open WebSocket chat pages, not logged-in phones. The chat list is not pushed in WebSocket mode.',
   '<b>Offline handling:</b> the client has no heartbeat or <font face="Courier">online</font> listener; it relies on the browser closing the socket and then reconnects with back-off (up to 10 s). Messages that were not acknowledged within 15 s must be re-sent by the user.',
   '<b>Measurements:</b> results come from a scripted client, not from phone browsers; Wi-Fi conditions and SQL Server load affect absolute values.'])

doc = SimpleDocTemplate(args.out, pagesize=A4, leftMargin=1.6*cm, rightMargin=1.6*cm, topMargin=1.3*cm, bottomMargin=1.2*cm,
                        title='Design Document – Real-Time Chat Application', author='CSEN 503 Team')
doc.build(story)
from pypdf import PdfReader
pages = len(PdfReader(args.out).pages)
print('wrote', os.path.abspath(args.out), '- pages:', pages)
if pages > 3:
    sys.exit('ERROR: report exceeds 3 pages')
