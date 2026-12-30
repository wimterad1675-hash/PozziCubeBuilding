const car1Tex = loadTexture('car1.png');
let car1Mesh = null, car1WheelMesh = null;
let car1HalfW = 0.75, car1HalfD = 1.6, car1WheelRadius = 0.25;
let car1WheelOffsets = new Array();
const vehicles = new Array();

function buildWheelMesh(radius, width) {
  const v = new Array(), ind = new Array(), segs = 16, hw = width * 0.5;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
    const y0 = Math.cos(a0) * radius, z0 = Math.sin(a0) * radius;
    const y1 = Math.cos(a1) * radius, z1 = Math.sin(a1) * radius;
    let b = v.length / 6;
    v.push(-hw,y0,z0,0.02,0.02,0.22, hw,y0,z0,0.08,0.02,0.22, hw,y1,z1,0.08,0.08,0.22, -hw,y1,z1,0.02,0.08,0.22);
    ind.push(b,b+1,b+2, b,b+2,b+3, b,b+2,b+1, b,b+3,b+2);
    b = v.length / 6;
    v.push(-hw,0,0,0.05,0.05,0.65, -hw,y0,z0,0.02,0.02,0.45, -hw,y1,z1,0.08,0.08,0.45);
    ind.push(b,b+1,b+2, b,b+2,b+1);
    b = v.length / 6;
    v.push(hw,0,0,0.05,0.05,0.65, hw,y1,z1,0.08,0.08,0.45, hw,y0,z0,0.02,0.02,0.45);
    ind.push(b,b+1,b+2, b,b+2,b+1);
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

function loadPrismaCarObj(url, targetHeight) {
  fetch(url).then(r => r.text()).then(text => {
    const rawV = new Array(), rawVt = new Array();
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines.at(i).trim();
      if (line.startsWith('v ')) {
        const p = line.split(/\s+/);
        const x = Number(p.at(1)), y = Number(p.at(2)), z = Number(p.at(3));
        rawV.push(x, y, z);
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      } else if (line.startsWith('vt ')) {
        const p = line.split(/\s+/);
        rawVt.push(Number(p.at(1)), 1.0 - Number(p.at(2)));
      }
    }

    const bodyMirrorZ = -2.1219, cabinCenterZ = -2.1258;
    const rawH = Math.max(0.0001, maxY - minY), groundLift = 0.08;
    const scale = (targetHeight - groundLift) / rawH, midLengthX = (minX + maxX) * 0.5;
    const halfWidth = Math.abs(-1.8303 - bodyMirrorZ) * scale * 1.45;
    const halfLength = ((maxX - minX) * 0.5) * scale;
    car1HalfW = Math.max(0.55, halfWidth); car1HalfD = Math.max(0.9, halfLength);

    const outV = new Array(), outInd = new Array(), seenCabinTris = new Set();
    function pushTri(p0, p1, p2, isBody) {
      const ax = p1.x - p0.x, ay = p1.y - p0.y, az = p1.z - p0.z;
      const bx = p2.x - p0.x, by = p2.y - p0.y, bz = p2.z - p0.z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const area = Math.hypot(nx, ny, nz) * 0.5;
      if (area < 0.00001) return;
      if (!isBody) {
        const key = `${Math.round((p0.x+p1.x+p2.x)*200)},${Math.round((p0.y+p1.y+p2.y)*200)},${Math.round((p0.z+p1.z+p2.z)*200)}`;
        if (seenCabinTris.has(key)) return;
        seenCabinTris.add(key);
      }
      const shade = Math.max(0.68, Math.min(1.0, 0.84 + (ny / Math.max(0.0001, area * 2)) * 0.16));
      const base = outV.length / 6;
      outV.push(p0.x,p0.y,p0.z,p0.u,p0.v,shade, p1.x,p1.y,p1.z,p1.u,p1.v,shade, p2.x,p2.y,p2.z,p2.u,p2.v,shade);
      outInd.push(base, base + 1, base + 2, base, base + 2, base + 1);
    }

    let currentGroup = 'prisma-m0';
    for (let i = 0; i < lines.length; i++) {
      const line = lines.at(i).trim();
      if (line.startsWith('g ')) { currentGroup = line.substring(2).trim(); continue; }
      if (!line.startsWith('f ')) continue;
      const isBody = (currentGroup === 'prisma-m0');
      const tokens = line.split(/\s+/).slice(1), fVerts = new Array();
      for (let t = 0; t < tokens.length; t++) {
        const parts = tokens.at(t).split('/');
        const vi = (Number(parts.at(0)) - 1) * 3;
        const vti = parts.length > 1 && parts.at(1) !== '' ? (Number(parts.at(1)) - 1) * 2 : -1;
        const origZ = rawV.at(vi + 2);
        const sideX = isBody ? ((origZ - bodyMirrorZ) * scale * 1.45) : ((origZ - cabinCenterZ) * scale);
        fVerts.push({ x: sideX, y: (rawV.at(vi + 1) - minY) * scale + groundLift, z: -(rawV.at(vi) - midLengthX) * scale, u: vti >= 0 ? rawVt.at(vti) : 0.5, v: vti >= 0 ? rawVt.at(vti + 1) : 0.5 });
      }
      for (let t = 1; t < fVerts.length - 1; t++) {
        const p0 = fVerts.at(0), p1 = fVerts.at(t), p2 = fVerts.at(t + 1);
        pushTri(p0, p1, p2, isBody);
        if (isBody) pushTri({ x:-p0.x, y:p0.y, z:p0.z, u:p0.u, v:p0.v }, { x:-p2.x, y:p2.y, z:p2.z, u:p2.u, v:p2.v }, { x:-p1.x, y:p1.y, z:p1.z, u:p1.u, v:p1.v }, true);
      }
    }
    const buf = createMeshBuffer(); updateMeshBuffer(buf, outV, outInd); car1Mesh = buf;

    const frontWheelZ = -(1.11 - midLengthX) * scale, rearWheelZ = -(-0.6 - midLengthX) * scale;
    const wheelTrackX = halfWidth * 0.88;
    car1WheelRadius = 0.24 * scale;
    car1WheelMesh = buildWheelMesh(car1WheelRadius, 0.22 * scale);
    car1WheelOffsets = new Array(
      { x: -wheelTrackX, y: car1WheelRadius, z: frontWheelZ, front: true },
      { x:  wheelTrackX, y: car1WheelRadius, z: frontWheelZ, front: true },
      { x: -wheelTrackX, y: car1WheelRadius, z: rearWheelZ,  front: false },
      { x:  wheelTrackX, y: car1WheelRadius, z: rearWheelZ,  front: false }
    );
  }).catch(() => {});
}
loadPrismaCarObj('car1.obj', 1.5);
let seatedVehicle = null;
const MAX_CAR_PASSENGERS = 7;
const MAX_CAR_SPEED = 60.0 / 3.6;

const enterCarBtn = document.createElement('button');
enterCarBtn.id = 'enterCarBtn';
enterCarBtn.className = 'action-btn';
enterCarBtn.innerText = 'Сесть';
enterCarBtn.style.cssText = 'display:none;top:calc(2% + 36px + 2% + 9vmin + 2%);right:2%;width:14vmin;height:8vmin;background:rgba(20,130,220,0.85);border:2px solid #88ccff;border-radius:6px;font-size:12px;z-index:26;';
const hudContainer = document.getElementById('gameHud');
if (hudContainer) hudContainer.appendChild(enterCarBtn);

function spawnCar1At(x, y, z, rotY) {
  vehicles.push({
    type: 'custom:car1', x: x, y: y, z: z,
    velY: 0, speed: 0, grounded: false,
    rotY: rotY || 0, wheelSpin: 0,
    passengers: new Array()
  });
}

function toLocalCar(px, pz, v) {
  const dx = px - v.x, dz = pz - v.z;
  const c = Math.cos(v.rotY), s = Math.sin(v.rotY);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}

function checkVehiclePartsCollision(minX, maxX, minY, maxY, minZ, maxZ) {
  const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
  const hw = (maxX - minX) * 0.5, hd = (maxZ - minZ) * 0.5;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles.at(i);
    if (v === seatedVehicle) continue;
    if (Math.abs(cx - v.x) > 3.5 || Math.abs(cz - v.z) > 3.5) continue;
    const loc = toLocalCar(cx, cz, v);
    const w = car1HalfW * 0.92, d = car1HalfD * 0.92;
    const parts = new Array(
      { x0: -w, x1: w, y0: 0.0, y1: 0.38, z0: -d, z1: d },
      { x0: -w, x1: w, y0: 0.38, y1: 0.78, z0: -d, z1: -d * 0.38 },
      { x0: -w, x1: w, y0: 0.38, y1: 0.78, z0: d * 0.42, z1: d },
      { x0: -w, x1: -w + 0.14, y0: 0.38, y1: 0.72, z0: -d * 0.38, z1: d * 0.42 },
      { x0: w - 0.14, x1: w, y0: 0.38, y1: 0.72, z0: -d * 0.38, z1: d * 0.42 }
    );
    for (let p = 0; p < parts.length; p++) {
      const b = parts.at(p);
      if (loc.x + hw > b.x0 && loc.x - hw < b.x1 && maxY > v.y + b.y0 && minY < v.y + b.y1 && loc.z + hd > b.z0 && loc.z - hd < b.z1) return true;
    }
  }
  return false;
}

const prevPlayerColVeh = checkPlayerCollision;
checkPlayerCollision = function(ex, ey, ez) {
  if (seatedVehicle) return false;
  if (prevPlayerColVeh(ex, ey, ez)) return true;
  const minY = ey - EYE_HEIGHT;
  return checkVehiclePartsCollision(ex - PLAYER_RADIUS, ex + PLAYER_RADIUS, minY, minY + PLAYER_HEIGHT, ez - PLAYER_RADIUS, ez + PLAYER_RADIUS);
};

function tryBreakVehicle() {
  const dir = { x: -Math.sin(yaw)*Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw)*Math.cos(pitch) };
  for (let d = 0.3; d <= 6.0; d += 0.12) {
    const rx = playerPos.x + dir.x * d, ry = playerPos.y + dir.y * d, rz = playerPos.z + dir.z * d;
    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles.at(i);
      if (v === seatedVehicle) continue;
      const loc = toLocalCar(rx, rz, v);
      if (Math.abs(loc.x) <= car1HalfW && Math.abs(loc.z) <= car1HalfD && ry >= v.y && ry <= v.y + 1.55) {
        vehicles.splice(i, 1);
        return true;
      }
    }
  }
  return false;
}

document.addEventListener('touchstart', e => {
  if (e.target && (e.target.id === 'breakBtn' || (e.target.closest && e.target.closest('#breakBtn')))) {
    if (tryBreakVehicle()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
}, { capture: true, passive: false });
document.addEventListener('mousedown', e => {
  if (e.target && (e.target.id === 'breakBtn' || (e.target.closest && e.target.closest('#breakBtn')))) {
    if (tryBreakVehicle()) { e.stopImmediatePropagation(); }
  }
}, { capture: true });
function checkVehicleWorldCollision(v, testX, testY, testZ) {
  const minX = testX - car1HalfW * 0.72, maxX = testX + car1HalfW * 0.72;
  const minZ = testZ - car1HalfD * 0.72, maxZ = testZ + car1HalfD * 0.72;
  if (typeof checkBoxHouseCollision === 'function' && checkBoxHouseCollision(minX, maxX, testY + 0.05, testY + 1.45, minZ, maxZ)) return true;
  if (typeof checkRotatedBlocksCollision === 'function' && checkRotatedBlocksCollision(testX, testY + 0.05, testZ, car1HalfW * 0.65, 1.4)) return true;
  for (let by = Math.floor(testY + 0.05); by <= Math.floor(testY + 1.4); by++) {
    for (let bz = Math.round(minZ); bz <= Math.round(maxZ); bz++) {
      for (let bx = Math.round(minX); bx <= Math.round(maxX); bx++) {
        if (getBlock(bx, by, bz) !== 0 && maxX > bx - 0.5 && minX < bx + 0.5 && testY + 0.05 < by + 1 && testY + 1.45 > by) return true;
      }
    }
  }
  return false;
}

(function initVehicleUI() {
  const tV = document.getElementById('tabVehicles'), gV = document.getElementById('invVehiclesGrid');
  if (tV && gV) {
    tV.onclick = () => {
      const tabs = document.querySelectorAll('.inv-tab'), grids = document.querySelectorAll('.inv-grid');
      for (let i = 0; i < tabs.length; i++) tabs.item(i).classList.remove('active');
      for (let i = 0; i < grids.length; i++) grids.item(i).style.display = 'none';
      tV.classList.add('active'); gV.style.display = 'grid'; gV.innerHTML = '';

      const vSlot = document.createElement('div');
      vSlot.className = 'inv-slot' + (buildModeCategory === 'vehicles' ? ' selected' : '');
      vSlot.style.backgroundImage = `url('car1.png')`;
      vSlot.style.backgroundSize = 'contain'; vSlot.style.backgroundRepeat = 'no-repeat'; vSlot.style.backgroundPosition = 'center';
      vSlot.innerText = 'Car 1';
      vSlot.onclick = () => {
        buildModeCategory = 'vehicles';
        if (typeof updateSelectorCube === 'function') updateSelectorCube(`url('car1.png')`, 'Car 1');
        if (typeof updateWeaponUI === 'function') updateWeaponUI();
        quickInvModal.style.display = 'none';
      };
      gV.appendChild(vSlot);
    };
  }

  const doSpawnCar = e => {
    if (buildModeCategory !== 'vehicles') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const res = raycast();
    const sx = res.hit ? res.px : Math.round(playerPos.x - Math.sin(yaw) * 4);
    const sy = res.hit ? (res.by + 1) : Math.floor(playerPos.y - EYE_HEIGHT + 0.5);
    const sz = res.hit ? res.pz : Math.round(playerPos.z - Math.cos(yaw) * 4);
    const rot = (typeof buildRotDeg !== 'undefined' && buildRotDeg !== 0) ? (buildRotDeg * Math.PI / 180) : yaw;
    spawnCar1At(sx, sy, sz, rot);
  };

  document.addEventListener('touchstart', e => { if (e.target && e.target.id === 'buildBtn') doSpawnCar(e); }, { capture: true, passive: false });
  document.addEventListener('mousedown', e => { if (e.target && e.target.id === 'buildBtn') doSpawnCar(e); }, { capture: true });

  const toggleSeat = e => {
    e.preventDefault(); e.stopPropagation();
    if (seatedVehicle) {
      const idx = seatedVehicle.passengers.indexOf('local_player');
      if (idx !== -1) seatedVehicle.passengers.splice(idx, 1);
      playerPos.x = seatedVehicle.x - Math.cos(seatedVehicle.rotY) * (car1HalfW + 0.8);
      playerPos.z = seatedVehicle.z + Math.sin(seatedVehicle.rotY) * (car1HalfW + 0.8);
      playerPos.y = seatedVehicle.y + EYE_HEIGHT;
      seatedVehicle = null;
      enterCarBtn.innerText = 'Сесть';
      return;
    }
    let nearest = null, bestD = 3.5;
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles.at(i);
      const d = Math.hypot(playerPos.x - v.x, playerPos.z - v.z);
      if (d < bestD && v.passengers.length < MAX_CAR_PASSENGERS) { nearest = v; bestD = d; }
    }
    if (nearest) {
      nearest.passengers.push('local_player');
      seatedVehicle = nearest;
      yaw = nearest.rotY;
      enterCarBtn.innerText = 'Выйти';
    }
  };
  enterCarBtn.ontouchstart = toggleSeat;
  enterCarBtn.onmousedown = toggleSeat;
})();

let lastVehTime = performance.now();
function updateAndRenderVehicles(vpMatrix) {
  const now = performance.now(), dt = Math.min(0.05, (now - lastVehTime) / 1000); lastVehTime = now;
  let nearCar = false;

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles.at(i);
    if (v.y < -20.0) { v.y = 35.0; v.velY = 0; }

      if (v === seatedVehicle) {
      const seatIndex = v.passengers.indexOf('local_player');
        const isDriver = (seatIndex === 0 && (!v._remoteDrivingUntil || Date.now() > v._remoteDrivingUntil));

      if (isDriver) {
        const throttle = -joyVec.y, steer = joyVec.x;
        if (Math.abs(throttle) > 0.05) {
          v.speed = Math.max(-MAX_CAR_SPEED * 0.45, Math.min(MAX_CAR_SPEED, v.speed + throttle * 11.0 * dt));
        } else {
          v.speed *= Math.pow(0.25, dt);
        }
        if (Math.abs(v.speed) > 0.2) {
          const dirSign = v.speed >= 0 ? 1 : -1;
          v.rotY -= steer * 2.1 * dt * dirSign;
        }
        const moveStep = v.speed * dt;
        const nx = v.x - Math.sin(v.rotY) * moveStep;
        const nz = v.z - Math.cos(v.rotY) * moveStep;
        if (!checkVehicleWorldCollision(v, nx, v.y, nz)) {
          v.x = nx; v.z = nz;
        } else if (!checkVehicleWorldCollision(v, nx, v.y + 1.05, nz)) {
          v.x = nx; v.z = nz; v.y += 1.02;
        } else {
          v.speed = 0;
        }
        v.wheelSpin += (v.speed / Math.max(0.1, car1WheelRadius)) * dt;
      }

      const sideOff = (seatIndex % 2 === 0) ? -0.26 : 0.26;
      const backOff = Math.floor(seatIndex / 2) * 0.45 - 0.15;
      const cy = Math.cos(v.rotY), sy = Math.sin(v.rotY);
      playerPos.x = v.x + sideOff * cy - backOff * sy;
      playerPos.z = v.z - sideOff * sy - backOff * cy;
      playerPos.y = v.y + 2.0;
      velY = 0;
    } else {
      v.speed *= Math.pow(0.1, dt);
    }
    v.velY -= 24.0 * dt;
    const dy = v.velY * dt;
    if (!checkVehicleWorldCollision(v, v.x, v.y + dy, v.z)) {
      v.y += dy; v.grounded = false;
    } else {
      if (v.velY < 0) v.grounded = true;
      v.velY = 0;
    }

    if (Math.hypot(playerPos.x - v.x, playerPos.z - v.z) < 3.5) nearCar = true;

    if (car1Mesh) {
      const rx = v.x - lastBuildPos.x, ry = v.y - lastBuildPos.y, rz = v.z - lastBuildPos.z;
      const cy = Math.cos(v.rotY), sy = Math.sin(v.rotY);
      const bodyMat = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1);
      drawMesh(car1Mesh, car1Tex, mulMat4(bodyMat, vpMatrix));

      if (car1WheelMesh) {
        const sc = Math.cos(v.wheelSpin || 0), ss = Math.sin(v.wheelSpin || 0);
        const spinMat = new Array(1,0,0,0, 0,sc,ss,0, 0,-ss,sc,0, 0,0,0,1);
        for (let w = 0; w < car1WheelOffsets.length; w++) {
          const wo = car1WheelOffsets.at(w);
          const wPosMat = new Array(1,0,0,0, 0,1,0,0, 0,0,1,0, wo.x,wo.y,wo.z,1);
          drawMesh(car1WheelMesh, car1Tex, mulMat4(mulMat4(mulMat4(spinMat, wPosMat), bodyMat), vpMatrix));
        }
      }
    }
  }

  enterCarBtn.style.display = (seatedVehicle || nearCar) ? 'flex' : 'none';
}

if (typeof renderHouses === 'function') {
  const prevRenderHouses = renderHouses;
  renderHouses = function(vpMatrix) {
    prevRenderHouses(vpMatrix);
    updateAndRenderVehicles(vpMatrix);
  };
}

