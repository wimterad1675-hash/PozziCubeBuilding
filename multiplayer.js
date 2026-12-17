let mpSocket = null;
let mpIsHost = false;
let mpConnected = false;
let mpRoomCode = '';
const mpMyId = 'p_' + Math.random().toString(36).slice(2, 9);
const remotePlayers = new Map();

const mpRateMap = new Map();
const mpTempBanMap = new Map();
const mpPermBanSet = new Set();
const MAX_PACKETS_PER_SEC = 55;

function generateShortCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const roomBadge = document.createElement('div');
roomBadge.style.cssText = 'display:none;position:fixed;top:2%;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.75);border:2px solid #23d116;border-radius:6px;padding:4px 12px;color:#99ffaa;font-size:13px;font-weight:bold;z-index:30;';
const hudRoot = document.getElementById('gameHud');
if (hudRoot) hudRoot.appendChild(roomBadge);

function openRoomChannel(code, asHost, statusEl, modalEl) {
  if (mpSocket) { try { mpSocket.close(); } catch (e) {} }
  remotePlayers.clear();
  mpTempBanMap.clear();
  mpPermBanSet.clear();
  mpRoomCode = code.trim();
  mpIsHost = asHost;

  if (statusEl) statusEl.innerText = 'Подключение к комнате ' + mpRoomCode + '...';

  const wsUrl = 'wss://' + 'broker.emqx.io' + ':8084/mqtt';
  mpSocket = new WebSocket(wsUrl, 'mqtt');
  mpSocket.binaryType = 'arraybuffer';
  const topic = 'pozzicube/v1/room/' + mpRoomCode;

  function mqttSendConnect() {
    const cid = 'pz_' + mpMyId;
    const payload = new Uint8Array(14 + cid.length);
    payload[0] = 0x10; payload[1] = 12 + cid.length;
    payload[2] = 0; payload[3] = 4; payload.set([77, 81, 84, 84], 4);
    payload[8] = 4; payload[9] = 2; payload[10] = 0; payload[11] = 60;
    payload[12] = 0; payload[13] = cid.length;
    for (let i = 0; i < cid.length; i++) payload[14 + i] = cid.charCodeAt(i);
    mpSocket.send(payload);
  }

  function mqttSubscribe() {
    const tBytes = new TextEncoder().encode(topic);
    const pkt = new Uint8Array(7 + tBytes.length);
    pkt[0] = 0x82; pkt[1] = 5 + tBytes.length;
    pkt[2] = 0; pkt[3] = 1; pkt[4] = 0; pkt[5] = tBytes.length;
    pkt.set(tBytes, 6); pkt[6 + tBytes.length] = 0;
    mpSocket.send(pkt);
  }

  mpSocket.onopen = () => {
    mqttSendConnect();
    setTimeout(() => {
      mqttSubscribe();
      mpConnected = true;
      roomBadge.innerText = (mpIsHost ? 'Сервер: ' : 'Комната: ') + mpRoomCode;
      roomBadge.style.display = 'block';
      if (modalEl) modalEl.style.display = 'none';

      if (mpIsHost) {
        if (typeof isMenuOpen !== 'undefined' && isMenuOpen && typeof startGameScene === 'function') startGameScene();
      } else {
        if (typeof isMenuOpen !== 'undefined' && isMenuOpen && typeof startGameScene === 'function') startGameScene();
        let welcomeReceived = false;
        window._onMpWelcomeDone = () => { welcomeReceived = true; };
        const reqTimer = setInterval(() => {
          if (!mpConnected || welcomeReceived) { clearInterval(reqTimer); return; }
          broadcastPacket({ type: 'C00_RequestWorld', from: mpMyId });
        }, 900);
        broadcastPacket({ type: 'C00_RequestWorld', from: mpMyId });
      }
    }, 200);
  };

  mpSocket.onmessage = ev => {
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
        const jsonStart = idx + 2 + tLen;
        const jsonStr = new TextDecoder().decode(buf.slice(jsonStart, pktEnd));
        try {
          const pkt = JSON.parse(jsonStr);
          if (pkt && pkt.sender && pkt.sender !== mpMyId) handleIncomingPacket(pkt.sender, pkt);
        } catch (e) {}
      }
      cursor = pktEnd;
    }
  };

  mpSocket.onerror = () => { if (statusEl) statusEl.innerText = 'Ошибка сети! Проверьте интернет.'; };
  mpSocket.onclose = () => { mpConnected = false; remotePlayers.clear(); roomBadge.style.display = 'none'; };
}
function broadcastPacket(obj) {
  if (!mpConnected || !mpSocket || mpSocket.readyState !== WebSocket.OPEN) return;
  obj.sender = mpMyId;
  const topic = 'pozzicube/v1/room/' + mpRoomCode;
  const tBytes = new TextEncoder().encode(topic);
  const mBytes = new TextEncoder().encode(JSON.stringify(obj));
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
  mpSocket.send(pkt);
}

function checkHostSecurity(senderId) {
  if (!mpIsHost) return true;
  if (mpPermBanSet.has(senderId)) {
    broadcastPacket({ type: 'S08_KickOrBan', target: senderId, reason: 'Вы навсегда забанены владельцем сервера!' });
    return false;
  }
  const now = Date.now();
  const tempUntil = mpTempBanMap.get(senderId);
  if (tempUntil && now < tempUntil) return false;

  const sec = Math.floor(now / 1000);
  let st = mpRateMap.get(senderId);
  if (!st || st.sec !== sec) {
    st = { count: 1, sec: sec };
    mpRateMap.set(senderId, st);
  } else {
    st.count++;
    if (st.count > MAX_PACKETS_PER_SEC) {
      mpTempBanMap.set(senderId, now + 60000);
      remotePlayers.delete(senderId);
      broadcastPacket({ type: 'S08_KickOrBan', target: senderId, reason: 'Анти-спам защита: временный бан на 60 сек за флуд!' });
      return false;
    }
  }
  return true;
}

function applyWelcomeWorld(pkt) {
  if (typeof window._onMpWelcomeDone === 'function') window._onMpWelcomeDone();
  if (pkt.preset === 'muhosrancsk' && typeof startMuhosrancskPreset === 'function') startMuhosrancskPreset(false);
  else if (pkt.preset === 'muhosrancsk_snow' && typeof startMuhosrancskPreset === 'function') startMuhosrancskPreset(true);
  else { if (typeof resetWorld === 'function') resetWorld(); if (typeof startGameScene === 'function') startGameScene(); }

  for (const k of Object.keys(pkt.edits || {})) worldEdits.set(k, pkt.edits[k]);

  if (Array.isArray(pkt.houses) && typeof placedHouses !== 'undefined') {
    placedHouses.length = 0;
    for (let i = 0; i < pkt.houses.length; i++) {
      const h = pkt.houses.at(i);
      placedHouses.push({ x: h.x, y: h.y, z: h.z, rotY: h.rotY || 0, partsAlive: h.partsAlive.slice() });
    }
  }
  if (Array.isArray(pkt.rotBlocks) && typeof rotatedBlocks !== 'undefined') {
    rotatedBlocks.length = 0;
    for (let i = 0; i < pkt.rotBlocks.length; i++) {
      const rb = pkt.rotBlocks.at(i);
      rotatedBlocks.push({ x: rb.at(0), y: rb.at(1), z: rb.at(2), id: rb.at(3), rotY: rb.at(4) });
    }
    lastRotBuildPos = { x: Infinity, y: Infinity, z: Infinity };
    rotMeshDirty = true;
  }
  if (Array.isArray(pkt.wallWpns) && typeof wallWeapons !== 'undefined') {
    wallWeapons.length = 0;
    for (let i = 0; i < pkt.wallWpns.length; i++) {
      const w = pkt.wallWpns.at(i);
      wallWeapons.push({ x: w.at(0), y: w.at(1), z: w.at(2), nx: w.at(3), nz: w.at(4), rotY: w.at(5) });
    }
  }
  if (Array.isArray(pkt.vehs) && typeof vehicles !== 'undefined') {
    vehicles.length = 0;
    window._mpSuppressObj = true;
    for (let i = 0; i < pkt.vehs.length; i++) {
      const v = pkt.vehs.at(i);
      if (typeof spawnCar1At === 'function') spawnCar1At(v.at(0), v.at(1), v.at(2), v.at(3));
    }
    window._mpSuppressObj = false;
  }
  if (Array.isArray(pkt.mobs) && typeof entities !== 'undefined') {
    entities.length = 0;
    window._mpSuppressSpawn = true;
    for (let i = 0; i < pkt.mobs.length; i++) {
      const m = pkt.mobs.at(i);
      if (m.type === 'custom:pozzimobe' && typeof spawnPozzimobe === 'function') spawnPozzimobe(m.x, m.y, m.z);
      else spawnAmbatukam(m.x, m.y, m.z);
    }
    window._mpSuppressSpawn = false;
  }
  if (Array.isArray(pkt.skyRGB) && typeof setSkyRGB === 'function') {
    setSkyRGB(pkt.skyRGB.at(0), pkt.skyRGB.at(1), pkt.skyRGB.at(2), !!pkt.customSky);
  }
  lastBuildPos = { x: Infinity, y: Infinity, z: Infinity };
  needRebuild = true;
}
function handleIncomingPacket(senderId, pkt) {
  if (!pkt || !pkt.type) return;

  if (pkt.type === 'S08_KickOrBan' && pkt.target === mpMyId) {
    mpConnected = false;
    if (mpSocket) { try { mpSocket.close(); } catch (e) {} }
    remotePlayers.clear();
    roomBadge.style.display = 'none';
    alert(pkt.reason || 'Вы были отключены от сервера.');
    const menu = document.getElementById('mainMenu'), hud = document.getElementById('gameHud');
    if (menu) menu.style.display = 'flex';
    if (hud) hud.style.display = 'none';
    if (typeof isMenuOpen !== 'undefined') isMenuOpen = true;
    return;
  }

  if (mpIsHost && !checkHostSecurity(senderId)) return;

  if (pkt.type === 'C00_RequestWorld' && mpIsHost) {
    const editsObj = {};
    for (const [k, v] of worldEdits) editsObj[k] = v;
    const housesArr = new Array();
    if (typeof placedHouses !== 'undefined') {
      for (let i = 0; i < placedHouses.length; i++) {
        const h = placedHouses.at(i);
        housesArr.push({ x: h.x, y: h.y, z: h.z, rotY: h.rotY || 0, partsAlive: h.partsAlive.slice() });
      }
    }
    const mobsArr = new Array();
    if (typeof entities !== 'undefined') {
      for (let i = 0; i < entities.length; i++) {
        const e = entities.at(i);
        mobsArr.push({ type: e.type, x: e.x, y: e.y, z: e.z });
      }
    }
    const rotArr = new Array();
    if (typeof rotatedBlocks !== 'undefined') {
      for (let i = 0; i < rotatedBlocks.length; i++) {
        const rb = rotatedBlocks.at(i);
        rotArr.push(new Array(rb.x, rb.y, rb.z, rb.id, Number((rb.rotY || 0).toFixed(4))));
      }
    }
    const wpnArr = new Array();
    if (typeof wallWeapons !== 'undefined') {
      for (let i = 0; i < wallWeapons.length; i++) {
        const w = wallWeapons.at(i);
        wpnArr.push(new Array(w.x, w.y, w.z, w.nx || 0, w.nz || 0, Number((w.rotY || 0).toFixed(4))));
      }
    }
    const vehArr = new Array();
    if (typeof vehicles !== 'undefined') {
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles.at(i);
        vehArr.push(new Array(v.x, v.y, v.z, Number((v.rotY || 0).toFixed(4))));
      }
    }
    broadcastPacket({
      type: 'S01_Welcome', target: senderId,
      preset: typeof activeWorldPreset !== 'undefined' ? activeWorldPreset : 'default',
      skyRGB: typeof worldSkyRGB !== 'undefined' ? worldSkyRGB.slice() : new Array(0, 116, 205),
      customSky: typeof customSkyApplied !== 'undefined' ? customSkyApplied : false,
      edits: editsObj, houses: housesArr, mobs: mobsArr,
      rotBlocks: rotArr, wallWpns: wpnArr, vehs: vehArr
    });
  }
  else if (pkt.type === 'S01_Welcome' && !mpIsHost && pkt.target === mpMyId) {
    applyWelcomeWorld(pkt);
  }
  else if (pkt.type === 'C01_MoveAndLook') {
    const prev = remotePlayers.get(senderId);
    pkt.curX = prev ? prev.curX : pkt.x;
    pkt.curY = prev ? prev.curY : pkt.y;
    pkt.curZ = prev ? prev.curZ : pkt.z;
    pkt.lastSeen = Date.now();
    remotePlayers.set(senderId, pkt);
  }
  else if (pkt.type === 'C02_BlockBatch' && Array.isArray(pkt.blocks)) {
    window._mpSuppressBlock = true;
    for (let i = 0; i < pkt.blocks.length; i++) {
      const b = pkt.blocks.at(i);
      worldEdits.set(`${b.at(0)},${b.at(1)},${b.at(2)}`, b.at(3));
    }
    window._mpSuppressBlock = false;
    needRebuild = true;
    broadcastPacket({ type: 'C02_Ack', target: senderId, seq: pkt.seq });
  }
  else if (pkt.type === 'C02_Ack' && pkt.target === mpMyId) {
    pendingBlockBatches.delete(pkt.seq);
  }
  else if (pkt.type === 'S09_EntitiesSync' && !mpIsHost && Array.isArray(pkt.mobs) && typeof entities !== 'undefined') {
    while (entities.length > pkt.mobs.length) entities.pop();
    for (let i = 0; i < pkt.mobs.length; i++) {
      const m = pkt.mobs.at(i);
      const mType = m.at(0) === 1 ? 'custom:pozzimobe' : 'custom:ambatukam';
      if (!entities.at(i)) {
        window._mpSuppressSpawn = true;
        if (mType === 'custom:pozzimobe' && typeof spawnPozzimobe === 'function') spawnPozzimobe(m.at(1), m.at(2), m.at(3));
        else spawnAmbatukam(m.at(1), m.at(2), m.at(3));
        window._mpSuppressSpawn = false;
      }
      const ent = entities.at(i);
      if (ent) { ent.type = mType; ent.netX = m.at(1); ent.netY = m.at(2); ent.netZ = m.at(3); ent.netYaw = m.at(4); }
    }
  }
  else if (pkt.type === 'C04_SkyChange' && !mpIsHost) {
    if (Array.isArray(pkt.rgb) && typeof setSkyRGB === 'function') setSkyRGB(pkt.rgb.at(0), pkt.rgb.at(1), pkt.rgb.at(2), true);
  }
  else if (pkt.type === 'C05_SpawnMob' && mpIsHost) {
    window._mpSuppressSpawn = true;
    if (pkt.mobType === 'custom:pozzimobe' && typeof spawnPozzimobe === 'function') spawnPozzimobe(pkt.x, pkt.y, pkt.z);
    else spawnAmbatukam(pkt.x, pkt.y, pkt.z);
    window._mpSuppressSpawn = false;
  }
  else if (pkt.type === 'C06_PlaceHouse') {
    window._mpSuppressObj = true;
    if (typeof placeHouseAt === 'function') placeHouseAt(pkt.x, pkt.y, pkt.z, pkt.rotY);
    window._mpSuppressObj = false;
  }
  else if (pkt.type === 'C07_PlaceRot') {
    window._mpSuppressObj = true;
    if (typeof placeRotatedBlock === 'function') placeRotatedBlock(pkt.x, pkt.y, pkt.z, pkt.id, pkt.deg);
    window._mpSuppressObj = false;
  }
  else if (pkt.type === 'C08_SpawnCar') {
    window._mpSuppressObj = true;
    if (typeof spawnCar1At === 'function') spawnCar1At(pkt.x, pkt.y, pkt.z, pkt.rotY);
    window._mpSuppressObj = false;
  }
  else if (pkt.type === 'C09_DriveCar' && mpIsHost && typeof vehicles !== 'undefined' && vehicles.at(pkt.idx)) {
    const v = vehicles.at(pkt.idx), d = pkt.data;
    v.x = d.at(0); v.y = d.at(1); v.z = d.at(2); v.rotY = d.at(3); v.wheelSpin = d.at(4);
  }
  else if (pkt.type === 'S10_VehiclesSync' && !mpIsHost && Array.isArray(pkt.vehs) && typeof vehicles !== 'undefined') {
    while (vehicles.length > pkt.vehs.length) vehicles.pop();
    for (let i = 0; i < pkt.vehs.length; i++) {
      const d = pkt.vehs.at(i);
      if (!vehicles.at(i) && typeof spawnCar1At === 'function') {
        window._mpSuppressObj = true; spawnCar1At(d.at(0), d.at(1), d.at(2), d.at(3)); window._mpSuppressObj = false;
      }
      const v = vehicles.at(i);
      if (v && v !== seatedVehicle) {
        v.x += (d.at(0) - v.x) * 0.4; v.y += (d.at(1) - v.y) * 0.4; v.z += (d.at(2) - v.z) * 0.4;
        v.rotY = d.at(3); v.wheelSpin = d.at(4);
      }
    }
  }
}
(function initMultiplayerUI() {
  const mainMenu = document.getElementById('mainMenu');
  const mpBtn = document.getElementById('multiplayerBtn');
  const savePanel = document.getElementById('savePanel');

  if (savePanel) {
    const lanHudBtn = document.createElement('button');
    lanHudBtn.className = 'win-btn';
    lanHudBtn.innerText = 'Сеть';
    lanHudBtn.style.background = '#1eb814';
    lanHudBtn.onclick = e => {
      e.stopPropagation();
      if (!mpConnected) openRoomChannel(generateShortCode(), true, null, null);
      else alert('сервер открыт\nкод комнаты: ' + mpRoomCode);
    };
    savePanel.insertBefore(lanHudBtn, savePanel.firstChild);
  }

  if (!mainMenu || !mpBtn) return;

  const mpModal = document.createElement('div');
  mpModal.style.cssText = 'display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:82vw;max-width:400px;background:rgba(0,0,0,0.85);border:2px solid #23d116;border-radius:8px;padding:16px;z-index:98;flex-direction:column;gap:10px;box-sizing:border-box;color:white;';

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:bold;';
  topRow.innerHTML = '<span>Мультиплеер (вход по коду)</span>';

  const closeBtn = document.createElement('button');
  closeBtn.innerText = '✕';
  closeBtn.style.cssText = 'width:32px;height:32px;background:#cc1111;color:white;border:1px solid white;border-radius:4px;cursor:pointer;';
  closeBtn.onclick = e => { e.stopPropagation(); mpModal.style.display = 'none'; };
  topRow.appendChild(closeBtn);

  const statusText = document.createElement('div');
  statusText.style.cssText = 'font-size:12px;color:#ccc;min-height:16px;';
  statusText.innerText = 'создайте сервер или введите 4 значный код друга';

  const hostBtn = document.createElement('button');
  hostBtn.innerText = 'открыть сервер (создать код)';
  hostBtn.style.cssText = 'width:100%;height:44px;background:#2b6cb0;color:white;border:2px solid #90cdf4;border-radius:6px;font-size:15px;font-weight:bold;cursor:pointer;';
  hostBtn.onclick = e => { e.stopPropagation(); openRoomChannel(generateShortCode(), true, statusText, mpModal); };

  const codeInput = document.createElement('input');
  codeInput.type = 'number';
  codeInput.placeholder = 'Введите 4 цифры (например 4821)';
  codeInput.style.cssText = 'width:100%;height:42px;background:rgba(255,255,255,0.15);border:1px solid #aaa;border-radius:4px;color:white;padding:0 10px;font-size:16px;text-align:center;box-sizing:border-box;outline:none;';
  codeInput.addEventListener('touchstart', e => e.stopPropagation());
  codeInput.addEventListener('mousedown', e => e.stopPropagation());

  const joinBtn = document.createElement('button');
  joinBtn.innerText = 'войти в комнату';
  joinBtn.style.cssText = 'width:100%;height:44px;background:#23d116;color:white;border:2px solid #99ffaa;border-radius:6px;font-size:15px;font-weight:bold;cursor:pointer;';
  joinBtn.onclick = e => {
    e.stopPropagation();
    if (codeInput.value.trim()) openRoomChannel(codeInput.value.trim(), false, statusText, mpModal);
  };

  mpModal.appendChild(topRow);
  mpModal.appendChild(hostBtn);
  mpModal.appendChild(codeInput);
  mpModal.appendChild(joinBtn);
  mpModal.appendChild(statusText);
  mainMenu.appendChild(mpModal);

  const openMp = e => { e.preventDefault(); e.stopPropagation(); mpModal.style.display = 'flex'; };
  mpBtn.addEventListener('touchstart', openMp, { passive: false });
  mpBtn.addEventListener('mousedown', openMp);
})();

function findPlayerIdByQuery(query) {
  const q = query.trim().toLowerCase();
  for (const [id, rp] of remotePlayers) {
    if (id.toLowerCase() === q || (rp.nick && rp.nick.toLowerCase() === q)) return id;
  }
  return null;
}

window.runHostAdminCommand = function(rawCmd) {
  const parts = rawCmd.trim().split(/\s+/);
  const cmd = parts.at(0);
  if (cmd === '/players') {
    const list = new Array();
    for (const [id, rp] of remotePlayers) list.push(`${rp.nick} (id: ${id})`);
    alert(list.length ? ('игроки в сети:\n' + list.join('\n')) : 'Других игроков в комнате нет.');
    return true;
  }
  if (cmd === '/kick' || cmd === '/ban') {
    if (!mpIsHost) { alert('Команды /kick и /ban доступны только владельцу сервера!'); return true; }
    const targetName = parts.slice(1).join(' ');
    const targetId = findPlayerIdByQuery(targetName);
    if (!targetId) { alert('Игрок "' + targetName + '" не найден! Введите /players для списка.'); return true; }
    if (cmd === '/ban') {
      mpPermBanSet.add(targetId);
      broadcastPacket({ type: 'S08_KickOrBan', target: targetId, reason: 'Вы навсегда забанены владельцем сервера!' });
      alert('Игрок ' + targetName + ' забанен.');
    } else {
      broadcastPacket({ type: 'S08_KickOrBan', target: targetId, reason: 'Вы были кикнуты владельцем сервера!' });
      alert('Игрок ' + targetName + ' кикнут.');
    }
    remotePlayers.delete(targetId);
    return true;
  }
  return false;
};
const pendingBlockBatches = new Map();
let outboundBlockQueue = new Array();
let batchSeqCounter = 1;

const mpPrevSetBlock = setBlock;
setBlock = function(x, y, z, id) {
  mpPrevSetBlock(x, y, z, id);
  if (mpConnected && !window._mpSuppressBlock) outboundBlockQueue.push(new Array(x, y, z, id));
};

if (typeof setSkyRGB === 'function') {
  const mpPrevSky = setSkyRGB;
  setSkyRGB = function(r, g, b, isCustom) {
    mpPrevSky(r, g, b, isCustom);
    if (isCustom && mpIsHost) broadcastPacket({ type: 'C04_SkyChange', rgb: worldSkyRGB.slice() });
  };
}

if (typeof placeHouseAt === 'function') {
  const mpPrevPlaceHouse = placeHouseAt;
  placeHouseAt = function(x, y, z, rotY) {
    mpPrevPlaceHouse(x, y, z, rotY);
    if (mpConnected && !window._mpSuppressObj) broadcastPacket({ type: 'C06_PlaceHouse', x: x, y: y, z: z, rotY: rotY || 0 });
  };
}

if (typeof placeRotatedBlock === 'function') {
  const mpPrevPlaceRot = placeRotatedBlock;
  placeRotatedBlock = function(x, y, z, id, deg) {
    mpPrevPlaceRot(x, y, z, id, deg);
    if (mpConnected && !window._mpSuppressObj) broadcastPacket({ type: 'C07_PlaceRot', x: x, y: y, z: z, id: id, deg: deg });
  };
}

if (typeof spawnCar1At === 'function') {
  const mpPrevSpawnCar = spawnCar1At;
  spawnCar1At = function(x, y, z, rotY) {
    mpPrevSpawnCar(x, y, z, rotY);
    if (mpConnected && !window._mpSuppressObj) broadcastPacket({ type: 'C08_SpawnCar', x: x, y: y, z: z, rotY: rotY || 0 });
  };
}

if (typeof spawnAmbatukam === 'function') {
  const mpPrevSpawnAmba = spawnAmbatukam;
  spawnAmbatukam = function(x, y, z) {
    if (mpConnected && !mpIsHost && !window._mpSuppressSpawn) {
      broadcastPacket({ type: 'C05_SpawnMob', mobType: 'custom:ambatukam', x: x, y: y, z: z });
      return;
    }
    mpPrevSpawnAmba(x, y, z);
  };
}

if (typeof spawnPozzimobe === 'function') {
  const mpPrevSpawnPozzi = spawnPozzimobe;
  spawnPozzimobe = function(x, y, z) {
    if (mpConnected && !mpIsHost && !window._mpSuppressSpawn) {
      broadcastPacket({ type: 'C05_SpawnMob', mobType: 'custom:pozzimobe', x: x, y: y, z: z });
      return;
    }
    mpPrevSpawnPozzi(x, y, z);
  };
}

setInterval(() => {
  if (!mpConnected) return;
  if (outboundBlockQueue.length > 0) {
    const seq = batchSeqCounter++;
    const batch = outboundBlockQueue.slice();
    outboundBlockQueue.length = 0;
    pendingBlockBatches.set(seq, { seq: seq, blocks: batch, tries: 0 });
    broadcastPacket({ type: 'C02_BlockBatch', seq: seq, blocks: batch });
  }
  for (const [seq, item] of pendingBlockBatches) {
    item.tries++;
    if (item.tries > 12) { pendingBlockBatches.delete(seq); continue; }
    broadcastPacket({ type: 'C02_BlockBatch', seq: seq, blocks: item.blocks });
  }
}, 45);

setInterval(() => {
  if (!mpConnected || !mpIsHost || typeof entities === 'undefined') return;
  const list = new Array();
  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    const tNum = e.type === 'custom:pozzimobe' ? 1 : 0;
    list.push(new Array(tNum, Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2)), Number(e.bodyYaw.toFixed(2))));
  }
  broadcastPacket({ type: 'S09_EntitiesSync', mobs: list });
}, 90);

