var ak47Tex = loadTexture('ak47.png'), bulletTex = loadTexture('ak47bullet.png');
var aks74uTex = loadTexture('aks74u.png'), awpTex = loadTexture('awp.png'), rpg7Tex = loadTexture('rpg7.png');
var muhaArtelTex = loadTexture('muhoartel.png'), muhaPatronTex = loadTexture('muhapatron.png');

var muhaWhiteTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, muhaWhiteTex);
var whitePix = new Uint8Array(4);
whitePix.fill(255);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, whitePix);

var bullets = new Array();
window.activeToolMode = 'ak47';
var akAmmo = 30, akMaxAmmo = 30, akReloadTimer = 0, akFireCooldown = 0, akRecoil = 0, isFiring = false;
var aksAmmo = 30, aksMaxAmmo = 30, aksReloadTimer = 0;
var awpAmmo = 5, awpMaxAmmo = 5, awpReloadTimer = 0;
var rpgAmmo = 1, rpgMaxAmmo = 1, rpgReloadTimer = 0;
var muhaAmmo = 35, muhaMaxAmmo = 35, muhaReloadTimer = 0;
var lastWepTime = performance.now();

function createAk47Mesh() {
  const v = new Array(), ind = new Array(), s = 1.5 / 24.0, z0 = -14.0*s, z1 = 10.0*s, y0 = -3.0*s, y1 = 3.5*s;
  const layers = new Array(-0.24, -0.12, 0.01, 0.12);
  for (let l = 0; l < layers.length; l++) {
    const x = layers.at(l) * s, b = v.length / 6;
    v.push(x,y0,z1,1,1,1, x,y0,z0,0,1,1, x,y1,z0,0,0,1, x,y1,z1,1,0,1);
    ind.push(b, b+1, b+2, b, b+2, b+3, b, b+2, b+1, b, b+3, b+2);
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

function createAks74uMesh() {
  const v = new Array(), ind = new Array(), s = 1.5 / 24.0, z0 = -7.0*s, z1 = 6.0*s, y0 = -3.0*s, y1 = 3.5*s;
  const layers = new Array(-0.24, -0.12, 0.01, 0.12);
  for (let l = 0; l < layers.length; l++) {
    const x = layers.at(l) * s, b = v.length / 6;
    v.push(x,y0,z1,1,1,1, x,y0,z0,0,1,1, x,y1,z0,0,0,1, x,y1,z1,1,0,1);
    ind.push(b, b+1, b+2, b, b+2, b+3, b, b+2, b+1, b, b+3, b+2);
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

function createAwpMesh() {
  const v = new Array(), ind = new Array(), s = 1.5 / 24.0, z0 = -1.05, z1 = 0.70, y0 = -0.175, y1 = 0.175;
  const layers = new Array(-0.24, -0.12, 0.01, 0.12);
  for (let l = 0; l < layers.length; l++) {
    const x = layers.at(l) * s, b = v.length / 6;
    v.push(x,y0,z1,1,1,1, x,y0,z0,0,1,1, x,y1,z0,0,0,1, x,y1,z1,1,0,1);
    ind.push(b, b+1, b+2, b, b+2, b+3, b, b+2, b+1, b, b+3, b+2);
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}
function createRpg7Mesh() {
  const v = new Array(), ind = new Array(), sc = 1.75 / 4.45;
  const minZ = -2.20, maxZ = 2.25, minY = -0.52, maxY = 0.43;
  const mapU = z => Math.max(0, Math.min(1, (z - minZ) / (maxZ - minZ)));
  const mapV = y => Math.max(0, Math.min(1, (maxY - y) / (maxY - minY)));

  function addVert(x, y, z, sh) {
    v.push(x * sc, y * sc, z * sc, mapU(z), mapV(y), sh);
    return (v.length / 6) - 1;
  }

  function q(p0, p1, p2, p3, sh0, sh1, sh2, sh3) {
    const i0 = addVert(p0.x, p0.y, p0.z, sh0);
    const i1 = addVert(p1.x, p1.y, p1.z, sh1 !== undefined ? sh1 : sh0);
    const i2 = addVert(p2.x, p2.y, p2.z, sh2 !== undefined ? sh2 : sh0);
    const i3 = addVert(p3.x, p3.y, p3.z, sh3 !== undefined ? sh3 : sh0);
    ind.push(i0, i1, i2, i0, i2, i3);
  }

  function addTubeZ(zFront, zBack, rFront, rBack, segs, cx, cy, capFront, capBack) {
    const shadeAt = a => 0.80 + 0.20 * Math.sin(a);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const s0 = shadeAt(a0), s1 = shadeAt(a1);
      const p0 = { x: cx + Math.cos(a0)*rFront, y: cy + Math.sin(a0)*rFront, z: zFront };
      const p1 = { x: cx + Math.cos(a1)*rFront, y: cy + Math.sin(a1)*rFront, z: zFront };
      const p2 = { x: cx + Math.cos(a1)*rBack,  y: cy + Math.sin(a1)*rBack,  z: zBack };
      const p3 = { x: cx + Math.cos(a0)*rBack,  y: cy + Math.sin(a0)*rBack,  z: zBack };
      q(p0, p1, p2, p3, s0, s1, s1, s0);
    }
    if (capFront) {
      const cIdx = addVert(cx, cy, zFront, 0.72);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const i0 = addVert(cx + Math.cos(a0)*rFront, cy + Math.sin(a0)*rFront, zFront, 0.72);
        const i1 = addVert(cx + Math.cos(a1)*rFront, cy + Math.sin(a1)*rFront, zFront, 0.72);
        ind.push(cIdx, i1, i0);
      }
    }
    if (capBack) {
      const cIdx = addVert(cx, cy, zBack, 0.72);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const i0 = addVert(cx + Math.cos(a0)*rBack, cy + Math.sin(a0)*rBack, zBack, 0.72);
        const i1 = addVert(cx + Math.cos(a1)*rBack, cy + Math.sin(a1)*rBack, zBack, 0.72);
        ind.push(cIdx, i0, i1);
      }
    }
  }

  function addBox(x0, y0, z0, x1, y1, z1, tiltX) {
    const ct = Math.cos(tiltX || 0), st = Math.sin(tiltX || 0), my = (y0 + y1) * 0.5, mz = (z0 + z1) * 0.5;
    const pt = (x, y, z) => { const dy = y - my, dz = z - mz; return { x: x, y: my + dy*ct - dz*st, z: mz + dy*st + dz*ct }; };
    q(pt(x0,y1,z1), pt(x1,y1,z1), pt(x1,y1,z0), pt(x0,y1,z0), 1.0);
    q(pt(x0,y0,z0), pt(x1,y0,z0), pt(x1,y0,z1), pt(x0,y0,z1), 0.65);
    q(pt(x1,y0,z1), pt(x1,y0,z0), pt(x1,y1,z0), pt(x1,y1,z1), 0.92);
    q(pt(x0,y0,z0), pt(x0,y0,z1), pt(x0,y1,z1), pt(x0,y1,z0), 0.92);
    q(pt(x0,y0,z1), pt(x1,y0,z1), pt(x1,y1,z1), pt(x0,y1,z1), 0.82);
    q(pt(x1,y0,z0), pt(x0,y0,z0), pt(x0,y1,z0), pt(x1,y1,z0), 0.82);
  }

  addTubeZ(-2.20, 1.85, 0.145, 0.145, 28, 0, 0, true, false);
  addTubeZ(1.85, 2.25, 0.145, 0.255, 28, 0, 0, false, true);
  addTubeZ(-0.40, 1.45, 0.185, 0.185, 28, 0, 0, true, true);
  addBox(-0.06, -0.52, -1.35, 0.06, -0.10, -1.12, -0.25);
  addBox(-0.06, -0.52, -0.68, 0.06, -0.10, -0.45, 0.0);
  addBox(-0.22, 0.02, -0.82, -0.08, 0.28, -0.55, 0.0);
  addTubeZ(-1.05, -0.35, 0.11, 0.11, 24, -0.16, 0.32, true, true);

  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}
function createMuhaArtelMeshes() {
  const hw = 0.165, hh = 0.165, z0 = -1.0, z1 = 0.5;
  const vb = new Array(), ib = new Array(), vs = new Array(), is = new Array();
  function q(v, ind, p0, p1, p2, p3, sh) {
    const b = v.length / 6;
    v.push(p0.x,p0.y,p0.z,0,1,sh, p1.x,p1.y,p1.z,1,1,sh, p2.x,p2.y,p2.z,1,0,sh, p3.x,p3.y,p3.z,0,0,sh);
    ind.push(b, b+1, b+2, b, b+2, b+3);
  }
  q(vb, ib, {x:-hw,y:hh,z:z1},{x:hw,y:hh,z:z1},{x:hw,y:hh,z:z0},{x:-hw,y:hh,z:z0}, 1.0);
  q(vb, ib, {x:-hw,y:-hh,z:z0},{x:hw,y:-hh,z:z0},{x:hw,y:-hh,z:z1},{x:-hw,y:-hh,z:z1}, 0.65);
  q(vb, ib, {x:hw,y:-hh,z:z1},{x:hw,y:-hh,z:z0},{x:hw,y:hh,z:z0},{x:hw,y:hh,z:z1}, 0.92);
  q(vb, ib, {x:-hw,y:-hh,z:z0},{x:-hw,y:-hh,z:z1},{x:-hw,y:hh,z:z1},{x:-hw,y:hh,z:z0}, 0.92);
  q(vs, is, {x:-hw,y:-hh,z:z1},{x:hw,y:-hh,z:z1},{x:hw,y:hh,z:z1},{x:-hw,y:hh,z:z1}, 1.0);
  q(vs, is, {x:hw,y:-hh,z:z0},{x:-hw,y:-hh,z:z0},{x:-hw,y:hh,z:z0},{x:hw,y:hh,z:z0}, 1.0);
  const bBuf = createMeshBuffer(), sBuf = createMeshBuffer();
  updateMeshBuffer(bBuf, vb, ib); updateMeshBuffer(sBuf, vs, is);
  return { body: bBuf, sides: sBuf };
}

function createBulletMesh() {
  const v = new Array(), ind = new Array(), r = 0.06, len = 0.22;
  function quad(p0, p1, p2, p3) {
    const b = v.length / 6;
    v.push(p0.x,p0.y,p0.z,0,1,1, p1.x,p1.y,p1.z,1,1,1, p2.x,p2.y,p2.z,1,0,1, p3.x,p3.y,p3.z,0,0,1);
    ind.push(b, b+1, b+2, b, b+2, b+3);
  }
  quad({x:-r,y:-r,z:len},{x:r,y:-r,z:len},{x:r,y:r,z:len},{x:-r,y:r,z:len});
  quad({x:r,y:-r,z:-len},{x:-r,y:-r,z:-len},{x:-r,y:r,z:-len},{x:r,y:r,z:-len});
  quad({x:-r,y:r,z:len},{x:r,y:r,z:len},{x:r,y:r,z:-len},{x:-r,y:r,z:-len});
  quad({x:-r,y:-r,z:-len},{x:r,y:-r,z:-len},{x:r,y:-r,z:len},{x:-r,y:-r,z:len});
  quad({x:r,y:-r,z:len},{x:r,y:-r,z:-len},{x:r,y:r,z:-len},{x:r,y:r,z:len});
  quad({x:-r,y:-r,z:-len},{x:-r,y:-r,z:len},{x:-r,y:r,z:len},{x:-r,y:r,z:-len});
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

var ak47Mesh = createAk47Mesh(), aks74uMesh = createAks74uMesh(), awpMesh = createAwpMesh(), rpg7Mesh = createRpg7Mesh(), bulletMesh = createBulletMesh();
var muhaArtelMeshes = createMuhaArtelMeshes();
var muhaFlyMesh = createMeshBuffer();
updateMeshBuffer(muhaFlyMesh, new Array(-0.075,-0.075,0,0,1,1, 0.075,-0.075,0,1,1,1, 0.075,0.075,0,1,0,1, -0.075,0.075,0,0,0,1), new Array(0,1,2, 0,2,3, 0,2,1, 0,3,2));

var ammoHud = document.getElementById('ammoHud'), fireBtn = document.getElementById('fireBtn'), dropBtn = document.getElementById('dropBtn');

function updateWeaponUI() {
  const isWep = (buildModeCategory === 'weapons');
  if (fireBtn) fireBtn.style.display = isWep ? 'flex' : 'none';
  if (buildBtn) buildBtn.style.display = isWep ? 'none' : 'flex';
  if (dropBtn) dropBtn.style.display = isWep ? 'flex' : 'none';
  if (typeof joyZone !== 'undefined' && joyZone) joyZone.style.left = isWep ? '11vmin' : '2%';
  if (ammoHud) {
    ammoHud.style.display = isWep ? 'block' : 'none';
    if (window.activeToolMode === 'muha') ammoHud.innerText = muhaReloadTimer > 0 ? 'перезарядка' : ('Муховая арт.: ' + muhaAmmo + ' / ' + muhaMaxAmmo);
    else if (window.activeToolMode === 'aks74u') ammoHud.innerText = aksReloadTimer > 0 ? 'перезарядка' : ('АКС-74У: ' + aksAmmo + ' / ' + aksMaxAmmo);
    else if (window.activeToolMode === 'awp') ammoHud.innerText = awpReloadTimer > 0 ? 'перезарядка' : ('АВП: ' + awpAmmo + ' / ' + awpMaxAmmo);
    else if (window.activeToolMode === 'rpg7') ammoHud.innerText = rpgReloadTimer > 0 ? 'перезарядка' : ('РПГ-7: ' + rpgAmmo + ' / ' + rpgMaxAmmo);
    else ammoHud.innerText = akReloadTimer > 0 ? 'перезарядка' : ('АК-47: ' + akAmmo + ' / ' + akMaxAmmo);
  }
}

function fireAk47Bullet() {
  if (akFireCooldown > 0) return;
  const dirX = -Math.sin(yaw)*Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw)*Math.cos(pitch);
  if (window.activeToolMode === 'muha') {
    if (muhaReloadTimer > 0) return;
    if (muhaAmmo <= 0) { muhaReloadTimer = 1.6; updateWeaponUI(); return; }
    muhaAmmo--; akFireCooldown = 0.15; akRecoil = 0.16;
    if (muhaAmmo === 0) muhaReloadTimer = 1.6;
    updateWeaponUI();
    const dx = dirX + (Math.random() - 0.5) * 0.018, dy = dirY + (Math.random() - 0.5) * 0.018, dz = dirZ + (Math.random() - 0.5) * 0.018;
    const chaseSpd = 4.5 * (0.8 + Math.random() * 0.4);
    bullets.push({ isFly: true, x: playerPos.x + dirX * 0.9, y: playerPos.y + dirY * 0.9, z: playerPos.z + dirZ * 0.9, vx: dx * 150.0, vy: dy * 150.0, vz: dz * 150.0, chaseSpeed: chaseSpd, chasing: false, life: 12.0 });
    return;
  }
  if (window.activeToolMode === 'aks74u') {
    if (aksReloadTimer > 0) return;
    if (aksAmmo <= 0) { aksReloadTimer = 1.35; updateWeaponUI(); return; }
    aksAmmo--; akFireCooldown = 0.135; akRecoil = 0.12;
    if (aksAmmo === 0) aksReloadTimer = 1.35;
    updateWeaponUI();
    const dx = dirX + (Math.random() - 0.5) * 0.015, dy = dirY + (Math.random() - 0.5) * 0.015, dz = dirZ + (Math.random() - 0.5) * 0.015;
    bullets.push({ isFly: false, dmg: 5, x: playerPos.x + dirX*0.7, y: playerPos.y + dirY*0.7, z: playerPos.z + dirZ*0.7, vx: dx*165.0, vy: dy*165.0, vz: dz*165.0, life: 2.6 });
    return;
  }
  if (window.activeToolMode === 'awp') {
    if (awpReloadTimer > 0) return;
    if (awpAmmo <= 0) { awpReloadTimer = 2.2; updateWeaponUI(); return; }
    awpAmmo--; akFireCooldown = 1.1; akRecoil = 0.35;
    if (awpAmmo === 0) awpReloadTimer = 2.2;
    updateWeaponUI();
    bullets.push({ isFly: false, dmg: 20, x: playerPos.x + dirX*1.0, y: playerPos.y + dirY*1.0, z: playerPos.z + dirZ*1.0, vx: dirX*280.0, vy: dirY*280.0, vz: dirZ*280.0, life: 5.0 });
    return;
  }
  if (window.activeToolMode === 'rpg7') {
    if (rpgReloadTimer > 0) return;
    if (rpgAmmo <= 0) { rpgReloadTimer = 2.4; updateWeaponUI(); return; }
    rpgAmmo--; akFireCooldown = 1.2; akRecoil = 0.45;
    if (rpgAmmo === 0) rpgReloadTimer = 2.4;
    updateWeaponUI();
    bullets.push({ isRpg: true, isFly: false, x: playerPos.x + dirX*1.1, y: playerPos.y + dirY*1.1, z: playerPos.z + dirZ*1.1, vx: dirX*100.0, vy: dirY*100.0, vz: dirZ*100.0, life: 6.0 });
    return;
  }
  if (akReloadTimer > 0) return;
  if (akAmmo <= 0) { akReloadTimer = 1.4; updateWeaponUI(); return; }
  akAmmo--; akFireCooldown = 0.11; akRecoil = 0.14;
  if (akAmmo === 0) akReloadTimer = 1.4;
  updateWeaponUI();
  bullets.push({ isFly: false, dmg: 7, x: playerPos.x + dirX*0.8, y: playerPos.y + dirY*0.8, z: playerPos.z + dirZ*0.8, vx: dirX*200.0, vy: dirY*200.0, vz: dirZ*200.0, life: 4.0 });
}

var fireTouchId = null, fireLastX = 0, fireLastY = 0;
if (fireBtn) {
  fireBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const t = e.changedTouches.item(0); fireTouchId = t.identifier; fireLastX = t.clientX; fireLastY = t.clientY; isFiring = true; fireAk47Bullet(); }, { passive: false });
  fireBtn.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); for (let t of e.changedTouches) if (t.identifier === fireTouchId) { yaw -= (t.clientX - fireLastX)*0.007; pitch = Math.max(-1.4, Math.min(1.4, pitch - (t.clientY - fireLastY)*0.007)); fireLastX = t.clientX; fireLastY = t.clientY; } }, { passive: false });
  fireBtn.addEventListener('touchend', e => { e.stopPropagation(); for (let t of e.changedTouches) if (t.identifier === fireTouchId) { fireTouchId = null; isFiring = false; } });
  fireBtn.addEventListener('mousedown', e => { e.stopPropagation(); isFiring = true; fireAk47Bullet(); });
  window.addEventListener('mouseup', () => { isFiring = false; });
}
function explodeRpgAt(ex, ey, ez) {
  if (typeof vehicles !== 'undefined') {
    for (let v = vehicles.length - 1; v >= 0; v--) {
      const car = vehicles.at(v);
      if (Math.hypot(car.x - ex, car.y - ey, car.z - ez) <= 5.0) {
        if (typeof seatedVehicle !== 'undefined' && seatedVehicle === car) seatedVehicle = null;
        vehicles.splice(v, 1);
      }
    }
  }
  if (typeof entities !== 'undefined') {
    for (let j = entities.length - 1; j >= 0; j--) {
      const e = entities.at(j);
      if (Math.hypot(e.x - ex, (e.y + 0.8) - ey, e.z - ez) <= 5.0) {
        e.hp = (e.hp !== undefined ? e.hp : 10) - 19;
        e.velY = 7.5;
        if (e.hp <= 0) entities.splice(j, 1);
      }
    }
  }
  if (typeof applyLocalPlayerDamage === 'function') {
    if (Math.hypot(playerPos.x - ex, playerPos.y - ey, playerPos.z - ez) <= 5.0) applyLocalPlayerDamage(19);
  }
}

function updateAndRenderWeapons(vpMatrix) {
  if (!Array.isArray(bullets)) bullets = new Array();
  if (typeof ak47Mesh === 'undefined' || !ak47Mesh) ak47Mesh = createAk47Mesh();
  if (typeof aks74uMesh === 'undefined' || !aks74uMesh) aks74uMesh = createAks74uMesh();
  if (typeof awpMesh === 'undefined' || !awpMesh) awpMesh = createAwpMesh();
  if (typeof rpg7Mesh === 'undefined' || !rpg7Mesh) rpg7Mesh = createRpg7Mesh();
  if (typeof muhaArtelMeshes === 'undefined' || !muhaArtelMeshes) muhaArtelMeshes = createMuhaArtelMeshes();

  const now = performance.now(), dt = Math.min(0.05, (now - lastWepTime) / 1000); lastWepTime = now;
  if (akFireCooldown > 0) akFireCooldown -= dt;
  if (akRecoil > 0) akRecoil = Math.max(0, akRecoil - dt * 1.1);
  if (akReloadTimer > 0) { akReloadTimer -= dt; if (akReloadTimer <= 0) { akAmmo = akMaxAmmo; updateWeaponUI(); } }
  if (aksReloadTimer > 0) { aksReloadTimer -= dt; if (aksReloadTimer <= 0) { aksAmmo = aksMaxAmmo; updateWeaponUI(); } }
  if (awpReloadTimer > 0) { awpReloadTimer -= dt; if (awpReloadTimer <= 0) { awpAmmo = awpMaxAmmo; updateWeaponUI(); } }
  if (rpgReloadTimer > 0) { rpgReloadTimer -= dt; if (rpgReloadTimer <= 0) { rpgAmmo = rpgMaxAmmo; updateWeaponUI(); } }
  if (muhaReloadTimer > 0) { muhaReloadTimer -= dt; if (muhaReloadTimer <= 0) { muhaAmmo = muhaMaxAmmo; updateWeaponUI(); } }
  if (isFiring && buildModeCategory === 'weapons') fireAk47Bullet();

  if (typeof updateAndRenderItems === 'function') updateAndRenderItems(vpMatrix, dt);

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets.at(i); b.life -= dt;
    if (b.life <= 0) { if (b.isRpg) explodeRpgAt(b.x, b.y, b.z); bullets.splice(i, 1); continue; }

    if (b.isFly && typeof remotePlayers !== 'undefined') {
      let bestD = 5.0, tgt = null;
      for (const rp of remotePlayers.values()) {
        const rx = rp.curX !== undefined ? rp.curX : rp.x, ry = (rp.curY !== undefined ? rp.curY : rp.y) - 0.5, rz = rp.curZ !== undefined ? rp.curZ : rp.z;
        const d = Math.hypot(rx - b.x, ry - b.y, rz - b.z);
        if (d <= bestD) { bestD = d; tgt = { x: rx, y: ry, z: rz }; }
      }
      if (tgt) {
        b.chasing = true;
        const dist = Math.max(0.01, bestD);
        b.vx = ((tgt.x - b.x) / dist) * b.chaseSpeed; b.vy = ((tgt.y - b.y) / dist) * b.chaseSpeed; b.vz = ((tgt.z - b.z) / dist) * b.chaseSpeed;
        if (dist < 0.65) { bullets.splice(i, 1); continue; }
      }
    }

    const subSteps = b.chasing ? 2 : 10, stepDt = dt / subSteps; let destroyed = false;
    for (let s = 0; s < subSteps; s++) {
      b.x += b.vx * stepDt; b.y += b.vy * stepDt; b.z += b.vz * stepDt;
      if (!b.isFly && !b.isRpg) {
        for (let f = bullets.length - 1; f >= 0; f--) {
          const fly = bullets.at(f);
          if (fly && fly.isFly && Math.hypot(b.x - fly.x, b.y - fly.y, b.z - fly.z) < 0.35) { bullets.splice(f, 1); if (f < i) i--; destroyed = true; break; }
        }
        if (destroyed) break;
      }
      if (getBlock(Math.round(b.x), Math.floor(b.y), Math.round(b.z)) !== 0 || (typeof checkBoxHouseCollision === 'function' && checkBoxHouseCollision(b.x-0.05, b.x+0.05, b.y-0.05, b.y+0.05, b.z-0.05, b.z+0.05))) {
        if (b.isRpg) explodeRpgAt(b.x, b.y, b.z); destroyed = true; break;
      }
      if (typeof vehicles !== 'undefined' && b.isRpg) {
        for (let v = 0; v < vehicles.length; v++) {
          const car = vehicles.at(v);
          if (Math.hypot(b.x - car.x, b.y - (car.y + 1.0), b.z - car.z) < 2.2) { explodeRpgAt(b.x, b.y, b.z); destroyed = true; break; }
        }
        if (destroyed) break;
      }
      if (typeof remotePlayers !== 'undefined' && b.isRpg) {
        for (const rp of remotePlayers.values()) {
          const rx = rp.curX !== undefined ? rp.curX : rp.x, ry = rp.curY !== undefined ? rp.curY : rp.y, rz = rp.curZ !== undefined ? rp.curZ : rp.z;
          if (Math.hypot(b.x - rx, b.y - (ry - 0.6), b.z - rz) < 0.9) { explodeRpgAt(b.x, b.y, b.z); destroyed = true; break; }
        }
        if (destroyed) break;
      }
      if (typeof entities !== 'undefined') {
        for (let j = entities.length - 1; j >= 0; j--) {
          const e = entities.at(j);
          if (Math.abs(b.x - e.x) < 0.48 && b.y >= e.y && b.y <= e.y + 1.8 && Math.abs(b.z - e.z) < 0.48) {
            if (b.isRpg) explodeRpgAt(b.x, b.y, b.z);
            else { e.hp = (e.hp !== undefined ? e.hp : 10) - (b.isFly ? 5 : (b.dmg || 7)); e.velY = 5.0; e.x += (b.vx / 200.0) * 0.45; e.z += (b.vz / 200.0) * 0.45; if (e.hp <= 0) entities.splice(j, 1); }
            destroyed = true; break;
          }
        }
      }
      if (destroyed) break;
    }
    if (destroyed) { bullets.splice(i, 1); continue; }

    if (b.isRpg) continue;
    if (b.isFly) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      drawMesh(muhaFlyMesh, muhaPatronTex, mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, b.x-lastBuildPos.x, b.y-lastBuildPos.y, b.z-lastBuildPos.z, 1), vpMatrix));
    } else {
      drawMesh(bulletMesh, bulletTex, mulMat4(new Array(1,0,0,0, 0,1,0,0, 0,0,1,0, b.x-lastBuildPos.x, b.y-lastBuildPos.y, b.z-lastBuildPos.z, 1), vpMatrix));
    }
  }

  if (buildModeCategory !== 'weapons') return;
  if (cameraMode === 1) {
    const aspect = canvas.width / canvas.height, f = 1.0 / Math.tan(Math.PI / 6), near = 0.05, far = 20.0;
    const proj = new Array(f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,(2*far*near)/(near-far),0);
    const pk = akRecoil * 0.6, cp = Math.cos(pk), sp = Math.sin(pk);
    const m = mulMat4(new Array(1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0.38, -0.26 + akRecoil*0.1, -0.75 + akRecoil*0.4, 1), proj);
    if (window.activeToolMode === 'muha') { drawMesh(muhaArtelMeshes.body, muhaArtelTex, m); drawMesh(muhaArtelMeshes.sides, muhaWhiteTex, m); }
    else if (window.activeToolMode === 'aks74u') drawMesh(aks74uMesh, aks74uTex, m);
    else if (window.activeToolMode === 'awp') drawMesh(awpMesh, awpTex, m);
    else if (window.activeToolMode === 'rpg7') drawMesh(rpg7Mesh, rpg7Tex, m);
    else drawMesh(ak47Mesh, ak47Tex, m);
  } else {
    const px = playerPos.x - lastBuildPos.x, py = (playerPos.y - EYE_HEIGHT + 0.46) - lastBuildPos.y, pz = playerPos.z - lastBuildPos.z;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const m = mulMat4(mulMat4(mulMat4(new Array(1,0,0,0, 0,1,0,0, 0,0,1,0, 0.56, 0.0, -0.25 + akRecoil*0.3, 1), new Array(1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1)), new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1)), vpMatrix);
    if (window.activeToolMode === 'muha') { drawMesh(muhaArtelMeshes.body, muhaArtelTex, m); drawMesh(muhaArtelMeshes.sides, muhaWhiteTex, m); }
    else if (window.activeToolMode === 'aks74u') drawMesh(aks74uMesh, aks74uTex, m);
    else if (window.activeToolMode === 'awp') drawMesh(awpMesh, awpTex, m);
    else if (window.activeToolMode === 'rpg7') drawMesh(rpg7Mesh, rpg7Tex, m);
    else drawMesh(ak47Mesh, ak47Tex, m);
  }
}
