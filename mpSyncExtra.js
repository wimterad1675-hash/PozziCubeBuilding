const knownRotUids = new Set();
const knownItemUids = new Set();
const knownVehUids = new Set();
const knownHouseUids = new Map();

const pendingRotBatches = new Map();
let outboundRotOps = new Array();
let rotSeqCounter = 1;

function makeNetUid() {
  return 'u_' + Math.random().toString(36).slice(2, 9);
}

function sendRepeatPacket(pkt) {
  broadcastPacket(pkt);
}

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected) return;
  if (outboundRotOps.length > 0) {
    const seq = rotSeqCounter++;
    const ops = outboundRotOps.slice();
    outboundRotOps.length = 0;
    pendingRotBatches.set(seq, { seq: seq, ops: ops, tries: 0 });
    broadcastPacket({ type: 'C25_RotBatch', seq: seq, ops: ops });
  }
  for (const [seq, item] of pendingRotBatches) {
    item.tries++;
    if (item.tries > 15) { pendingRotBatches.delete(seq); continue; }
    broadcastPacket({ type: 'C25_RotBatch', seq: seq, ops: item.ops });
  }
}, 130);

function leaveMultiplayerRoom() {
  if (typeof mpSocket !== 'undefined' && mpSocket) {
    try { mpSocket.onclose = null; mpSocket.close(); } catch (e) {}
    mpSocket = null;
  }
  if (typeof mpConnected !== 'undefined') mpConnected = false;
  if (typeof mpIsHost !== 'undefined') mpIsHost = false;
  if (typeof mpRoomCode !== 'undefined') mpRoomCode = '';
  if (typeof remotePlayers !== 'undefined') remotePlayers.clear();
  if (typeof pendingBlockBatches !== 'undefined') pendingBlockBatches.clear();
  if (typeof outboundBlockQueue !== 'undefined') outboundBlockQueue.length = 0;
  pendingRotBatches.clear();
  outboundRotOps.length = 0;
  if (typeof roomBadge !== 'undefined') roomBadge.style.display = 'none';
  knownRotUids.clear(); knownItemUids.clear(); knownVehUids.clear(); knownHouseUids.clear();
}
setInterval(() => {
  const menu = document.getElementById('mainMenu');
  if (menu && menu.style.display !== 'none' && typeof mpConnected !== 'undefined' && mpConnected) {
    leaveMultiplayerRoom();
  }
}, 200);

if (typeof rotateItemBtn !== 'undefined' && rotateItemBtn) {
  const sendItemRot = () => {
    if (typeof mpConnected !== 'undefined' && mpConnected && typeof targetedPlacedItem !== 'undefined' && targetedPlacedItem && targetedPlacedItem.uid) {
      sendRepeatPacket({
        type: 'C22_ItemRot',
        uid: targetedPlacedItem.uid,
        rotY: Number((targetedPlacedItem.rotY || 0).toFixed(3)),
        rotX: Number((targetedPlacedItem.rotX || 0).toFixed(3))
      });
    }
  };
  rotateItemBtn.addEventListener('touchstart', () => setTimeout(sendItemRot, 15), { passive: true });
  rotateItemBtn.addEventListener('mousedown', () => setTimeout(sendItemRot, 15));
}

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected) return;

  if (typeof rotatedBlocks !== 'undefined') {
    const curUids = new Set();
    for (let i = 0; i < rotatedBlocks.length; i++) {
      const rb = rotatedBlocks.at(i);
      if (!rb.uid) {
        rb.uid = makeNetUid();
        knownRotUids.add(rb.uid);
        outboundRotOps.push(new Array(1, rb.uid, rb.x, rb.y, rb.z, rb.id, Number((rb.rotY || 0).toFixed(4))));
      }
      curUids.add(rb.uid);
    }
    for (const uid of knownRotUids) {
      if (!curUids.has(uid)) {
        knownRotUids.delete(uid);
        outboundRotOps.push(new Array(0, uid));
      }
    }
  }
  if (typeof droppedItems !== 'undefined') {
    const curUids = new Set();
    for (let i = 0; i < droppedItems.length; i++) {
      const it = droppedItems.at(i);
      if (!it.uid) {
        it.uid = makeNetUid();
        knownItemUids.add(it.uid);
        sendRepeatPacket({
          type: 'C20_ObjAdd', kind: 'item', uid: it.uid,
          data: new Array(
            it.placedOnBlock ? 1 : 0,
            Number(it.x.toFixed(2)), Number(it.y.toFixed(2)), Number(it.z.toFixed(2)),
            Number((it.supX || 0).toFixed(2)), Number((it.supY || 0).toFixed(2)), Number((it.supZ || 0).toFixed(2)),
            Number((it.vx || 0).toFixed(2)), Number((it.vy || 0).toFixed(2)), Number((it.vz || 0).toFixed(2)),
            Number((it.rotY || 0).toFixed(3)), Number((it.rotX || 0).toFixed(3)),
            it.ammo !== undefined ? it.ammo : 30
          )
        });
      }
      curUids.add(it.uid);
    }
    for (const uid of knownItemUids) {
      if (!curUids.has(uid)) {
        knownItemUids.delete(uid);
        sendRepeatPacket({ type: 'C21_ObjDel', kind: 'item', uid: uid });
      }
    }
  }

  if (typeof vehicles !== 'undefined') {
    const curUids = new Set();
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles.at(i);
      if (!v.uid) {
        v.uid = makeNetUid();
        knownVehUids.add(v.uid);
        sendRepeatPacket({ type: 'C20_ObjAdd', kind: 'veh', uid: v.uid, data: new Array(Number(v.x.toFixed(2)), Number(v.y.toFixed(2)), Number(v.z.toFixed(2)), Number((v.rotY || 0).toFixed(3))) });
      }
      curUids.add(v.uid);
    }
    for (const uid of knownVehUids) {
      if (!curUids.has(uid)) {
        knownVehUids.delete(uid);
        sendRepeatPacket({ type: 'C21_ObjDel', kind: 'veh', uid: uid });
      }
    }
  }
}, 50);
const recentlyKilledMobs = new Array();
let lastClientMobCount = -1;

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected || mpIsHost || typeof entities === 'undefined') return;
  if (lastClientMobCount !== -1 && entities.length < lastClientMobCount && !window._mpSuppressMobKill) {
    const alive = new Array();
    for (let i = 0; i < entities.length; i++) {
      const e = entities.at(i);
      alive.push(new Array(Number(e.x.toFixed(1)), Number(e.z.toFixed(1))));
    }
    if (Array.isArray(window._prevClientMobs)) {
      for (let i = 0; i < window._prevClientMobs.length; i++) {
        const pm = window._prevClientMobs.at(i);
        const stillThere = alive.some(a => Math.hypot(pm.x - a.at(0), pm.z - a.at(1)) < 2.5);
        if (!stillThere) recentlyKilledMobs.push({ x: pm.x, z: pm.z, until: Date.now() + 2500 });
      }
    }
    broadcastPacket({ type: 'C12_ClientMobKilled', alive: alive });
  }
  lastClientMobCount = entities.length;
  window._prevClientMobs = entities.map(e => ({ x: e.x, z: e.z }));
}, 50);

const breakBtnEl = document.getElementById('breakBtn');
if (breakBtnEl) {
  const tryBreakLookedCar = () => {
    if (typeof vehicles === 'undefined' || vehicles.length === 0) return;
    const dirX = -Math.sin(yaw) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw) * Math.cos(pitch);
    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles.at(i);
      const vx = v.x - playerPos.x, vy = (v.y + 0.9) - playerPos.y, vz = v.z - playerPos.z;
      const dist = Math.hypot(vx, vy, vz);
      if (dist < 5.5 && dist > 0.1 && (vx * dirX + vy * dirY + vz * dirZ) / dist > 0.85) {
        if (typeof seatedVehicle !== 'undefined' && seatedVehicle === v) seatedVehicle = null;
        vehicles.splice(i, 1);
        break;
      }
    }
  };
  breakBtnEl.addEventListener('touchstart', tryBreakLookedCar, { capture: true, passive: true });
  breakBtnEl.addEventListener('mousedown', tryBreakLookedCar, { capture: true });
}
const pendingHouseBatches = new Map();
let outboundHouseOps = new Array();
let houseSeqCounter = 1;

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected) return;
  if (outboundHouseOps.length > 0) {
    const seq = houseSeqCounter++;
    const ops = outboundHouseOps.slice();
    outboundHouseOps.length = 0;
    pendingHouseBatches.set(seq, { seq: seq, ops: ops, tries: 0 });
    broadcastPacket({ type: 'C26_HouseBatch', seq: seq, ops: ops });
  }
  for (const [seq, item] of pendingHouseBatches) {
    item.tries++;
    if (item.tries > 18) { pendingHouseBatches.delete(seq); continue; }
    broadcastPacket({ type: 'C26_HouseBatch', seq: seq, ops: item.ops });
  }
}, 140);

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected || typeof placedHouses === 'undefined') return;
  const curUids = new Set();
  for (let i = 0; i < placedHouses.length; i++) {
    const h = placedHouses.at(i);
    const rY = Number((h.rotY || 0).toFixed(4));
    const stateStr = rY + '|' + JSON.stringify(h.partsAlive);
    if (!h.uid) {
      h.uid = makeNetUid();
      knownHouseUids.set(h.uid, stateStr);
      outboundHouseOps.push(new Array(1, h.uid, h.x, h.y, h.z, rY, h.partsAlive.slice()));
    } else if (knownHouseUids.get(h.uid) !== stateStr) {
      knownHouseUids.set(h.uid, stateStr);
      outboundHouseOps.push(new Array(2, h.uid, rY, h.partsAlive.slice()));
    }
    curUids.add(h.uid);
  }
  for (const uid of knownHouseUids.keys()) {
    if (!curUids.has(uid)) {
      knownHouseUids.delete(uid);
      outboundHouseOps.push(new Array(0, uid));
    }
  }
}, 60);

let lastSentCarUid = '';
let lastSentCarSeat = -1;
let lastSeatBeat = 0;
setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected || typeof vehicles === 'undefined') return;
  const sv = (typeof seatedVehicle !== 'undefined' && seatedVehicle) ? seatedVehicle : null;
  const curUid = sv && sv.uid ? sv.uid : '';
  const curIdx = sv ? vehicles.indexOf(sv) : -1;
  const seatIdx = sv ? sv.passengers.indexOf('local_player') : -1;
  const now = Date.now();

  if (curUid !== lastSentCarUid || seatIdx !== lastSentCarSeat || (sv && now - lastSeatBeat > 800)) {
    lastSentCarUid = curUid;
    lastSentCarSeat = seatIdx;
    lastSeatBeat = now;
    broadcastPacket({ type: 'C10_CarSeatState', carUid: curUid, idx: curIdx, seat: seatIdx });
  }
  if (sv && seatIdx === 0 && (!sv._remoteDrivingUntil || now > sv._remoteDrivingUntil)) {
    broadcastPacket({
      type: 'C11_CarMoveSingle', uid: curUid, idx: curIdx,
      x: Number(sv.x.toFixed(2)), y: Number(sv.y.toFixed(2)), z: Number(sv.z.toFixed(2)),
      rotY: Number((sv.rotY || 0).toFixed(3)), wheelSpin: Number((sv.wheelSpin || 0).toFixed(2))
    });
  }
}, 45);

let lastSentPosStr = '';
setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected) return;
  const nickEl = document.getElementById('nickInput');
  const px = Number(playerPos.x.toFixed(2)), py = Number(playerPos.y.toFixed(2)), pz = Number(playerPos.z.toFixed(2));
  const yw = Number(yaw.toFixed(2)), pt = Number(pitch.toFixed(2));
  const sk = typeof currentSkinIndex !== 'undefined' ? currentSkinIndex : 0;
  const ey = typeof currentEyeIndex !== 'undefined' ? currentEyeIndex : 0;
  const stateStr = `${px},${py},${pz},${yw},${pt},${sk},${ey}`;
  if (stateStr === lastSentPosStr && Math.random() > 0.15) return;
  lastSentPosStr = stateStr;

  broadcastPacket({
    type: 'C01_MoveAndLook',
    nick: nickEl && nickEl.value.trim() ? nickEl.value.trim() : 'Игрок',
    x: px, y: py, z: pz, yaw: yw, pitch: pt, skinIdx: sk, eyeIdx: ey
  });
  const now = Date.now();
  for (const [id, rp] of remotePlayers) {
    if (now - rp.lastSeen > 5000) remotePlayers.delete(id);
  }
}, 85);
const baseHandleExtra = handleIncomingPacket;
handleIncomingPacket = function(senderId, pkt) {
  if (!pkt || !pkt.type) return;

  if (pkt.type === 'S01_Welcome' && !mpIsHost && pkt.target === mpMyId) {
    baseHandleExtra(senderId, pkt);
    knownRotUids.clear(); knownHouseUids.clear(); knownVehUids.clear();
    if (typeof rotatedBlocks !== 'undefined') {
      for (let i = 0; i < rotatedBlocks.length; i++) {
        if (!rotatedBlocks.at(i).uid) rotatedBlocks.at(i).uid = 'srv_rot_' + i;
        knownRotUids.add(rotatedBlocks.at(i).uid);
      }
    }
    if (typeof placedHouses !== 'undefined') {
      for (let i = 0; i < placedHouses.length; i++) {
        const h = placedHouses.at(i);
        if (!h.uid) h.uid = 'srv_h_' + i;
        knownHouseUids.set(h.uid, Number((h.rotY || 0).toFixed(4)) + '|' + JSON.stringify(h.partsAlive));
      }
    }
    if (typeof vehicles !== 'undefined') {
      for (let i = 0; i < vehicles.length; i++) {
        if (!vehicles.at(i).uid) vehicles.at(i).uid = 'srv_v_' + i;
        knownVehUids.add(vehicles.at(i).uid);
      }
    }
    return;
  }

  if (pkt.type === 'C26_HouseAck' && pkt.target === mpMyId) { pendingHouseBatches.delete(pkt.seq); return; }
  if (pkt.type === 'C26_HouseBatch' && Array.isArray(pkt.ops) && typeof placedHouses !== 'undefined') {
    for (let i = 0; i < pkt.ops.length; i++) {
      const op = pkt.ops.at(i);
      const kind = op.at(0), uid = op.at(1);
      if (kind === 1 && !knownHouseUids.has(uid)) {
        const rY = op.at(5), parts = op.at(6).slice();
        knownHouseUids.set(uid, Number((rY || 0).toFixed(4)) + '|' + JSON.stringify(parts));
        placedHouses.push({ uid: uid, x: op.at(2), y: op.at(3), z: op.at(4), rotY: rY, partsAlive: parts });
      } else if (kind === 2) {
        const h = placedHouses.find(x => x.uid === uid);
        if (h) { h.rotY = op.at(2); h.partsAlive = op.at(3).slice(); knownHouseUids.set(uid, Number((h.rotY || 0).toFixed(4)) + '|' + JSON.stringify(h.partsAlive)); }
      } else if (kind === 0) {
        knownHouseUids.delete(uid);
        const idx = placedHouses.findIndex(x => x.uid === uid);
        if (idx !== -1) placedHouses.splice(idx, 1);
      }
    }
    broadcastPacket({ type: 'C26_HouseAck', target: senderId, seq: pkt.seq });
    return;
  }

  if (pkt.type === 'C25_RotAck' && pkt.target === mpMyId) { pendingRotBatches.delete(pkt.seq); return; }
  if (pkt.type === 'C25_RotBatch' && Array.isArray(pkt.ops) && typeof rotatedBlocks !== 'undefined') {
    let changed = false;
    for (let i = 0; i < pkt.ops.length; i++) {
      const op = pkt.ops.at(i);
      if (op.at(0) === 1 && !knownRotUids.has(op.at(1))) {
        knownRotUids.add(op.at(1));
        rotatedBlocks.push({ uid: op.at(1), x: op.at(2), y: op.at(3), z: op.at(4), id: op.at(5), rotY: op.at(6) });
        changed = true;
      } else if (op.at(0) === 0) {
        knownRotUids.delete(op.at(1));
        const idx = rotatedBlocks.findIndex(x => x.uid === op.at(1));
        if (idx !== -1) { rotatedBlocks.splice(idx, 1); changed = true; }
      }
    }
    if (changed) { lastRotBuildPos = { x: Infinity, y: Infinity, z: Infinity }; rotMeshDirty = true; }
    broadcastPacket({ type: 'C25_RotAck', target: senderId, seq: pkt.seq });
    return;
  }
  if (pkt.type === 'S14_VehListSync') return;
  if (pkt.type === 'S09_EntitiesSync' && !mpIsHost && Array.isArray(pkt.mobs)) {
    const now = Date.now();
    pkt.mobs = pkt.mobs.filter(m => !recentlyKilledMobs.some(k => now < k.until && Math.hypot(m.at(1) - k.x, m.at(3) - k.z) < 3.5));
    window._mpSuppressMobKill = true;
  }

  baseHandleExtra(senderId, pkt);

  if (pkt.type === 'S09_EntitiesSync' && !mpIsHost) {
    lastClientMobCount = typeof entities !== 'undefined' ? entities.length : -1;
    window._prevClientMobs = typeof entities !== 'undefined' ? entities.map(e => ({ x: e.x, z: e.z })) : new Array();
    window._mpSuppressMobKill = false;
  } else if (pkt.type === 'C12_ClientMobKilled' && mpIsHost && typeof entities !== 'undefined' && Array.isArray(pkt.alive)) {
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities.at(i);
      if (!pkt.alive.some(a => Math.hypot(e.x - a.at(0), e.z - a.at(1)) < 4.5)) entities.splice(i, 1);
    }
  } else if (pkt.type === 'C20_ObjAdd') {
    const d = pkt.data;
    if (pkt.kind === 'item' && typeof droppedItems !== 'undefined' && !knownItemUids.has(pkt.uid)) {
      knownItemUids.add(pkt.uid);
      droppedItems.push({ uid: pkt.uid, type: 'custom:ak47', placedOnBlock: d.at(0) === 1, x: d.at(1), y: d.at(2), z: d.at(3), supX: d.at(4), supY: d.at(5), supZ: d.at(6), vx: d.at(7), vy: d.at(8), vz: d.at(9), rotY: d.at(10), rotX: d.at(11), ammo: d.at(12), pickupDelay: 0.5, bobPhase: 0 });
    } else if (pkt.kind === 'veh' && typeof vehicles !== 'undefined' && !knownVehUids.has(pkt.uid)) {
      knownVehUids.add(pkt.uid);
      if (typeof spawnCar1At === 'function') spawnCar1At(d.at(0), d.at(1), d.at(2), d.at(3));
      if (vehicles.length > 0) vehicles.at(vehicles.length - 1).uid = pkt.uid;
    }
  } else if (pkt.type === 'C21_ObjDel') {
    if (pkt.kind === 'item' && typeof droppedItems !== 'undefined') {
      knownItemUids.delete(pkt.uid);
      const idx = droppedItems.findIndex(x => x.uid === pkt.uid);
      if (idx !== -1) droppedItems.splice(idx, 1);
    } else if (pkt.kind === 'veh' && typeof vehicles !== 'undefined') {
      knownVehUids.delete(pkt.uid);
      const idx = vehicles.findIndex(x => x.uid === pkt.uid);
      if (idx !== -1) { if (typeof seatedVehicle !== 'undefined' && seatedVehicle === vehicles.at(idx)) seatedVehicle = null; vehicles.splice(idx, 1); }
    }
  } else if (pkt.type === 'C22_ItemRot' && typeof droppedItems !== 'undefined') {
    const it = droppedItems.find(x => x.uid === pkt.uid);
    if (it) { it.rotY = pkt.rotY; it.rotX = pkt.rotX; }
  } else if (pkt.type === 'C10_CarSeatState') {
    const rp = remotePlayers.get(senderId);
    if (rp) { rp.carUid = pkt.carUid; rp.carIdx = pkt.idx; rp.carSeat = pkt.seat; }
    if (typeof vehicles !== 'undefined') {
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles.at(i);
        const match = (pkt.carUid && v.uid === pkt.carUid) || (pkt.carUid && pkt.idx === i);
        const idx = v.passengers.indexOf(senderId);
        if (match) {
          if (pkt.seat === 0) { if (idx !== -1) v.passengers.splice(idx, 1); v.passengers.unshift(senderId); }
          else if (idx === -1) v.passengers.push(senderId);
        } else if (idx !== -1) v.passengers.splice(idx, 1);
      }
    }
  } else if (pkt.type === 'C11_CarMoveSingle' && typeof vehicles !== 'undefined') {
    const v = vehicles.find(x => x.uid === pkt.uid) || vehicles.at(pkt.idx);
    if (v) {
      const idx = v.passengers.indexOf(senderId);
      if (idx !== 0) { if (idx !== -1) v.passengers.splice(idx, 1); v.passengers.unshift(senderId); }
      v._remoteDrivingUntil = Date.now() + 400;
      v.netX = pkt.x; v.netY = pkt.y; v.netZ = pkt.z; v.rotY = pkt.rotY; v.wheelSpin = pkt.wheelSpin;
    }
  }
};

const baseRenderRemote = typeof renderRemotePlayers === 'function' ? renderRemotePlayers : function(vpMatrix) {
  if (typeof mpConnected === 'undefined' || !mpConnected || remotePlayers.size === 0) return;
  for (const rp of remotePlayers.values()) {
    rp.curX += (rp.x - rp.curX) * 0.35; rp.curY += (rp.y - rp.curY) * 0.35; rp.curZ += (rp.z - rp.curZ) * 0.35;
    const sk = (typeof playerSkinsList !== 'undefined' && playerSkinsList.at(rp.skinIdx)) ? playerSkinsList.at(rp.skinIdx) : null;
    const eye = (typeof eyeTexturesList !== 'undefined' && eyeTexturesList.at(rp.eyeIdx)) ? eyeTexturesList.at(rp.eyeIdx) : null;
    const tex = sk ? sk.tex : playerTex, eTex = eye ? eye.tex : noseTex;
    const modelType = sk ? sk.model : 'sphere', sc = sk ? sk.scale : new Array(1.0, 1.0, 1.0);
    const cy = Math.cos(rp.yaw), sy = Math.sin(rp.yaw);
    if (modelType === 'plane') {
      const sx = sc.at(0), syScale = sc.at(1);
      const px = rp.curX - lastBuildPos.x, py = (rp.curY - 2.0 * syScale) - lastBuildPos.y, pz = rp.curZ - lastBuildPos.z;
      if (typeof drawBentPlane === 'function') drawBentPlane(tex, eTex, px, py, pz, rp.yaw, rp.pitch || 0, sx, syScale, vpMatrix);
    } else {
      const syScale = sc.at(1), mEye = Math.max(0.62, Math.max(0.7, 0.92 * syScale) * 0.88);
      const px = rp.curX - lastBuildPos.x, py = (rp.curY - mEye + 0.46 * syScale) - lastBuildPos.y, pz = rp.curZ - lastBuildPos.z;
      const cp = Math.cos(rp.pitch), sp = Math.sin(rp.pitch);
      const sMat = new Array(sc.at(0),0,0,0, 0,syScale,0,0, 0,0,sc.at(2),0, 0,0,0,1);
      const rxMat = new Array(1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1);
      const ryMat = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1);
      const mat = mulMat4(mulMat4(mulMat4(sMat, rxMat), ryMat), vpMatrix);
      drawMesh(playerSphereMesh, tex, mat); drawMesh(playerNoseMesh, eTex, mat);
    }
  }
};

renderRemotePlayers = function(vpMatrix) {
  if (typeof mpConnected !== 'undefined' && mpConnected && typeof vehicles !== 'undefined') {
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles.at(i);
      const iAmDriver = (v === seatedVehicle && v.passengers.indexOf('local_player') === 0 && (!v._remoteDrivingUntil || Date.now() > v._remoteDrivingUntil));
      if (!iAmDriver && v.netX !== undefined) {
        v.x += (v.netX - v.x) * 0.45; v.y += (v.netY - v.y) * 0.45; v.z += (v.netZ - v.z) * 0.45;
      }
    }
    for (const rp of remotePlayers.values()) {
      if (rp.carUid) {
        const v = vehicles.find(x => x.uid === rp.carUid) || vehicles.at(rp.carIdx);
        if (v) {
          const s = rp.carSeat || 0, sideOff = (s % 2 === 0) ? -0.26 : 0.26, backOff = Math.floor(s / 2) * 0.45 - 0.15;
          const cy = Math.cos(v.rotY), sy = Math.sin(v.rotY);
          rp.curX = v.x + sideOff * cy - backOff * sy; rp.curZ = v.z - sideOff * sy - backOff * cy; rp.curY = v.y + 1.85;
          rp.x = rp.curX; rp.y = rp.curY; rp.z = rp.curZ;
        }
      }
    }
  }
  baseRenderRemote(vpMatrix);
};

if (typeof renderHouses === 'function') {
  const prevHousesExtra = renderHouses;
  renderHouses = function(vpMatrix) { prevHousesExtra(vpMatrix); renderRemotePlayers(vpMatrix); };
}