const GAME_VERSION = '2.0 pre-alpha pc-191813';

const LOBBY_TOPIC = 'pozzicube/v1/lobby';
let lobbySocket = null;
let isServerPublic = true;
let monPage = 0;
const liveServersMap = new Map();

(function initVersionLabel() {
  const menu = document.getElementById('mainMenu');
  if (!menu) return;
  const verEl = document.createElement('div');
  verEl.innerText = GAME_VERSION;
  verEl.style.cssText = 'position:fixed;right:2%;bottom:1.5%;color:#ffffff;font-size:clamp(11px,2.2vmin,14px);font-weight:normal;text-shadow:1px 1px 2px #000;pointer-events:none;z-index:95;';
  menu.appendChild(verEl);
})();

function getPresetDisplayName(rawPreset) {
  if (rawPreset === 'muhosrancsk') return 'мухосранск';
  if (rawPreset === 'muhosrancsk_snow') return 'мухосранск (зима)';
  return 'плоский мир 256';
}

function buildLobbyLine(isClosing) {
  const code = typeof mpRoomCode !== 'undefined' ? String(mpRoomCode) : '';
  const preset = typeof activeWorldPreset !== 'undefined' ? activeWorldPreset : 'default';
  const count = (isClosing || !isServerPublic) ? 0 : ((typeof remotePlayers !== 'undefined' ? remotePlayers.size : 0) + 1);
  return code + '|' + preset + '|' + count + '|' + Date.now();
}

function publishMqttText(sock, topicStr, msgStr) {
  if (!sock || sock.readyState !== WebSocket.OPEN) return;
  const tBytes = new TextEncoder().encode(topicStr);
  const mBytes = new TextEncoder().encode(msgStr);
  const remLen = 2 + tBytes.length + mBytes.length;
  const lenBytes = new Array();
  let x = remLen;
  do {
    let enc = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) enc |= 128;
    lenBytes.push(enc);
  } while (x > 0);
  const pkt = new Uint8Array(1 + lenBytes.length + remLen);
  pkt[0] = 0x30;
  for (let i = 0; i < lenBytes.length; i++) pkt[1 + i] = lenBytes.at(i);
  let pos = 1 + lenBytes.length;
  pkt[pos++] = (tBytes.length >> 8) & 0xFF;
  pkt[pos++] = tBytes.length & 0xFF;
  pkt.set(tBytes, pos); pos += tBytes.length;
  pkt.set(mBytes, pos);
  sock.send(pkt);
}
function ensureLobbyChannel(onReady) {
  if (lobbySocket && lobbySocket.readyState === WebSocket.OPEN) {
    if (onReady) onReady();
    return;
  }
  if (lobbySocket && lobbySocket.readyState === WebSocket.CONNECTING) return;

  lobbySocket = new WebSocket('wss://broker.emqx.io:8084/mqtt', 'mqtt');
  lobbySocket.binaryType = 'arraybuffer';

  lobbySocket.onopen = () => {
    const cid = 'pz_lob_' + Math.random().toString(36).slice(2, 9);
    const connPkt = new Uint8Array(14 + cid.length);
    connPkt[0] = 0x10; connPkt[1] = 12 + cid.length;
    connPkt[2] = 0; connPkt[3] = 4; connPkt.set([77, 81, 84, 84], 4);
    connPkt[8] = 4; connPkt[9] = 2; connPkt[10] = 0; connPkt[11] = 60;
    connPkt[12] = 0; connPkt[13] = cid.length;
    for (let i = 0; i < cid.length; i++) connPkt[14 + i] = cid.charCodeAt(i);
    lobbySocket.send(connPkt);

    setTimeout(() => {
      if (!lobbySocket || lobbySocket.readyState !== WebSocket.OPEN) return;
      const tBytes = new TextEncoder().encode(LOBBY_TOPIC);
      const subPkt = new Uint8Array(7 + tBytes.length);
      subPkt[0] = 0x82; subPkt[1] = 5 + tBytes.length;
      subPkt[2] = 0; subPkt[3] = 2; subPkt[4] = 0; subPkt[5] = tBytes.length;
      subPkt.set(tBytes, 6); subPkt[6 + tBytes.length] = 0;
      lobbySocket.send(subPkt);
      if (onReady) onReady();
    }, 180);
  };

  lobbySocket.onmessage = ev => {
    const buf = new Uint8Array(ev.data);
    let cursor = 0;
    while (cursor < buf.length) {
      const pktType = buf[cursor] & 0xF0;
      let idx = cursor + 1, mult = 1, remLen = 0;
      while (idx < buf.length) {
        const b = buf[idx++];
        remLen += (b & 127) * mult;
        mult *= 128;
        if ((b & 128) === 0) break;
      }
      const pktEnd = idx + remLen;
      if (pktType === 0x30 && pktEnd <= buf.length) {
        const tLen = (buf[idx] << 8) | buf[idx + 1];
        const line = new TextDecoder().decode(buf.slice(idx + 2 + tLen, pktEnd));
        const parts = line.split('|');
        if (parts.length >= 4 && parts.at(0)) {
          const code = parts.at(0), cnt = Number(parts.at(2));
          if (cnt <= 0) liveServersMap.delete(code);
          else liveServersMap.set(code, { code: code, preset: parts.at(1), players: cnt, seenAt: Date.now() });
        }
      }
      cursor = pktEnd;
    }
  };
}

setInterval(() => {
  if (typeof mpConnected !== 'undefined' && mpConnected && typeof mpIsHost !== 'undefined' && mpIsHost && isServerPublic) {
    ensureLobbyChannel(() => publishMqttText(lobbySocket, LOBBY_TOPIC, buildLobbyLine(false)));
  }
}, 3500);

if (typeof leaveMultiplayerRoom === 'function') {
  const prevLeaveLobby = leaveMultiplayerRoom;
  leaveMultiplayerRoom = function() {
    if (typeof mpIsHost !== 'undefined' && mpIsHost && lobbySocket && lobbySocket.readyState === WebSocket.OPEN) {
      publishMqttText(lobbySocket, LOBBY_TOPIC, buildLobbyLine(true));
    }
    prevLeaveLobby();
  };
}
(function initCustomMonitorScreen() {
  const mainMenu = document.getElementById('mainMenu');
  const mpBtn = document.getElementById('multiplayerBtn');
  if (!mainMenu || !mpBtn) return;

  const screen = document.createElement('div');
  screen.id = 'pozziMonitorScreen';
  screen.style.cssText = 'display:none;position:fixed;inset:0;z-index:96;pointer-events:auto;';

  const backBtn = document.createElement('button');
  backBtn.innerText = '←';
  backBtn.style.cssText = 'position:fixed;top:2%;left:8%;width:44px;height:36px;background:rgba(255,255,255,0.75);color:#111;border:1px solid #888;border-radius:4px;font-size:22px;font-weight:normal;cursor:pointer;';

  const prevPageBtn = document.createElement('button');
  prevPageBtn.innerText = '←';
  prevPageBtn.style.cssText = 'position:fixed;top:2%;left:17%;width:44px;height:36px;background:rgba(255,255,255,0.75);color:#111;border:1px solid #888;border-radius:4px;font-size:22px;font-weight:normal;cursor:pointer;';

  const nextPageBtn = document.createElement('button');
  nextPageBtn.innerText = '→';
  nextPageBtn.style.cssText = 'position:fixed;top:2%;left:30%;width:44px;height:36px;background:rgba(255,255,255,0.75);color:#111;border:1px solid #888;border-radius:4px;font-size:22px;font-weight:normal;cursor:pointer;';

  const rowsWrap = document.createElement('div');
  rowsWrap.style.cssText = 'position:fixed;top:11%;bottom:13%;left:20%;right:16%;display:flex;flex-direction:column;justify-content:space-between;gap:4px;';

  const rowEls = new Array();
  for (let i = 0; i < 10; i++) {
    const r = document.createElement('div');
    r.style.cssText = 'flex:1;background:rgba(235,235,245,0.82);border-radius:2px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;color:#111;font-size:clamp(11px,2.2vmin,14px);font-weight:normal;cursor:pointer;overflow:hidden;white-space:nowrap;';
    rowsWrap.appendChild(r);
    rowEls.push(r);
  }

  const createBtn = document.createElement('button');
  createBtn.innerText = 'создать сервер';
  createBtn.style.cssText = 'position:fixed;bottom:2%;left:4%;height:42px;padding:0 14px;background:rgba(245,245,250,0.92);color:#111;border:1px solid #999;border-radius:3px;font-size:clamp(11px,2.3vmin,15px);font-weight:normal;cursor:pointer;';

  const visBtn = document.createElement('button');
  const updVis = () => {
    visBtn.innerText = isServerPublic ? '🌐 в мониторинге' : 'скрыт';
    visBtn.style.background = isServerPublic ? 'rgba(35,209,22,0.85)' : 'rgba(90,90,100,0.88)';
  };
  visBtn.style.cssText = 'position:fixed;bottom:2%;left:calc(5% + 145px);height:42px;padding:0 10px;color:#fff;border:1px solid #fff;border-radius:3px;font-size:clamp(10px,2vmin,13px);font-weight:normal;cursor:pointer;';
  updVis();
  visBtn.onclick = e => { e.stopPropagation(); isServerPublic = !isServerPublic; updVis(); };

  const joinByNameBtn = document.createElement('button');
  joinByNameBtn.innerText = 'зайти по имени сервер';
  joinByNameBtn.style.cssText = 'position:fixed;bottom:2%;right:2%;height:42px;padding:0 14px;background:rgba(245,245,250,0.92);color:#111;border:1px solid #999;border-radius:3px;font-size:clamp(11px,2.3vmin,15px);font-weight:normal;cursor:pointer;';

  screen.appendChild(backBtn);
  screen.appendChild(prevPageBtn);
  screen.appendChild(nextPageBtn);
  screen.appendChild(rowsWrap);
  screen.appendChild(createBtn);
  screen.appendChild(visBtn);
  screen.appendChild(joinByNameBtn);
  mainMenu.appendChild(screen);
  function refreshMonitorRows() {
    const now = Date.now();
    for (const [code, srv] of liveServersMap) {
      if (now - srv.seenAt > 8500) liveServersMap.delete(code);
    }
    const list = Array.from(liveServersMap.values());
    const maxPage = Math.max(0, Math.ceil(list.length / 10) - 1);
    if (monPage > maxPage) monPage = maxPage;

    for (let i = 0; i < 10; i++) {
      const idx = monPage * 10 + i;
      const r = rowEls.at(i);
      const srv = list.at(idx);
      if (srv) {
        const titleHtml = typeof renderSafeFormattedHTML === 'function' ? renderSafeFormattedHTML(srv.code) : srv.code;
        r.innerHTML = '<span>' + titleHtml + '</span><span>Карта: ' + getPresetDisplayName(srv.preset) + '</span><span>Игроков: ' + srv.players + '</span>';
        r.onclick = e => {
          e.stopPropagation();
          screen.style.display = 'none';
          if (typeof openRoomChannel === 'function') openRoomChannel(srv.code, false, null, null);
        };
      } else {
        r.innerHTML = '';
        r.onclick = null;
      }
    }
  }

  let timer = null;
  function showMonitorScreen() {
    screen.style.display = 'block';
    ensureLobbyChannel();
    refreshMonitorRows();
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      if (screen.style.display === 'none') { clearInterval(timer); return; }
      refreshMonitorRows();
    }, 1000);
  }

  backBtn.onclick = e => { e.stopPropagation(); screen.style.display = 'none'; };
  prevPageBtn.onclick = e => { e.stopPropagation(); if (monPage > 0) { monPage--; refreshMonitorRows(); } };
  nextPageBtn.onclick = e => { e.stopPropagation(); monPage++; refreshMonitorRows(); };

  createBtn.onclick = e => {
    e.stopPropagation();
    const custom = prompt('Введите номер/название сервера (или оставьте случайный код):', typeof generateShortCode === 'function' ? generateShortCode() : '1234');
    if (custom === null) return;
    screen.style.display = 'none';
    if (typeof openRoomChannel === 'function') openRoomChannel(custom.trim() || generateShortCode(), true, null, null);
  };

  joinByNameBtn.onclick = e => {
    e.stopPropagation();
    const code = prompt('введите код/название сервера:');
    if (code && code.trim()) {
      screen.style.display = 'none';
      if (typeof openRoomChannel === 'function') openRoomChannel(code.trim(), false, null, null);
    }
  };

  setTimeout(() => {
    const openMon = e => { e.preventDefault(); e.stopPropagation(); showMonitorScreen(); };
    mpBtn.addEventListener('touchstart', openMon, { capture: true, passive: false });
    mpBtn.addEventListener('mousedown', openMon, { capture: true });
  }, 150);

  if (typeof openRoomControlPanel === 'function') {
    const prevCtrl = openRoomControlPanel;
    openRoomControlPanel = function() {
      prevCtrl();
      const box = document.getElementById('pozziRoomCtrl');
      if (box && typeof mpIsHost !== 'undefined' && mpIsHost) {
        const toggleMon = document.createElement('button');
        toggleMon.innerText = isServerPublic ? 'скрыть из мониторинга' : '🌐 показать в мониторинге';
        toggleMon.style.cssText = 'height:40px;background:#1eb814;color:#fff;border:1px solid #99ffaa;border-radius:5px;font-weight:normal;cursor:pointer;';
        toggleMon.onclick = () => {
          isServerPublic = !isServerPublic;
          updVis();
          ensureLobbyChannel(() => publishMqttText(lobbySocket, LOBBY_TOPIC, buildLobbyLine(!isServerPublic)));
          box.remove();
        };
        box.insertBefore(toggleMon, box.lastChild);
      }
    };
  }
})();

