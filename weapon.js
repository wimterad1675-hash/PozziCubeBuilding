const ak47Tex = loadTexture('ak47.png'), bulletTex = loadTexture('ak47bullet.png');

function createAk47Mesh() {
  const v = [], ind = [], s = 1.5 / 24.0, z0 = -14.0*s, z1 = 10.0*s, y0 = -3.0*s, y1 = 3.5*s;
  const layers = [-0.24, -0.12, 0.01, 0.12];
  for (let l = 0; l < layers.length; l++) {
    const x = layers[l] * s, b = v.length / 6;
    v.push(x,y0,z1,1,1,1, x,y0,z0,0,1,1, x,y1,z0,0,0,1, x,y1,z1,1,0,1);
    ind.push(b, b+1, b+2, b, b+2, b+3, b, b+2, b+1, b, b+3, b+2);
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

function createBulletMesh() {
  const v = [], ind = [], r = 0.06, len = 0.22;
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

const ak47Mesh = createAk47Mesh(), bulletMesh = createBulletMesh(), bullets = [];
let akAmmo = 30, akMaxAmmo = 30, akReloadTimer = 0, akFireCooldown = 0, akRecoil = 0, isFiring = false;
const ammoHud = document.getElementById('ammoHud'), fireBtn = document.getElementById('fireBtn'), dropBtn = document.getElementById('dropBtn');

function updateWeaponUI() {
  const isAk = (buildModeCategory === 'weapons');
  if (fireBtn) fireBtn.style.display = isAk ? 'flex' : 'none';
  if (buildBtn) buildBtn.style.display = isAk ? 'none' : 'flex';
  if (dropBtn) dropBtn.style.display = isAk ? 'flex' : 'none';
  if (typeof joyZone !== 'undefined' && joyZone) joyZone.style.left = isAk ? '11vmin' : '2%';
  if (ammoHud) {
    ammoHud.style.display = isAk ? 'block' : 'none';
    ammoHud.innerText = akReloadTimer > 0 ? 'перезарядка' : `АК-47: ${akAmmo} / ${akMaxAmmo}`;
  }
}

function fireAk47Bullet() {
  if (akReloadTimer > 0 || akFireCooldown > 0) return;
  if (akAmmo <= 0) { akReloadTimer = 1.4; updateWeaponUI(); return; }
  akAmmo--; akFireCooldown = 0.11; akRecoil = 0.14;
  if (akAmmo === 0) akReloadTimer = 1.4;
  updateWeaponUI();
  const dirX = -Math.sin(yaw)*Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw)*Math.cos(pitch);
  bullets.push({ x: playerPos.x + dirX*0.8, y: playerPos.y + dirY*0.8, z: playerPos.z + dirZ*0.8, vx: dirX*200.0, vy: dirY*200.0, vz: dirZ*200.0, life: 4.0 });
}

let fireTouchId = null, fireLastX = 0, fireLastY = 0;
if (fireBtn) {
  fireBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const t = e.changedTouches[0]; fireTouchId = t.identifier; fireLastX = t.clientX; fireLastY = t.clientY; isFiring = true; fireAk47Bullet(); }, { passive: false });
  fireBtn.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); for (let t of e.changedTouches) if (t.identifier === fireTouchId) { yaw -= (t.clientX - fireLastX)*0.007; pitch = Math.max(-1.4, Math.min(1.4, pitch - (t.clientY - fireLastY)*0.007)); fireLastX = t.clientX; fireLastY = t.clientY; } }, { passive: false });
  fireBtn.addEventListener('touchend', e => { e.stopPropagation(); for (let t of e.changedTouches) if (t.identifier === fireTouchId) { fireTouchId = null; isFiring = false; } });
  fireBtn.addEventListener('mousedown', e => { e.stopPropagation(); isFiring = true; fireAk47Bullet(); });
  window.addEventListener('mouseup', () => { isFiring = false; });
}

const tabWeapons = document.getElementById('tabWeapons'), invWeaponsGrid = document.getElementById('invWeaponsGrid');
if (tabCubes && tabHouses && tabWeapons) {
  tabCubes.onclick = () => { tabCubes.classList.add('active'); tabHouses.classList.remove('active'); tabWeapons.classList.remove('active'); invCubesGrid.style.display = 'grid'; invHousesGrid.style.display = 'none'; invWeaponsGrid.style.display = 'none'; };
  tabHouses.onclick = () => { tabHouses.classList.add('active'); tabCubes.classList.remove('active'); tabWeapons.classList.remove('active'); invHousesGrid.style.display = 'grid'; invCubesGrid.style.display = 'none'; invWeaponsGrid.style.display = 'none'; };
  tabWeapons.onclick = () => {
    tabWeapons.classList.add('active'); tabCubes.classList.remove('active'); tabHouses.classList.remove('active');
    invWeaponsGrid.style.display = 'grid'; invCubesGrid.style.display = 'none'; invHousesGrid.style.display = 'none'; invWeaponsGrid.innerHTML = '';
    const wSlot = document.createElement('div');
    wSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' ? ' selected' : '');
    wSlot.style.backgroundImage = `url('ak47.png')`; wSlot.style.backgroundSize = 'contain'; wSlot.style.backgroundRepeat = 'no-repeat'; wSlot.style.backgroundPosition = 'center'; wSlot.innerText = 'АК-47';
    wSlot.onclick = () => { buildModeCategory = 'weapons'; updateSelectorCube(`url('ak47.png')`, 'АК-47'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
    invWeaponsGrid.appendChild(wSlot);
  };
}

let lastWepTime = performance.now();
function updateAndRenderWeapons(vpMatrix) {
  const now = performance.now(), dt = Math.min(0.05, (now - lastWepTime) / 1000); lastWepTime = now;
  if (akFireCooldown > 0) akFireCooldown -= dt;
  if (akRecoil > 0) akRecoil = Math.max(0, akRecoil - dt * 1.1);
  if (akReloadTimer > 0) { akReloadTimer -= dt; if (akReloadTimer <= 0) { akAmmo = akMaxAmmo; updateWeaponUI(); } }
  if (isFiring && buildModeCategory === 'weapons') fireAk47Bullet();

  if (typeof updateAndRenderItems === 'function') updateAndRenderItems(vpMatrix, dt);

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; b.life -= dt;
    if (b.life <= 0) { bullets.splice(i, 1); continue; }
    const subSteps = 10, stepDt = dt / subSteps; let destroyed = false;
    for (let s = 0; s < subSteps; s++) {
      b.x += b.vx * stepDt; b.y += b.vy * stepDt; b.z += b.vz * stepDt;
      if (getBlock(Math.round(b.x), Math.floor(b.y), Math.round(b.z)) !== 0 || (typeof checkBoxHouseCollision === 'function' && checkBoxHouseCollision(b.x-0.05, b.x+0.05, b.y-0.05, b.y+0.05, b.z-0.05, b.z+0.05))) { destroyed = true; break; }
      if (typeof entities !== 'undefined') {
        for (let j = entities.length - 1; j >= 0; j--) {
          const e = entities[j];
          if (Math.abs(b.x - e.x) < 0.48 && b.y >= e.y && b.y <= e.y + 1.8 && Math.abs(b.z - e.z) < 0.48) {
            e.hp = (e.hp !== undefined ? e.hp : 10) - (8 + Math.floor(Math.random() * 5));
            e.velY = 5.0; e.x += (b.vx / 200.0) * 0.45; e.z += (b.vz / 200.0) * 0.45;
            if (e.hp <= 0) entities.splice(j, 1);
            destroyed = true; break;
          }
        }
      }
      if (destroyed) break;
    }
    if (destroyed) { bullets.splice(i, 1); continue; }
    drawMesh(bulletMesh, bulletTex, mulMat4([1,0,0,0, 0,1,0,0, 0,0,1,0, b.x-lastBuildPos.x, b.y-lastBuildPos.y, b.z-lastBuildPos.z, 1], vpMatrix));
  }

  if (buildModeCategory !== 'weapons') return;
  if (cameraMode === 1) {
    const aspect = canvas.width / canvas.height, f = 1.0 / Math.tan(Math.PI / 6), near = 0.05, far = 20.0;
    const proj = [f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,(2*far*near)/(near-far),0];
    const pk = akRecoil * 0.6, cp = Math.cos(pk), sp = Math.sin(pk);
    drawMesh(ak47Mesh, ak47Tex, mulMat4([1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0.38, -0.26 + akRecoil*0.1, -0.75 + akRecoil*0.4, 1], proj));
  } else {
    const px = playerPos.x - lastBuildPos.x, py = (playerPos.y - EYE_HEIGHT + 0.46) - lastBuildPos.y, pz = playerPos.z - lastBuildPos.z;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const fullMat = mulMat4(mulMat4(mulMat4([1,0,0,0, 0,1,0,0, 0,0,1,0, 0.56, 0.0, -0.25 + akRecoil*0.3, 1], [1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1]), [cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1]), vpMatrix);
    drawMesh(ak47Mesh, ak47Tex, fullMat);
  }
}

