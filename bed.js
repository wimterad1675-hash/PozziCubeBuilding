const bedTex = loadTexture('bed.png');
const placedBeds = new Array();
let sleepingBed = null;

function createPrismaBedMesh() {
  const v = new Array(), ind = new Array();

  function quad(ax,ay,az,au,av, bx,by,bz,bu,bv, cx,cy,cz,cu,cv, dx,dy,dz,du,dv, sh) {
    const b = v.length / 6;
    v.push(ax,ay,az,au,av,sh, bx,by,bz,bu,bv,sh, cx,cy,cz,cu,cv,sh, dx,dy,dz,du,dv,sh);
    ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }

  function boxUV(x0, y0, z0, x1, y1, z1, u0, v0, u1, v1) {
    quad(x0,y1,z1,u0,v1, x1,y1,z1,u1,v1, x1,y1,z0,u1,v0, x0,y1,z0,u0,v0, 1.00);
    quad(x0,y0,z0,u0,v0, x1,y0,z0,u1,v0, x1,y0,z1,u1,v1, x0,y0,z1,u0,v1, 0.55);
    quad(x0,y0,z1,u0,v1, x1,y0,z1,u1,v1, x1,y1,z1,u1,v0, x0,y1,z1,u0,v0, 0.85);
    quad(x1,y0,z0,u0,v1, x0,y0,z0,u1,v1, x0,y1,z0,u1,v0, x1,y1,z0,u0,v0, 0.85);
    quad(x1,y0,z1,u0,v1, x1,y0,z0,u1,v1, x1,y1,z0,u1,v0, x1,y1,z1,u0,v0, 0.72);
    quad(x0,y0,z0,u0,v1, x0,y0,z1,u1,v1, x0,y1,z1,u1,v0, x0,y1,z0,u0,v0, 0.72);
  }

  // 1. МАТРАС -> чисто красная правая половина
  const ru0 = 0.56, rv0 = 0.05, ru1 = 0.96, rv1 = 0.95;
  boxUV(-0.84, 0.82, -1.34, 0.84, 0.88, 1.34, ru0, rv0, ru1, rv1);

  // 2. ТОНКИЙ КАРКАС С ВЫРЕЗОМ -> чисто синяя зона слева
  const bu0 = 0.05, bv0 = 0.36, bu1 = 0.44, bv1 = 0.62;
  boxUV( 0.83, 0.00,  1.34,  1.00, 1.00,  1.50, bu0, bv0, bu1, bv1);
  boxUV(-1.00, 0.00,  1.34, -0.83, 1.00,  1.50, bu0, bv0, bu1, bv1);
  boxUV( 0.83, 0.00, -1.50,  1.00, 1.60, -1.34, bu0, bv0, bu1, bv1);
  boxUV(-1.00, 0.00, -1.50, -0.83, 1.60, -1.34, bu0, bv0, bu1, bv1);
  boxUV( 0.83, 0.84, -1.34,  1.00, 1.00,  1.34, bu0, bv0, bu1, bv1);
  boxUV(-1.00, 0.84, -1.34, -0.83, 1.00,  1.34, bu0, bv0, bu1, bv1);
  boxUV(-0.83, 0.84,  1.34,  0.83, 1.00,  1.50, bu0, bv0, bu1, bv1);
  boxUV(-0.83, 0.84, -1.50,  0.83, 1.60, -1.34, bu0, bv0, bu1, bv1);

  // 3. ПОДУШКА СО СКОШЕННЫМ ВЕРХОМ -> чисто зелёная зона слева сверху
  const gu0 = 0.05, gv0 = 0.04, gu1 = 0.44, gv1 = 0.28;
  boxUV(-0.78, 0.88, -1.28, 0.78, 1.08, -0.52, gu0, gv0, gu1, gv1);
  quad(-0.62,1.24,-0.62,gu0,gv1,  0.62,1.24,-0.62,gu1,gv1,  0.62,1.24,-1.18,gu1,gv0, -0.62,1.24,-1.18,gu0,gv0, 1.00);
  quad(-0.78,1.08,-0.52,gu0,gv1,  0.78,1.08,-0.52,gu1,gv1,  0.62,1.24,-0.62,gu1,gv0, -0.62,1.24,-0.62,gu0,gv0, 0.92);
  quad( 0.78,1.08,-1.28,gu0,gv1, -0.78,1.08,-1.28,gu1,gv1, -0.62,1.24,-1.18,gu1,gv0,  0.62,1.24,-1.18,gu0,gv0, 0.92);
  quad( 0.78,1.08,-0.52,gu0,gv1,  0.78,1.08,-1.28,gu1,gv1,  0.62,1.24,-1.18,gu1,gv0,  0.62,1.24,-0.62,gu0,gv0, 0.85);
  quad(-0.78,1.08,-1.28,gu0,gv1, -0.78,1.08,-0.52,gu1,gv1, -0.62,1.24,-0.62,gu1,gv0, -0.62,1.24,-1.18,gu0,gv0, 0.85);

  const buf = createMeshBuffer();
  updateMeshBuffer(buf, v, ind);
  return buf;
}

const bedMesh = createPrismaBedMesh();
let targetedBed = null;
const bedActionBtn = document.createElement('button');
bedActionBtn.id = 'bedActionBtn';
bedActionBtn.innerText = 'лечь';
bedActionBtn.style.cssText = 'display:none;position:fixed;left:50%;top:69%;transform:translate(-50%,-50%);padding:8px 18px;background:rgba(15,15,20,0.85);border:2px solid #90cdf4;border-radius:6px;color:#fff;font-size:13px;z-index:88;cursor:pointer;';
const hudBedEl = document.getElementById('gameHud');
if (hudBedEl) hudBedEl.appendChild(bedActionBtn);

function toggleSleepOnBed() {
  if (sleepingBed) {
    playerPos.y = sleepingBed.y + 0.95 + (typeof EYE_HEIGHT !== 'undefined' ? EYE_HEIGHT : 1.62);
    sleepingBed = null;
    bedActionBtn.style.display = 'none';
    return;
  }
  if (targetedBed) {
    sleepingBed = targetedBed;
    window.playerSpawnBed = { x: sleepingBed.x, y: sleepingBed.y + 0.95, z: sleepingBed.z };
    yaw = sleepingBed.rotY;
    pitch = 0.25;
  }
}
bedActionBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); toggleSleepOnBed(); }, { passive: false });
bedActionBtn.addEventListener('mousedown', e => { e.stopPropagation(); toggleSleepOnBed(); });

function checkSingleBedHit(b, ex, ey, ez, m) {
  if (sleepingBed === b) return false;
  const dx = ex - b.x, dz = ez - b.z;
  const c = Math.cos(b.rotY), s = Math.sin(b.rotY);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const minY = ey - m.eye, maxY = minY + m.height;

  // 1. Основной корпус кровати и матрас (высота до 1.00)
  if (maxY > b.y + 0.02 && minY < b.y + 1.00 && Math.abs(lx) < 1.00 + m.radius && Math.abs(lz) < 1.50 + m.radius) {
    return true;
  }
  // 2. Подушка у изголовья (высота до 1.24)
  if (maxY > b.y + 0.88 && minY < b.y + 1.24 && Math.abs(lx) < 0.78 + m.radius && lz + m.radius > -1.28 && lz - m.radius < -0.52) {
    return true;
  }
  // 3. Высокая задняя спинка каркаса (высота до 1.60)
  if (maxY > b.y + 0.02 && minY < b.y + 1.60 && Math.abs(lx) < 1.00 + m.radius && lz + m.radius > -1.50 && lz - m.radius < -1.34) {
    return true;
  }
  return false;
}
if (typeof checkPlayerCollision === 'function') {
  const prevBedCol = checkPlayerCollision;
  checkPlayerCollision = function(ex, ey, ez) {
    if (sleepingBed) return false;
    if (prevBedCol(ex, ey, ez)) return true;
    const m = typeof getPlayerMetrics === 'function' ? getPlayerMetrics() : { radius: 0.3, height: 1.8, eye: 1.62 };
    for (let i = 0; i < placedBeds.length; i++) {
      if (checkSingleBedHit(placedBeds.at(i), ex, ey, ez, m)) return true;
    }
    return false;
  };
}

function placeBedAtCrosshair() {
  const res = raycast();
  if (!res.hit) return;
  const deg = typeof buildRotDeg !== 'undefined' ? buildRotDeg : 0;
  const rot = deg * Math.PI / 180;
  const c = Math.cos(rot), s = Math.sin(rot);
  const gx = res.px + 0.5 * c + 1.0 * s;
  const gz = res.pz - 0.5 * s + 1.0 * c;
  const bedObj = { x: gx, y: res.py, z: gz, rotY: rot };
  placedBeds.push(bedObj);
  if (checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z)) placedBeds.pop();
}

if (typeof handleBuildAction === 'function') {
  const prevBedAct = handleBuildAction;
  handleBuildAction = function() {
    if (typeof buildModeCategory !== 'undefined' && buildModeCategory === 'bed1') { placeBedAtCrosshair(); return; }
    prevBedAct();
  };
}

if (typeof breakBlock === 'function') {
  const prevBedBreak = breakBlock;
  breakBlock = function() {
    if (targetedBed) {
      if (sleepingBed === targetedBed) sleepingBed = null;
      const idx = placedBeds.indexOf(targetedBed);
      if (idx !== -1) placedBeds.splice(idx, 1);
      targetedBed = null;
      bedActionBtn.style.display = 'none';
      return;
    }
    prevBedBreak();
  };
}
function updateAndRenderBeds(vpMatrix) {
  const rotBtn = document.getElementById('rotBuildBtn');
  if (rotBtn && typeof buildModeCategory !== 'undefined' && buildModeCategory === 'bed1') rotBtn.style.display = 'flex';

  if (sleepingBed) {
    if (placedBeds.indexOf(sleepingBed) === -1) { sleepingBed = null; }
    else {
      const cy = Math.cos(sleepingBed.rotY), sy = Math.sin(sleepingBed.rotY);
      playerPos.x = sleepingBed.x + sy * 1.15;
      playerPos.z = sleepingBed.z + cy * 1.15;
      playerPos.y = sleepingBed.y + 1.15;
      velY = 0;
      if (typeof joyVec !== 'undefined' && (Math.abs(joyVec.x) > 0.35 || Math.abs(joyVec.y) > 0.35)) toggleSleepOnBed();
    }
  }

  const dirX = -Math.sin(yaw) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw) * Math.cos(pitch);
  let foundBed = null, bestDist = 5.5;

  for (let i = 0; i < placedBeds.length; i++) {
    const b = placedBeds.at(i);
    const cy = Math.cos(b.rotY), sy = Math.sin(b.rotY);
    const px = b.x - lastBuildPos.x, py = b.y - lastBuildPos.y, pz = b.z - lastBuildPos.z;
    const mat = mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1), vpMatrix);
    drawMesh(bedMesh, bedTex, mat);

    for (let t = 0.3; t <= bestDist; t += 0.25) {
      const rx = playerPos.x + dirX * t, ry = playerPos.y + dirY * t, rz = playerPos.z + dirZ * t;
      if (ry >= b.y && ry <= b.y + 1.6 && Math.hypot(rx - b.x, rz - b.z) < 1.75) { foundBed = b; bestDist = t; break; }
    }
  }

  targetedBed = foundBed;
  if (sleepingBed) { bedActionBtn.style.display = 'block'; bedActionBtn.innerText = 'встать'; }
  else if (targetedBed) { bedActionBtn.style.display = 'block'; bedActionBtn.innerText = 'лечь'; }
  else { bedActionBtn.style.display = 'none'; }
}

if (typeof renderPlayerModel === 'function') {
  const prevRenderSleep = renderPlayerModel;
  renderPlayerModel = function(vpMatrix) {
    if (!sleepingBed) { prevRenderSleep(vpMatrix); return; }
    if (cameraMode === 1) return;
    const cy = Math.cos(sleepingBed.rotY), sy = Math.sin(sleepingBed.rotY);
    const px = sleepingBed.x - lastBuildPos.x, py = (sleepingBed.y + 0.90) - lastBuildPos.y, pz = sleepingBed.z - lastBuildPos.z;
    const rxMat = new Array(1,0,0,0, 0,0,-1,0, 0,1,0,0, 0,0,0,1);
    const ryMat = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1);
    const mat = mulMat4(rxMat, ryMat);
    if (playerSkinModel === 'plane' && typeof planeSeg1 !== 'undefined') {
      const sx = playerSkinScale.at(0), syS = playerSkinScale.at(1);
      const m1 = mulMat4(mulMat4(new Array(sx,0,0,0, 0,syS,0,0, 0,0,1,0, 0,0,-1.45*syS,1), mat), vpMatrix);
      drawMesh(planeSeg1, playerTex, m1);
      const m2 = mulMat4(mulMat4(new Array(sx,0,0,0, 0,syS,0,0, 0,0,1,0, 0,0.80*syS,-1.45*syS,1), mat), vpMatrix);
      drawMesh(planeSeg2, playerTex, m2);
      const m3 = mulMat4(mulMat4(new Array(sx,0,0,0, 0,syS,0,0, 0,0,1,0, 0,1.60*syS,-1.45*syS,1), mat), vpMatrix);
      drawMesh(planeSeg3, playerTex, m3); drawMesh(playerPlaneEyesMesh, noseTex, m3);
    } else {
      const sx = playerSkinScale.at(0), syS = playerSkinScale.at(1), sz = playerSkinScale.at(2);
      const mSp = mulMat4(mulMat4(new Array(sx,0,0,0, 0,syS,0,0, 0,0,sz,0, 0,0.2,0.5,1), mat), vpMatrix);
      drawMesh(playerSphereMesh, playerTex, mSp); drawMesh(playerNoseMesh, noseTex, mSp);
    }
  };
}

if (typeof renderHouses === 'function') {
  const prevHousesBed = renderHouses;
  renderHouses = function(vpMatrix) { prevHousesBed(vpMatrix); updateAndRenderBeds(vpMatrix); };
}

if (typeof populateQuickInventory === 'function') {
  const prevPopBed = populateQuickInventory;
  populateQuickInventory = function() {
    prevPopBed();
    const gH = document.getElementById('invHousesGrid');
    if (gH) {
      const bSlot = document.createElement('div');
      bSlot.className = 'inv-slot' + (buildModeCategory === 'bed1' ? ' selected' : '');
      bSlot.style.backgroundImage = "url('bed.png')";
      bSlot.style.backgroundSize = 'contain'; bSlot.style.backgroundRepeat = 'no-repeat'; bSlot.style.backgroundPosition = 'center';
      bSlot.innerText = 'Кровать';
      bSlot.onclick = () => {
        buildModeCategory = 'bed1';
        if (typeof updateSelectorCube === 'function') updateSelectorCube("url('bed.png')", 'Кровать');
        if (typeof updateWeaponUI === 'function') updateWeaponUI();
        if (typeof quickInvModal !== 'undefined') quickInvModal.style.display = 'none';
      };
      gH.appendChild(bSlot);
    }
  };
}

if (typeof serializeWorldToJavaFormat === 'function') {
  const prevSerBed = serializeWorldToJavaFormat;
  serializeWorldToJavaFormat = function() {
    const obj = prevSerBed();
    if (obj && obj.Data) obj.Data.Beds = placedBeds.map(b => ({ x: b.x, y: b.y, z: b.z, rotY: b.rotY }));
    return obj;
  };
}

if (typeof loadWorldFromJavaFormat === 'function') {
  const prevLoadBed = loadWorldFromJavaFormat;
  loadWorldFromJavaFormat = function(jsonObj) {
    const ok = prevLoadBed(jsonObj);
    if (ok && jsonObj && jsonObj.Data && Array.isArray(jsonObj.Data.Beds)) {
      placedBeds.length = 0;
      for (let i = 0; i < jsonObj.Data.Beds.length; i++) {
        const b = jsonObj.Data.Beds.at(i);
        placedBeds.push({ x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0 });
      }
    }
    return ok;
  };
}

const knownBedUids = new Set();
setInterval(() => {
  if (typeof mpConnected === 'undefined' || !mpConnected) { knownBedUids.clear(); return; }
  const cur = new Set();
  for (let i = 0; i < placedBeds.length; i++) {
    const b = placedBeds.at(i);
    if (!b.uid) {
      b.uid = 'bed_' + mpMyId + '_' + Math.random().toString(36).slice(2, 7);
      knownBedUids.add(b.uid);
      broadcastPacket({ type: 'C28_BedAdd', uid: b.uid, x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0 });
    }
    cur.add(b.uid);
  }
  for (const uid of knownBedUids) {
    if (!cur.has(uid)) { knownBedUids.delete(uid); broadcastPacket({ type: 'C28_BedDel', uid: uid }); }
  }
}, 150);

if (typeof handleIncomingPacket === 'function') {
  const prevHandleBed = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (pkt && pkt.type === 'C00_RequestWorld' && typeof mpIsHost !== 'undefined' && mpIsHost) {
      const list = placedBeds.map((b, i) => { if (!b.uid) b.uid = 'srv_b_' + i; return new Array(b.uid, b.x, b.y, b.z, b.rotY || 0); });
      broadcastPacket({ type: 'S28_BedsWelcome', target: senderId, beds: list });
    }
    if (pkt && pkt.type === 'S28_BedsWelcome' && !mpIsHost && pkt.target === mpMyId && Array.isArray(pkt.beds)) {
      placedBeds.length = 0; knownBedUids.clear();
      for (let i = 0; i < pkt.beds.length; i++) {
        const b = pkt.beds.at(i);
        knownBedUids.add(b.at(0));
        placedBeds.push({ uid: b.at(0), x: b.at(1), y: b.at(2), z: b.at(3), rotY: b.at(4) });
      }
      return;
    }
    if (pkt && pkt.type === 'C28_BedAdd' && !knownBedUids.has(pkt.uid)) {
      knownBedUids.add(pkt.uid);
      placedBeds.push({ uid: pkt.uid, x: pkt.x, y: pkt.y, z: pkt.z, rotY: pkt.rotY || 0 });
      return;
    }
    if (pkt && pkt.type === 'C28_BedDel') {
      knownBedUids.delete(pkt.uid);
      const idx = placedBeds.findIndex(x => x.uid === pkt.uid);
      if (idx !== -1) placedBeds.splice(idx, 1);
      return;
    }
    prevHandleBed(senderId, pkt);
  };
}
setInterval(() => {
  if (typeof entities === 'undefined' || !Array.isArray(entities) || placedBeds.length === 0) return;
  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    if (!e || e.dead) continue;
    const rad = e.radius || 0.35, h = e.height || 1.6;
    for (let j = 0; j < placedBeds.length; j++) {
      const b = placedBeds.at(j);
      if (e.y + h <= b.y + 0.02 || e.y >= b.y + 1.55) continue;
      const dx = e.x - b.x, dz = e.z - b.z;
      const c = Math.cos(b.rotY), s = Math.sin(b.rotY);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const maxX = 1.00 + rad, maxZ = 1.50 + rad;
      if (Math.abs(lx) < maxX && Math.abs(lz) < maxZ) {
        if (e.y >= b.y + 0.85 && lz > -1.30) {
          e.y = b.y + 1.02;
          if (e.velY < 0) e.velY = 0;
        } else {
          const penX = maxX - Math.abs(lx), penZ = maxZ - Math.abs(lz);
          let pushX = 0, pushZ = 0;
          if (penX < penZ) pushX = (lx >= 0 ? 1 : -1) * (penX + 0.02);
          else pushZ = (lz >= 0 ? 1 : -1) * (penZ + 0.02);
          e.x += pushX * c + pushZ * s;
          e.z += -pushX * s + pushZ * c;
        }
      }
    }
  }
}, 25);

