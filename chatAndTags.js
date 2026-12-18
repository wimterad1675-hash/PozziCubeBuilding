function escapeChatHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function parseNickColorOnly(rawNick) {
  let clean = escapeChatHtml(String(rawNick || 'Игрок').replace(/\[\/?img[^\]]*\]/gi, '').slice(0, 42));
  clean = clean.replace(/\[color=(#[0-9a-fA-F]{3,6}|[a-zA-Z]{3,15})\](.*?)\[\/color\]/gi, '<span style="color:$1">$2</span>');
  return clean;
}

function parseChatMessageSafe(rawMsg) {
  let clean = escapeChatHtml(String(rawMsg || '').slice(0, 140));
  clean = clean.replace(/\[color=(#[0-9a-fA-F]{3,6}|[a-zA-Z]{3,15})\](.*?)\[\/color\]/gi, '<span style="color:$1">$2</span>');
  clean = clean.replace(/\[img\](https?:\/\/[^\s"'<>]+?\.(?:png|jpg|jpeg|gif|webp))\[\/img\]/gi, (m, url) => {
    return '<img src="' + url + '" referrerpolicy="no-referrer" style="max-width:88px;max-height:56px;vertical-align:middle;border-radius:4px;margin:2px 0;" onerror="this.style.display=\'none\'">';
  });
  return clean;
}

const chatLogBox = document.createElement('div');
chatLogBox.style.cssText = 'position:fixed;left:2%;top:13%;width:44vw;max-width:300px;max-height:29vh;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:3px;pointer-events:none;z-index:24;';

const gameHudChat = document.getElementById('gameHud');
if (gameHudChat) gameHudChat.appendChild(chatLogBox);

function appendChatLine(htmlText, isSystem) {
  const line = document.createElement('div');
  line.style.cssText = 'background:rgba(0,0,0,0.48);color:' + (isSystem ? '#ffeb7a' : '#ffffff') + ';padding:3px 6px;border-radius:4px;font-size:clamp(10px,2.1vmin,13px);line-height:1.25;word-break:break-word;text-shadow:1px 1px 1px #000;';
  line.innerHTML = htmlText;
  chatLogBox.appendChild(line);
  while (chatLogBox.children.length > 7) chatLogBox.removeChild(chatLogBox.firstChild);
  setTimeout(() => { if (line.parentNode) line.style.opacity = '0.65'; }, 12000);
}
(function initChatControls() {
  if (!gameHudChat) return;

  const chatBtn = document.createElement('button');
  chatBtn.id = 'chatOpenBtn';
  chatBtn.innerText = 'чат';
  chatBtn.style.cssText = 'position:fixed;top:2%;left:calc(6% + 50px + 8vmin);width:8vmin;height:8vmin;min-width:44px;min-height:44px;background:rgba(0,0,0,0.65);border:2px solid rgba(255,255,255,0.45);border-radius:6px;color:#ffffff;font-size:clamp(9px,2vmin,12px);display:flex;align-items:center;justify-content:center;padding:2px;box-sizing:border-box;z-index:26;cursor:pointer;';
  gameHudChat.appendChild(chatBtn);

  const modal = document.createElement('div');
  modal.style.cssText = 'display:none;position:fixed;top:16%;left:50%;transform:translateX(-50%);width:84vw;max-width:420px;background:rgba(0,0,0,0.88);border:2px solid #555;border-radius:8px;padding:12px;z-index:115;flex-direction:column;gap:8px;box-sizing:border-box;';

  const top = document.createElement('div');
  top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;color:#ddd;font-size:12px;';
  top.innerHTML = '<span>Чат ([color=#ff5555]текст[/color], [img]https://...png[/img])</span>';

  const closeB = document.createElement('button');
  closeB.innerText = '✕';
  closeB.style.cssText = 'background:#cc1111;color:#fff;border:1px solid #fff;width:28px;height:28px;border-radius:4px;cursor:pointer;';
  const hideM = e => { if (e) { e.preventDefault(); e.stopPropagation(); } modal.style.display = 'none'; };
  closeB.addEventListener('touchstart', hideM, { passive: false });
  closeB.addEventListener('mousedown', hideM);
  top.appendChild(closeB);

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:6px;';

  const inp = document.createElement('input');
  inp.type = 'text';
  inp.maxLength = 140;
  inp.placeholder = 'Написать в чат...';
  inp.style.cssText = 'flex:1;height:38px;background:rgba(255,255,255,0.15);border:1px solid #888;border-radius:4px;color:#fff;padding:0 8px;font-size:14px;outline:none;';
  inp.addEventListener('touchstart', e => e.stopPropagation());
  inp.addEventListener('mousedown', e => e.stopPropagation());

  const sendB = document.createElement('button');
  sendB.innerText = 'Отпр';
  sendB.style.cssText = 'width:62px;height:38px;background:#078707;color:#fff;border:1px solid #55ff55;border-radius:4px;font-weight:bold;cursor:pointer;';

  function submitChat(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const txt = inp.value.trim();
    if (!txt) return;
    const nickEl = document.getElementById('nickInput');
    const myNick = nickEl && nickEl.value.trim() ? nickEl.value.trim() : 'Игрок';
    appendChatLine('<b>' + parseNickColorOnly(myNick) + ':</b> ' + parseChatMessageSafe(txt), false);
    if (typeof mpConnected !== 'undefined' && mpConnected && typeof broadcastPacket === 'function') {
      broadcastPacket({ type: 'C30_ChatMsg', nick: myNick, text: txt });
    }
    inp.value = '';
    modal.style.display = 'none';
  }

  sendB.addEventListener('touchstart', submitChat, { passive: false });
  sendB.addEventListener('mousedown', submitChat);
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') submitChat(e); };

  row.appendChild(inp); row.appendChild(sendB);
  modal.appendChild(top); modal.appendChild(row);
  gameHudChat.appendChild(modal);

  const toggleM = e => {
    e.preventDefault(); e.stopPropagation();
    const show = modal.style.display !== 'flex';
    modal.style.display = show ? 'flex' : 'none';
    if (show) setTimeout(() => inp.focus(), 50);
  };
  chatBtn.addEventListener('touchstart', toggleM, { passive: false });
  chatBtn.addEventListener('mousedown', toggleM);
})();
const knownChatPlayers = new Map();

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected || typeof remotePlayers === 'undefined') {
    if (knownChatPlayers.size > 0) knownChatPlayers.clear();
    return;
  }
  for (const [id, rp] of remotePlayers) {
    if (!knownChatPlayers.has(id)) {
      const nHtml = parseNickColorOnly(rp.nick || 'Игрок');
      knownChatPlayers.set(id, nHtml);
      appendChatLine('<span style="color:#55ff55;">+ ' + nHtml + ' зашёл на сервер</span>', true);
    }
  }
  for (const [id, nHtml] of knownChatPlayers) {
    if (!remotePlayers.has(id)) {
      knownChatPlayers.delete(id);
      appendChatLine('<span style="color:#ff8866;">- ' + nHtml + ' вышел с сервера</span>', true);
    }
  }
}, 400);

if (typeof handleIncomingPacket === 'function') {
  const prevHandleChat = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (pkt && pkt.type === 'C30_ChatMsg') {
      const rp = typeof remotePlayers !== 'undefined' ? remotePlayers.get(senderId) : null;
      const nHtml = parseNickColorOnly((rp && rp.nick) ? rp.nick : (pkt.nick || 'Игрок'));
      appendChatLine('<b>' + nHtml + ':</b> ' + parseChatMessageSafe(pkt.text), false);
      return;
    }
    prevHandleChat(senderId, pkt);
  };
}
const nameTagsLayer = document.createElement('div');
nameTagsLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:18;';
if (gameHudChat) gameHudChat.appendChild(nameTagsLayer);
const playerTagEls = new Map();

function update3DNameTags(vpMatrix) {
  if (typeof mpConnected === 'undefined' || !mpConnected || typeof remotePlayers === 'undefined' || remotePlayers.size === 0) {
    for (const el of playerTagEls.values()) el.style.display = 'none';
    return;
  }
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;

  for (const [id, el] of playerTagEls) {
    if (!remotePlayers.has(id)) { el.remove(); playerTagEls.delete(id); }
  }

  for (const [id, rp] of remotePlayers) {
    let tag = playerTagEls.get(id);
    if (!tag) {
      tag = document.createElement('div');
      tag.style.cssText = 'position:absolute;transform:translate(-50%,-100%);background:rgba(0,0,0,0.45);padding:1px 6px;border-radius:4px;color:#fff;font-size:12px;font-weight:bold;white-space:nowrap;text-shadow:1px 1px 2px #000;';
      nameTagsLayer.appendChild(tag);
      playerTagEls.set(id, tag);
    }
    const nHtml = parseNickColorOnly(rp.nick || 'Игрок');
    if (tag.dataset.raw !== nHtml) { tag.innerHTML = nHtml; tag.dataset.raw = nHtml; }

    const rx = (rp.curX !== undefined ? rp.curX : rp.x) - lastBuildPos.x;
    const ry = ((rp.curY !== undefined ? rp.curY : rp.y) + 0.55) - lastBuildPos.y;
    const rz = (rp.curZ !== undefined ? rp.curZ : rp.z) - lastBuildPos.z;
    if (Math.hypot(rx, ry, rz) > 45) { tag.style.display = 'none'; continue; }

    const cx = rx * vpMatrix.at(0) + ry * vpMatrix.at(4) + rz * vpMatrix.at(8) + vpMatrix.at(12);
    const cy = rx * vpMatrix.at(1) + ry * vpMatrix.at(5) + rz * vpMatrix.at(9) + vpMatrix.at(13);
    const cw = rx * vpMatrix.at(3) + ry * vpMatrix.at(7) + rz * vpMatrix.at(11) + vpMatrix.at(15);

    if (cw <= 0.1) { tag.style.display = 'none'; continue; }
    const sx = (cx / cw * 0.5 + 0.5) * w;
    const sy = (-cy / cw * 0.5 + 0.5) * h;
    if (sx < -50 || sx > w + 50 || sy < -50 || sy > h + 50) { tag.style.display = 'none'; continue; }

    tag.style.display = 'block';
    tag.style.left = sx.toFixed(1) + 'px';
    tag.style.top = sy.toFixed(1) + 'px';
  }
}

if (typeof renderHouses === 'function') {
  const prevRenderTags = renderHouses;
  renderHouses = function(vpMatrix) {
    prevRenderTags(vpMatrix);
    update3DNameTags(vpMatrix);
  };
}
