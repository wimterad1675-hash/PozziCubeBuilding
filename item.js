const droppedItems = new Array();
const takeItemBtn = document.getElementById('takeItemBtn');
const rotateItemBtn = document.getElementById('rotateItemBtn');
let targetedPlacedItem = null;

function isItemWallOrFloor(x, y, z) {
  if (getBlock(Math.round(x), Math.floor(y), Math.round(z)) !== 0) return true;
  if (typeof checkBoxHouseCollision === 'function' && checkBoxHouseCollision(x-0.12, x+0.12, y-0.05, y+0.25, z-0.12, z+0.12)) return true;
  if (typeof checkRotatedBlocksCollision === 'function' && checkRotatedBlocksCollision(x, y, z, 0.12, 0.25)) return true;
  return false;
}

function dropCurrentItem() {
  if (typeof buildModeCategory === 'undefined' || buildModeCategory !== 'weapons') return;
  const mode = typeof window.activeToolMode !== 'undefined' ? window.activeToolMode : 'ak47';
  const itemType = mode === 'muha' ? 'custom:muha' : (mode === 'aks74u' ? 'custom:aks74u' : (mode === 'awp' ? 'custom:awp' : (mode === 'rpg7' ? 'custom:rpg7' : 'custom:ak47')));
  const itemAmmo = mode === 'muha' ? (typeof muhaAmmo !== 'undefined' ? muhaAmmo : 35) : (mode === 'aks74u' ? (typeof aksAmmo !== 'undefined' ? aksAmmo : 30) : (mode === 'awp' ? (typeof awpAmmo !== 'undefined' ? awpAmmo : 5) : (mode === 'rpg7' ? (typeof rpgAmmo !== 'undefined' ? rpgAmmo : 1) : (typeof akAmmo !== 'undefined' ? akAmmo : 30))));

  const dirX = -Math.sin(yaw) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw) * Math.cos(pitch);
  let surfaceHit = null;
  for (let d = 0.3; d <= 4.5; d += 0.1) {
    const rx = playerPos.x + dirX * d, ry = playerPos.y + dirY * d, rz = playerPos.z + dirZ * d;
    if (isItemWallOrFloor(rx, ry, rz)) {
      surfaceHit = { x: playerPos.x + dirX * (d - 0.12), y: playerPos.y + dirY * (d - 0.12), z: playerPos.z + dirZ * (d - 0.12), supX: rx, supY: ry, supZ: rz };
      break;
    }
  }
  if (surfaceHit) {
    droppedItems.push({ type: itemType, placedOnBlock: true, x: surfaceHit.x, y: surfaceHit.y, z: surfaceHit.z, supX: surfaceHit.supX, supY: surfaceHit.supY, supZ: surfaceHit.supZ, vx: 0, vy: 0, vz: 0, rotY: yaw, rotX: 0, ammo: itemAmmo, pickupDelay: 0.5, bobPhase: 0 });
  } else {
    droppedItems.push({ type: itemType, placedOnBlock: false, x: playerPos.x + dirX * 0.7, y: playerPos.y - 0.2, z: playerPos.z + dirZ * 0.7, vx: dirX * 6.0, vy: 3.0 + dirY * 3.0, vz: dirZ * 6.0, rotY: yaw, rotX: 0, ammo: itemAmmo, pickupDelay: 1.2, bobPhase: 0 });
  }
  isFiring = false;
  buildModeCategory = 'cubes';
  const sel = blockTypes.at(currentBlockIndex);
  if (typeof updateSelectorCube === 'function' && sel) updateSelectorCube(sel.preview || `url('${sel.file}')`, sel.name || sel.id);
  if (typeof updateWeaponUI === 'function') updateWeaponUI();
}

function equipItemFromWorld(it) {
  const idx = droppedItems.indexOf(it);
  if (idx === -1) return;
  if (it.type === 'custom:muha') {
    window.activeToolMode = 'muha';
    if (typeof muhaAmmo !== 'undefined') muhaAmmo = it.ammo;
    if (typeof updateSelectorCube === 'function') updateSelectorCube("url('muhoartel.png')", 'Муховая арт.');
  } else if (it.type === 'custom:aks74u') {
    window.activeToolMode = 'aks74u';
    if (typeof aksAmmo !== 'undefined') aksAmmo = it.ammo;
    if (typeof updateSelectorCube === 'function') updateSelectorCube("url('aks74u.png')", 'АКС-74У');
  } else if (it.type === 'custom:awp') {
    window.activeToolMode = 'awp';
    if (typeof awpAmmo !== 'undefined') awpAmmo = it.ammo;
    if (typeof updateSelectorCube === 'function') updateSelectorCube("url('awp.png')", 'АВП');
  } else if (it.type === 'custom:rpg7') {
    window.activeToolMode = 'rpg7';
    if (typeof rpgAmmo !== 'undefined') rpgAmmo = it.ammo;
    if (typeof updateSelectorCube === 'function') updateSelectorCube("url('rpg7.png')", 'РПГ-7');
  } else {
    window.activeToolMode = 'ak47';
    if (typeof akAmmo !== 'undefined') akAmmo = it.ammo;
    if (typeof updateSelectorCube === 'function') updateSelectorCube("url('ak47.png')", 'АК-47');
  }
  buildModeCategory = 'weapons';
  if (typeof updateWeaponUI === 'function') updateWeaponUI();
  droppedItems.splice(idx, 1);
  targetedPlacedItem = null;
  if (takeItemBtn) takeItemBtn.style.display = 'none';
  if (rotateItemBtn) rotateItemBtn.style.display = 'none';
}
if (takeItemBtn) {
  takeItemBtn.ontouchstart = e => { e.preventDefault(); e.stopPropagation(); if (targetedPlacedItem) equipItemFromWorld(targetedPlacedItem); };
  takeItemBtn.onmousedown = e => { e.stopPropagation(); if (targetedPlacedItem) equipItemFromWorld(targetedPlacedItem); };
}
if (rotateItemBtn) {
  const doRotate = () => {
    if (!targetedPlacedItem) return;
    targetedPlacedItem.rotY += Math.PI / 4;
    if (targetedPlacedItem.rotY >= Math.PI * 2) {
      targetedPlacedItem.rotY -= Math.PI * 2;
      targetedPlacedItem.rotX = targetedPlacedItem.rotX === 0 ? 1.2 : (targetedPlacedItem.rotX > 0 ? -1.2 : 0);
    }
  };
  rotateItemBtn.ontouchstart = e => { e.preventDefault(); e.stopPropagation(); doRotate(); };
  rotateItemBtn.onmousedown = e => { e.stopPropagation(); doRotate(); };
}

function updateAndRenderItems(vpMatrix, dt) {
  let dBtn = document.getElementById('dropBtn');
  if (!dBtn) {
    dBtn = document.createElement('button');
    dBtn.id = 'dropBtn';
    dBtn.innerText = 'выбросить';
    dBtn.style.cssText = 'position:fixed;left:50%;bottom:2%;transform:translateX(-50%);width:10vmin;height:10vmin;background:rgba(0,0,0,0.65);border:2px solid rgba(255,255,255,0.45);border-radius:6px;color:white;font-size:11px;align-items:center;justify-content:center;z-index:90;';
    document.body.appendChild(dBtn);
  }
  dBtn.style.zIndex = '90';
  dBtn.ontouchstart = e => { e.preventDefault(); e.stopPropagation(); dropCurrentItem(); };
  dBtn.onmousedown = e => { e.stopPropagation(); dropCurrentItem(); };
  dBtn.style.display = (buildModeCategory === 'weapons') ? 'flex' : 'none';

  const dirX = -Math.sin(yaw)*Math.cos(pitch), dirY = Math.sin(pitch), dirZ = -Math.cos(yaw)*Math.cos(pitch);
  let bestTarget = null, bestDist = 5.0;

  for (let i = droppedItems.length - 1; i >= 0; i--) {
    const it = droppedItems.at(i);
    if (!it.placedOnBlock && it.y < -20.0) { it.y = 35.0; it.vy = 0; }
    if (it.pickupDelay > 0) it.pickupDelay -= dt;
    if (it.placedOnBlock) {
      if (!isItemWallOrFloor(it.supX, it.supY, it.supZ)) { it.placedOnBlock = false; it.rotX = 0; it.vy = 0.5; }
      else {
        const toX = it.x - playerPos.x, toY = it.y - playerPos.y, toZ = it.z - playerPos.z, dist = Math.hypot(toX, toY, toZ);
        if (dist < bestDist && dist > 0.1 && (toX*dirX + toY*dirY + toZ*dirZ) / dist > 0.94) { bestTarget = it; bestDist = dist; }
      }
    } else {
      it.vy -= 22.0 * dt;
      const nx = it.x + it.vx * dt, nz = it.z + it.vz * dt;
      if (!isItemWallOrFloor(nx, it.y + 0.15, it.z)) it.x = nx; else it.vx = 0;
      if (!isItemWallOrFloor(it.x, it.y + 0.15, nz)) it.z = nz; else it.vz = 0;
      const ny = it.y + it.vy * dt;
      if (!isItemWallOrFloor(it.x, ny, it.z)) it.y = ny;
      else if (it.vy < 0) { it.vy = 0; it.vx *= 0.7; it.vz *= 0.7; }
      it.rotY += 1.4 * dt; it.bobPhase += 3.0 * dt;
      const feetY = playerPos.y - EYE_HEIGHT;
      const inBodyY = (it.y >= feetY - 0.5 && it.y <= playerPos.y + 0.4);
      if (it.pickupDelay <= 0 && inBodyY && Math.hypot(it.x - playerPos.x, it.z - playerPos.z) < 1.35) {
        equipItemFromWorld(it);
        continue;
      }
    }
    const hoverY = it.placedOnBlock ? 0.12 : (0.24 + Math.sin(it.bobPhase) * 0.06);
    const rx = it.x - lastBuildPos.x, ry = (it.y + hoverY) - lastBuildPos.y, rz = it.z - lastBuildPos.z;
    const cy = Math.cos(it.rotY), sy = Math.sin(it.rotY), cx = Math.cos(it.rotX), sx = Math.sin(it.rotX);
    const mX = new Array(1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,0,1);
    const mY = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1);
    const mat = mulMat4(mulMat4(mX, mY), vpMatrix);

    if (it.type === 'custom:muha' && typeof muhaArtelMeshes !== 'undefined') {
      drawMesh(muhaArtelMeshes.body, muhaArtelTex, mat);
      drawMesh(muhaArtelMeshes.sides, muhaWhiteTex, mat);
    } else if (it.type === 'custom:aks74u' && typeof aks74uMesh !== 'undefined') {
      drawMesh(aks74uMesh, aks74uTex, mat);
    } else if (it.type === 'custom:awp' && typeof awpMesh !== 'undefined') {
      drawMesh(awpMesh, awpTex, mat);
    } else if (it.type === 'custom:rpg7' && typeof rpg7Mesh !== 'undefined') {
      drawMesh(rpg7Mesh, rpg7Tex, mat);
    } else {
      drawMesh(ak47Mesh, ak47Tex, mat);
    }
  }
  targetedPlacedItem = bestTarget;
  if (takeItemBtn) takeItemBtn.style.display = bestTarget ? 'flex' : 'none';
  if (rotateItemBtn) rotateItemBtn.style.display = bestTarget ? 'flex' : 'none';
}