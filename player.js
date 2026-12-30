let playerPos = { x: 0, y: 8.0, z: 0 }, yaw = 0, pitch = -0.35;
const PLAYER_RADIUS = 0.3, PLAYER_HEIGHT = 1.8;
let EYE_HEIGHT = 1.62;
let velY = 0, isGrounded = false, cameraMode = 1;
let playerTex = loadTexture('pozzi2.png'), noseTex = loadTexture('original.png');
let playerSkinModel = 'sphere';
let playerSkinScale = new Array(1.0, 1.0, 1.0);

function getPlayerMetrics() {
  const sx = Array.isArray(playerSkinScale) ? playerSkinScale.at(0) : 1.0;
  const sy = Array.isArray(playerSkinScale) ? playerSkinScale.at(1) : 1.0;
  if (playerSkinModel === 'plane') {
    const h = 2.32 * sy;
    const eye = 2.0 * sy;
    EYE_HEIGHT = eye;
    return { radius: Math.min(0.49, 0.395 * sx), height: h, eye: eye };
  }
  const h = Math.max(0.7, 0.92 * sy);
  const eye = Math.max(0.62, h * 0.88);
  EYE_HEIGHT = eye;
  return { radius: Math.max(0.22, 0.3 * sx), height: h, eye: eye };
}

function createPlayerSphereMesh(w, h, d, rings, sectors) {
  const v = new Array(), ind = new Array(), rx = w / 2, ry = h / 2, rz = d / 2;
  for (let r = 0; r <= rings; r++) {
    const phi = (r / rings) * Math.PI, y = Math.cos(phi) * ry, rr = Math.sin(phi);
    for (let s = 0; s <= sectors; s++) {
      const th = (s / sectors) * Math.PI * 2 + Math.PI;
      v.push(-Math.sin(th)*rr*rx, y, -Math.cos(th)*rr*rz, s / sectors, r / rings, 0.78 + 0.22 * Math.cos(phi));
    }
  }
  const st = sectors + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sectors; s++) {
      const i0 = r * st + s, i1 = i0 + 1, i2 = (r + 1) * st + s, i3 = i2 + 1;
      ind.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}
function createPlayerNoseMesh() {
  const v = new Array(), ind = new Array(), cols = 16, rows = 10, rx = 0.512, ry = (0.92 / 3) * 0.52, maxA = Math.PI * 0.40;
  for (let r = 0; r <= rows; r++) {
    const ty = r / rows, y = (0.5 - ty) * 2 * ry, cosY = Math.cos((0.5 - ty) * 0.55);
    for (let c = 0; c <= cols; c++) {
      const tx = c / cols, ax = (tx - 0.5) * 2 * maxA;
      v.push(Math.sin(ax)*rx*cosY, y, -Math.cos(ax)*rx*cosY, tx, ty, 0.90 + 0.10 * Math.cos(ax));
    }
  }
  const st = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i0 = r * st + c, i1 = i0 + 1, i2 = (r + 1) * st + c, i3 = i2 + 1;
      ind.push(i0, i1, i2, i1, i3, i2);
    }
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

function createPlaneSegmentMesh(y0, y1, v0, v1) {
  const v = new Array(), ind = new Array(), hw = 0.4, h = y1 - y0;
  v.push(-hw,0,0,0,v1,1, hw,0,0,1,v1,1, hw,h,0,1,v0,1, -hw,h,0,0,v0,1);
  ind.push(0,1,2, 0,2,3, 0,2,1, 0,3,2);
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

const planeSeg1 = createPlaneSegmentMesh(0.0,  0.80, 1.0 - 0.80/2.32, 1.0);
const planeSeg2 = createPlaneSegmentMesh(0.80, 1.60, 1.0 - 1.60/2.32, 1.0 - 0.80/2.32);
const planeSeg3 = createPlaneSegmentMesh(1.60, 2.32, 0.0,             1.0 - 1.60/2.32);

function createPlayerPlaneEyesMesh() {
  const v = new Array(), ind = new Array(), ew = 0.34, eh = 0.15, eyeY = 0.40, zOff = -0.025;
  v.push(-ew,eyeY-eh,zOff,0,1,1, ew,eyeY-eh,zOff,1,1,1, ew,eyeY+eh,zOff,1,0,1, -ew,eyeY+eh,zOff,0,0,1);
  ind.push(0,1,2, 0,2,3, 0,2,1, 0,3,2);
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

const playerSphereMesh = createPlayerSphereMesh(1.0, 0.92, 1.0, 18, 18), playerNoseMesh = createPlayerNoseMesh();
const playerPlaneEyesMesh = createPlayerPlaneEyesMesh();
function drawBentPlane(tex, eTex, baseX, baseY, baseZ, yawAng, pitchAng, sx, syScale, vpMatrix) {
  const cy = Math.cos(yawAng), sy = Math.sin(yawAng);
  const bend = Math.max(0, -pitchAng) * 0.85;
  const a1 = bend * 0.12, a2 = bend * 0.50, a3 = bend * 1.00;
  const h1 = 0.80 * syScale, h2 = 0.80 * syScale;

  const drawSeg = (mesh, localY, localZ, tilt, withEyes) => {
    const wx = baseX - sy * localZ;
    const wy = baseY + localY;
    const wz = baseZ - cy * localZ;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const sMat = new Array(sx,0,0,0, 0,syScale,0,0, 0,0,1,0, 0,0,0,1);
    const rxMat = new Array(1,0,0,0, 0,ct,-st,0, 0,st,ct,0, 0,0,0,1);
    const ryMat = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, wx,wy,wz,1);
    const mat = mulMat4(mulMat4(mulMat4(sMat, rxMat), ryMat), vpMatrix);
    drawMesh(mesh, tex, mat);
    if (withEyes) drawMesh(playerPlaneEyesMesh, eTex, mat);
  };

  drawSeg(planeSeg1, 0, 0, a1, false);
  const y2 = h1 * Math.cos(a1), z2 = h1 * Math.sin(a1);
  drawSeg(planeSeg2, y2, z2, a2, false);
  const y3 = y2 + h2 * Math.cos(a2), z3 = z2 + h2 * Math.sin(a2);
  drawSeg(planeSeg3, y3, z3, a3, true);
}

function renderPlayerModel(vpMatrix) {
  if (cameraMode === 1) return;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const m = getPlayerMetrics();
  if (playerSkinModel === 'plane') {
    const px = playerPos.x - lastBuildPos.x, py = (playerPos.y - m.eye) - lastBuildPos.y, pz = playerPos.z - lastBuildPos.z;
    drawBentPlane(playerTex, noseTex, px, py, pz, yaw, pitch, playerSkinScale.at(0), playerSkinScale.at(1), vpMatrix);
  } else {
    const sx = playerSkinScale.at(0), syScale = playerSkinScale.at(1), sz = playerSkinScale.at(2);
    const px = playerPos.x - lastBuildPos.x, py = (playerPos.y - m.eye + 0.46 * syScale) - lastBuildPos.y, pz = playerPos.z - lastBuildPos.z;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const scaleMat = new Array(sx,0,0,0, 0,syScale,0,0, 0,0,sz,0, 0,0,0,1);
    const rotXMat  = new Array(1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1);
    const rotYMat  = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1);
    const modelMat = mulMat4(mulMat4(mulMat4(scaleMat, rotXMat), rotYMat), vpMatrix);
    drawMesh(playerSphereMesh, playerTex, modelMat);
    drawMesh(playerNoseMesh, noseTex, modelMat);
  }
}
const camBtn = document.getElementById('camBtn'), camNum = document.getElementById('camNum');
function toggleCamera() { cameraMode = cameraMode === 1 ? 3 : (cameraMode === 3 ? 2 : 1); camNum.innerText = cameraMode; }
camBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); toggleCamera(); }, { passive: false });
camBtn.addEventListener('mousedown', e => { e.stopPropagation(); toggleCamera(); });

function getCameraEyePos() {
  if (cameraMode === 1) return { x: playerPos.x, y: playerPos.y, z: playerPos.z };
  const dirX = -Math.sin(yaw)*Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw)*Math.cos(pitch);
  const sign = cameraMode === 3 ? 1 : -1;
  let safeDist = 4.0;
  if (typeof getBlock === 'function') {
    for (let d = 0.2; d <= 4.0; d += 0.1) {
      if (getBlock(Math.round(playerPos.x + dirX*d*sign), Math.floor(playerPos.y + dirY*d*sign), Math.round(playerPos.z + dirZ*d*sign)) !== 0) {
        safeDist = Math.max(0.2, d - 0.25); break;
      }
    }
  }
  return { x: playerPos.x + dirX*safeDist*sign, y: playerPos.y + dirY*safeDist*sign, z: playerPos.z + dirZ*safeDist*sign };
}

function getViewProj(aspect, anchorPos) {
  const f = 1.0 / Math.tan(Math.PI / 6), near = 0.1, far = 180.0;
  const proj = new Array(f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,(2*far*near)/(near-far),0);
  const camYaw = cameraMode === 3 ? yaw + Math.PI : yaw, camPitch = cameraMode === 3 ? -pitch : pitch;
  const cy = Math.cos(-camYaw), sy = Math.sin(-camYaw), cp = Math.cos(-camPitch), sp = Math.sin(-camPitch);
  const cam = getCameraEyePos(), rx = cam.x - anchorPos.x, ry = cam.y - anchorPos.y, rz = cam.z - anchorPos.z;
  return mulMat4(mulMat4(mulMat4(new Array(1,0,0,0,0,1,0,0,0,0,1,0,-rx,-ry,-rz,1), new Array(cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1)), new Array(1,0,0,0,0,cp,sp,0,0,-sp,cp,0,0,0,0,1)), proj);
}

function checkPlayerCollision(ex, ey, ez) {
  const m = getPlayerMetrics();
  if (typeof mpConnected !== 'undefined' && mpConnected && typeof remotePlayers !== 'undefined') {
    const myMinY = ey - m.eye, myMaxY = myMinY + m.height;
    for (const rp of remotePlayers.values()) {
      const rx = rp.curX !== undefined ? rp.curX : rp.x;
      const ry = rp.curY !== undefined ? rp.curY : rp.y;
      const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
      const sk = (typeof playerSkinsList !== 'undefined' && playerSkinsList.at(rp.skinIdx)) ? playerSkinsList.at(rp.skinIdx) : null;
      const rSx = sk ? sk.scale.at(0) : 1.0, rSy = sk ? sk.scale.at(1) : 1.0;
      const isPl = sk && sk.model === 'plane';
      const rRad = isPl ? Math.min(0.49, 0.395 * rSx) : Math.max(0.22, 0.3 * rSx);
      const rH = isPl ? (2.32 * rSy) : Math.max(0.7, 0.92 * rSy);
      const rEye = isPl ? (2.0 * rSy) : Math.max(0.62, rH * 0.88);
      const rMinY = ry - rEye, rMaxY = rMinY + rH;
      if (myMaxY > rMinY + 0.05 && myMinY < rMaxY - 0.05 && Math.hypot(ex - rx, ez - rz) < (m.radius + rRad)) return true;
    }
  }
  if (typeof checkHouseCollision === 'function' && checkHouseCollision(ex, ey, ez)) return true;
  if (typeof getBlock !== 'function') return false;
  const minX = ex - m.radius, maxX = ex + m.radius, minY = ey - m.eye, maxY = minY + m.height, minZ = ez - m.radius, maxZ = ez + m.radius;
  for (let y = Math.floor(minY + 0.001); y <= Math.floor(maxY - 0.001); y++) {
    for (let z = Math.round(minZ); z <= Math.round(maxZ); z++) {
      for (let x = Math.round(minX); x <= Math.round(maxX); x++) {
        if (getBlock(x, y, z) !== 0 && maxX > x - 0.5 && minX < x + 0.5 && maxY > y && minY < y + 1 && maxZ > z - 0.5 && minZ < z + 0.5) return true;
      }
    }
  }
  return false;
}
const joyZone = document.getElementById('joyZone'), joyStick = document.getElementById('joyStick');
let joyVec = { x: 0, y: 0 }, joyId = null, mouseJoy = false, lookId = null, mouseLook = false, lx = 0, ly = 0;

function moveJoy(cx, cy) {
  const r = joyZone.getBoundingClientRect(), maxR = r.width / 2;
  let dx = cx - (r.left + maxR), dy = cy - (r.top + maxR), dist = Math.hypot(dx, dy);
  if (dist > maxR) { dx = (dx/dist)*maxR; dy = (dy/dist)*maxR; }
  joyStick.style.transform = `translate(${dx}px, ${dy}px)`; joyVec.x = dx / maxR; joyVec.y = dy / maxR;
}
function resetJoy() { joyId = null; mouseJoy = false; joyStick.style.transform = `translate(0px, 0px)`; joyVec.x = 0; joyVec.y = 0; }

joyZone.addEventListener('touchstart', e => { e.stopPropagation(); const t = e.changedTouches.item(0); joyId = t.identifier; moveJoy(t.clientX, t.clientY); });
joyZone.addEventListener('touchmove', e => { e.stopPropagation(); for (let t of e.changedTouches) if (t.identifier === joyId) moveJoy(t.clientX, t.clientY); });
joyZone.addEventListener('touchend', e => { for (let t of e.changedTouches) if (t.identifier === joyId) resetJoy(); });
joyZone.addEventListener('mousedown', e => { e.stopPropagation(); mouseJoy = true; moveJoy(e.clientX, e.clientY); });

canvas.addEventListener('touchstart', e => { for (let t of e.changedTouches) if (t.identifier !== joyId && lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; break; } });
canvas.addEventListener('touchmove', e => { for (let t of e.changedTouches) if (t.identifier === lookId) { yaw -= (t.clientX - lx)*0.007; pitch = Math.max(-1.4, Math.min(1.4, pitch - (t.clientY - ly)*0.007)); lx = t.clientX; ly = t.clientY; } });
canvas.addEventListener('touchend', e => { for (let t of e.changedTouches) if (t.identifier === lookId) lookId = null; });
canvas.addEventListener('touchcancel', e => { for (let t of e.changedTouches) if (t.identifier === lookId) lookId = null; });
canvas.addEventListener('mousedown', e => { mouseLook = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener('mousemove', e => { if (mouseJoy) moveJoy(e.clientX, e.clientY); if (mouseLook) { yaw -= (e.clientX - lx)*0.005; pitch = Math.max(-1.4, Math.min(1.4, pitch - (e.clientY - ly)*0.005)); lx = e.clientX; ly = e.clientY; } });
window.addEventListener('mouseup', () => { if (mouseJoy) resetJoy(); mouseLook = false; });

function jump() {
  const isStuck = checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z);
  if (isGrounded || isStuck) { velY = 8.2; isGrounded = false; if (isStuck) playerPos.y += 0.25; }
}
const jumpBtn = document.getElementById('jumpBtn');
if (jumpBtn) {
  jumpBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); jump(); }, { passive: false });
  jumpBtn.addEventListener('mousedown', e => { e.stopPropagation(); jump(); });
}

let lastTime = performance.now();
function render(now) {
  if (playerPos.y < -20.0) { playerPos.y = 35.0; velY = 0; }
  const dt = Math.min(0.05, (now - lastTime) / 1000); lastTime = now;
  if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
    canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; gl.viewport(0, 0, canvas.width, canvas.height);
  }
  if (typeof isMenuOpen !== 'undefined' && isMenuOpen) {
    gl.clearColor(0.0, 0.455, 0.804, 1.0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (typeof renderMenuCube === 'function') renderMenuCube(canvas.width / canvas.height, dt);
    requestAnimationFrame(render); return;
  }
  const spd = 4.5 * dt, fwd = -joyVec.y, str = joyVec.x, sinY = Math.sin(yaw), cosY = Math.cos(yaw);
  const dx = (str * cosY - fwd * sinY) * spd, dz = (-str * sinY - fwd * cosY) * spd;
  if (!checkPlayerCollision(playerPos.x + dx, playerPos.y, playerPos.z)) playerPos.x += dx;
  if (!checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z + dz)) playerPos.z += dz;

  velY -= 24.0 * dt; const dy = velY * dt;
  const currentlyStuck = checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z);
  if (!checkPlayerCollision(playerPos.x, playerPos.y + dy, playerPos.z) || (currentlyStuck && velY > 0)) { playerPos.y += dy; isGrounded = false; }
  else { if (velY < 0) isGrounded = true; velY = 0; }
  if (typeof applyHouseStairsPhysics === 'function') applyHouseStairsPhysics();

  gl.clearColor(0.0, 0.455, 0.804, 1.0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (typeof renderWorld === 'function') renderWorld(canvas.width / canvas.height);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);