const door1Tex = loadTexture('door1.png');
const placedDoors = new Array();

function createDoor1Mesh() {
  const v = new Array(), ind = new Array();
  const w = 2.5, h = 3.5, d = 0.15;
  const z0 = -d / 2, z1 = d / 2;
  const eu0 = 0.0, eu1 = 0.06;

  function quad(x0,y0,z0,u0,v0, x1,y1,z1,u1,v1, x2,y2,z2,u2,v2, x3,y3,z3,u3,v3, sh) {
    const b = v.length / 6;
    v.push(x0,y0,z0,u0,v0,sh, x1,y1,z1,u1,v1,sh, x2,y2,z2,u2,v2,sh, x3,y3,z3,u3,v3,sh);
    ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }

  quad(0,0,z1,0,1, w,0,z1,1,1, w,h,z1,1,0, 0,h,z1,0,0, 1.00);
  quad(w,0,z0,0,1, 0,0,z0,1,1, 0,h,z0,1,0, w,h,z0,0,0, 0.88);
  quad(0,0,z0,eu0,1, 0,0,z1,eu1,1, 0,h,z1,eu1,0, 0,h,z0,eu0,0, 0.78);
  quad(w,0,z1,eu0,1, w,0,z0,eu1,1, w,h,z0,eu1,0, w,h,z1,eu0,0, 0.78);
  quad(0,h,z1,eu0,0.06, w,h,z1,eu1,0.06, w,h,z0,eu1,0, 0,h,z0,eu0,0, 0.95);
  quad(0,0,z0,eu0,1, w,0,z0,eu1,1, w,0,z1,eu1,0.94, 0,0,z1,eu0,0.94, 0.60);

  const buf = createMeshBuffer();
  updateMeshBuffer(buf, v, ind);
  return buf;
}

const door1Mesh = createDoor1Mesh();
let targetedDoor = null;

const doorActionBtn = document.createElement('button');
doorActionBtn.id = 'doorActionBtn';
doorActionBtn.innerText = 'открыть';
doorActionBtn.style.cssText = 'display:none;position:fixed;left:50%;top:62%;transform:translate(-50%,-50%);padding:8px 16px;background:rgba(15,15,20,0.85);border:2px solid #23d116;border-radius:6px;color:#fff;font-size:13px;z-index:88;cursor:pointer;';
const hudDoorEl = document.getElementById('gameHud');
if (hudDoorEl) hudDoorEl.appendChild(doorActionBtn);

const toggleDoorClick = e => {
  e.preventDefault(); e.stopPropagation();
  if (targetedDoor) targetedDoor.open = !targetedDoor.open;
};
doorActionBtn.addEventListener('touchstart', toggleDoorClick, { passive: false });
doorActionBtn.addEventListener('mousedown', toggleDoorClick);
function checkSingleDoorHit(d, ex, ey, ez, m) {
  const ang = d.rotY + (d.animAngle || 0);
  const dx = ex - d.x, dz = ez - d.z;
  const c = Math.cos(ang), s = Math.sin(ang);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  const minY = ey - m.eye, maxY = minY + m.height;
  return (maxY > d.y + 0.02 && minY < d.y + 3.48 && lx + m.radius > -0.05 && lx - m.radius < 2.55 && Math.abs(lz) < 0.08 + m.radius);
}
if (typeof checkPlayerCollision === 'function') {
  const prevDoorCol = checkPlayerCollision;
  checkPlayerCollision = function(ex, ey, ez) {
    if (prevDoorCol(ex, ey, ez)) return true;
    const m = typeof getPlayerMetrics === 'function' ? getPlayerMetrics() : { radius: 0.3, height: 1.8, eye: 1.62 };
    for (let i = 0; i < placedDoors.length; i++) {
      if (checkSingleDoorHit(placedDoors.at(i), ex, ey, ez, m)) return true;
    }
    return false;
  };
}

function placeDoorAtCrosshair() {
  const res = raycast();
  if (!res.hit) return;
  const deg = typeof buildRotDeg !== 'undefined' ? buildRotDeg : 0;
  const rot = deg * Math.PI / 180;
  const c = Math.cos(rot), s = Math.sin(rot);
  const doorObj = { x: res.px - 1.25 * c, y: res.py, z: res.pz + 1.25 * s, rotY: rot, open: false, animAngle: 0 };
  placedDoors.push(doorObj);
  if (checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z)) placedDoors.pop();
}

if (typeof handleBuildAction === 'function') {
  const prevDoorAct = handleBuildAction;
  handleBuildAction = function() {
    if (typeof buildModeCategory !== 'undefined' && buildModeCategory === 'door1') {
      placeDoorAtCrosshair();
      return;
    }
    prevDoorAct();
  };
} else if (typeof buildBlock === 'function') {
  const prevDoorBuild = buildBlock;
  buildBlock = function() {
    if (typeof buildModeCategory !== 'undefined' && buildModeCategory === 'door1') {
      placeDoorAtCrosshair();
      return;
    }
    prevDoorBuild();
  };
}
if (typeof breakBlock === 'function') {
  const prevDoorBreak = breakBlock;
  breakBlock = function() {
    if (targetedDoor) {
      const idx = placedDoors.indexOf(targetedDoor);
      if (idx !== -1) placedDoors.splice(idx, 1);
      targetedDoor = null;
      doorActionBtn.style.display = 'none';
      return;
    }
    prevDoorBreak();
  };
}
let lastDoorFrameTime = performance.now();
function updateAndRenderDoors(vpMatrix) {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastDoorFrameTime) / 1000);
  lastDoorFrameTime = now;

  const rotBtn = document.getElementById('rotBtn');
  if (rotBtn && typeof buildModeCategory !== 'undefined' && buildModeCategory === 'door1') rotBtn.style.display = 'flex';

  const dirX = -Math.sin(yaw) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw) * Math.cos(pitch);
  let foundTarget = null, bestDist = 5.5;

  for (let i = 0; i < placedDoors.length; i++) {
    const d = placedDoors.at(i);
    const targetAng = d.open ? (Math.PI * 0.5) : 0;
    d.animAngle = (d.animAngle || 0) + (targetAng - (d.animAngle || 0)) * Math.min(1, dt * 10);

    const ang = d.rotY + d.animAngle;
    const cy = Math.cos(ang), sy = Math.sin(ang);
    const px = d.x - lastBuildPos.x, py = d.y - lastBuildPos.y, pz = d.z - lastBuildPos.z;
    const mat = mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1), vpMatrix);
    drawMesh(door1Mesh, door1Tex, mat);

    const cx = d.x + 1.25 * cy, cz = d.z - 1.25 * sy;
    for (let t = 0.3; t <= bestDist; t += 0.25) {
      const rx = playerPos.x + dirX * t, ry = playerPos.y + dirY * t, rz = playerPos.z + dirZ * t;
      if (ry >= d.y && ry <= d.y + 3.5 && Math.hypot(rx - cx, rz - cz) < 1.45) {
        foundTarget = d; bestDist = t; break;
      }
    }
  }

  targetedDoor = foundTarget;
  if (targetedDoor) {
    doorActionBtn.style.display = 'block';
    doorActionBtn.innerText = targetedDoor.open ? 'закрыть' : 'открыть';
  } else {
    doorActionBtn.style.display = 'none';
  }
}

if (typeof renderHouses === 'function') {
  const prevHousesDoor = renderHouses;
  renderHouses = function(vpMatrix) { prevHousesDoor(vpMatrix); updateAndRenderDoors(vpMatrix); };
}

if (typeof populateQuickInventory === 'function') {
  const prevPopDoor = populateQuickInventory;
  populateQuickInventory = function() {
    prevPopDoor();
    const gH = document.getElementById('invHousesGrid');
    if (gH) {
      const dSlot = document.createElement('div');
      dSlot.className = 'inv-slot' + (buildModeCategory === 'door1' ? ' selected' : '');
      dSlot.style.backgroundImage = "url('door1.png')";
      dSlot.style.backgroundSize = 'contain'; dSlot.style.backgroundRepeat = 'no-repeat'; dSlot.style.backgroundPosition = 'center';
      dSlot.innerText = 'Дверь';
      dSlot.onclick = () => {
        buildModeCategory = 'door1';
        if (typeof updateSelectorCube === 'function') updateSelectorCube("url('door1.png')", 'Дверь');
        if (typeof updateWeaponUI === 'function') updateWeaponUI();
        if (typeof quickInvModal !== 'undefined') quickInvModal.style.display = 'none';
      };
      gH.appendChild(dSlot);
    }
  };
}
if (typeof serializeWorldToJavaFormat === 'function') {
  const prevSerDoor = serializeWorldToJavaFormat;
  serializeWorldToJavaFormat = function() {
    const obj = prevSerDoor();
    if (obj && obj.Data) obj.Data.Doors = placedDoors.map(d => ({ x: d.x, y: d.y, z: d.z, rotY: d.rotY, open: !!d.open }));
    return obj;
  };
}

if (typeof loadWorldFromJavaFormat === 'function') {
  const prevLoadDoor = loadWorldFromJavaFormat;
  loadWorldFromJavaFormat = function(jsonObj) {
    const ok = prevLoadDoor(jsonObj);
    if (ok && jsonObj && jsonObj.Data && Array.isArray(jsonObj.Data.Doors)) {
      placedDoors.length = 0;
      for (let i = 0; i < jsonObj.Data.Doors.length; i++) {
        const d = jsonObj.Data.Doors.at(i);
        placedDoors.push({ x: d.x, y: d.y, z: d.z, rotY: d.rotY || 0, open: !!d.open, animAngle: d.open ? (Math.PI * 0.5) : 0 });
      }
    }
    return ok;
  };
}

const knownDoorUids = new Map();
const pendingDoorBatches = new Map();
let outboundDoorOps = new Array();
let doorSeqCounter = 1;

setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected) {
    if (knownDoorUids.size > 0) { knownDoorUids.clear(); pendingDoorBatches.clear(); outboundDoorOps.length = 0; }
    return;
  }
  const curUids = new Set();
  for (let i = 0; i < placedDoors.length; i++) {
    const d = placedDoors.at(i);
    const rY = Number((d.rotY || 0).toFixed(4));
    const st = rY + '|' + (d.open ? 1 : 0);
    if (!d.uid) {
      d.uid = 'd_' + mpMyId + '_' + Math.random().toString(36).slice(2, 7);
      knownDoorUids.set(d.uid, st);
      outboundDoorOps.push(new Array(1, d.uid, Number(d.x.toFixed(3)), Number(d.y.toFixed(3)), Number(d.z.toFixed(3)), rY, d.open ? 1 : 0));
    } else if (knownDoorUids.get(d.uid) !== st) {
      knownDoorUids.set(d.uid, st);
      outboundDoorOps.push(new Array(2, d.uid, d.open ? 1 : 0));
    }
    curUids.add(d.uid);
  }
  for (const uid of knownDoorUids.keys()) {
    if (!curUids.has(uid)) { knownDoorUids.delete(uid); outboundDoorOps.push(new Array(0, uid)); }
  }
  if (outboundDoorOps.length > 0) {
    const seq = doorSeqCounter++;
    const ops = outboundDoorOps.slice();
    outboundDoorOps.length = 0;
    pendingDoorBatches.set(seq, { seq: seq, ops: ops, tries: 0 });
    broadcastPacket({ type: 'C27_DoorBatch', seq: seq, ops: ops });
  }
  for (const [seq, item] of pendingDoorBatches) {
    item.tries++;
    if (item.tries > 18) { pendingDoorBatches.delete(seq); continue; }
    broadcastPacket({ type: 'C27_DoorBatch', seq: seq, ops: item.ops });
  }
}, 120);

if (typeof handleIncomingPacket === 'function') {
  const prevHandleDoor = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (pkt && pkt.type === 'C00_RequestWorld' && typeof mpIsHost !== 'undefined' && mpIsHost && typeof placedDoors !== 'undefined') {
      const list = placedDoors.map((d, i) => {
        if (!d.uid) d.uid = 'srv_d_' + i;
        return new Array(d.uid, d.x, d.y, d.z, d.rotY || 0, d.open ? 1 : 0);
      });
      broadcastPacket({ type: 'S27_DoorsWelcome', target: senderId, doors: list });
    }
    if (pkt && pkt.type === 'S27_DoorsWelcome' && !mpIsHost && pkt.target === mpMyId && Array.isArray(pkt.doors)) {
      placedDoors.length = 0;
      knownDoorUids.clear();
      for (let i = 0; i < pkt.doors.length; i++) {
        const d = pkt.doors.at(i);
        const isOp = d.at(5) === 1;
        knownDoorUids.set(d.at(0), Number((d.at(4) || 0).toFixed(4)) + '|' + (isOp ? 1 : 0));
        placedDoors.push({ uid: d.at(0), x: d.at(1), y: d.at(2), z: d.at(3), rotY: d.at(4), open: isOp, animAngle: isOp ? (Math.PI * 0.5) : 0 });
      }
      return;
    }
    if (pkt && pkt.type === 'C27_DoorAck' && pkt.target === mpMyId) { pendingDoorBatches.delete(pkt.seq); return; }
    if (pkt && pkt.type === 'C27_DoorBatch' && Array.isArray(pkt.ops)) {
      for (let i = 0; i < pkt.ops.length; i++) {
        const op = pkt.ops.at(i);
        const k = op.at(0), uid = op.at(1);
        if (k === 1 && !knownDoorUids.has(uid)) {
          const rY = op.at(5), isOpen = op.at(6) === 1;
          knownDoorUids.set(uid, rY + '|' + (isOpen ? 1 : 0));
          placedDoors.push({ uid: uid, x: op.at(2), y: op.at(3), z: op.at(4), rotY: rY, open: isOpen, animAngle: isOpen ? (Math.PI * 0.5) : 0 });
        } else if (k === 2) {
          const d = placedDoors.find(x => x.uid === uid);
          if (d) { d.open = op.at(2) === 1; knownDoorUids.set(uid, Number((d.rotY || 0).toFixed(4)) + '|' + (d.open ? 1 : 0)); }
        } else if (k === 0) {
          knownDoorUids.delete(uid);
          const idx = placedDoors.findIndex(x => x.uid === uid);
          if (idx !== -1) placedDoors.splice(idx, 1);
        }
      }
      broadcastPacket({ type: 'C27_DoorAck', target: senderId, seq: pkt.seq });
      return;
    }
    prevHandleDoor(senderId, pkt);
  };
}
setInterval(() => {
  if (typeof entities === 'undefined' || !Array.isArray(entities) || placedDoors.length === 0) return;
  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    if (!e || e.dead) continue;
    const rad = e.radius || 0.35, h = e.height || 1.6;
    for (let j = 0; j < placedDoors.length; j++) {
      const d = placedDoors.at(j);
      if (e.y + h <= d.y + 0.02 || e.y >= d.y + 3.48) continue;
      const ang = d.rotY + (d.animAngle || 0);
      const dx = e.x - d.x, dz = e.z - d.z;
      const c = Math.cos(ang), s = Math.sin(ang);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const halfThick = 0.08 + rad;
      if (lx + rad > -0.05 && lx - rad < 2.55 && Math.abs(lz) < halfThick) {
        const push = (lz >= 0 ? 1 : -1) * (halfThick - Math.abs(lz) + 0.02);
        e.x += push * s;
        e.z += push * c;
      }
    }
  }
}, 25);

