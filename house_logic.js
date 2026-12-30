let buildModeCategory = 'cubes';
let placedHouses = [];

function spawnHouseAt(x, y, z) {
  placedHouses.push({ x: x, y: y, z: z, rotY: 0, partsAlive: [true, true, true, true, true, true, true, true] });
}

function toLocalHouse(px, pz, house) {
  const dx = px - house.x, dz = pz - house.z;
  const r = house.rotY || 0;
  if (r === 0) return { x: dx, z: dz };
  const c = Math.cos(r), s = Math.sin(r);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}

function checkBoxHouseCollision(minX, maxX, minY, maxY, minZ, maxZ) {
  const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
  const hw = (maxX - minX) * 0.5, hd = (maxZ - minZ) * 0.5;
  for (let h = 0; h < placedHouses.length; h++) {
    const house = placedHouses[h];
    if (Math.abs(cx - house.x) > 16 || Math.abs(cz - house.z) > 16) continue;
    const loc = toLocalHouse(cx, cz, house);
    for (let p = 0; p < 8; p++) {
      if (!house.partsAlive[p]) continue;
      const cols = housePartDefs[p].colliders;
      for (let c = 0; c < cols.length; c++) {
        const b = cols[c];
        if (loc.x + hw > b.x0 && loc.x - hw < b.x1 && maxY > house.y + b.y0 && minY < house.y + b.y1 && loc.z + hd > b.z0 && loc.z - hd < b.z1) return true;
      }
    }
  }
  return false;
}

function checkHouseCollision(eyeX, eyeY, eyeZ) {
  const minY = eyeY - EYE_HEIGHT;
  return checkBoxHouseCollision(eyeX - PLAYER_RADIUS, eyeX + PLAYER_RADIUS, minY, minY + PLAYER_HEIGHT, eyeZ - PLAYER_RADIUS, eyeZ + PLAYER_RADIUS);
}

function checkEntityHouseCollision(x, y, z, w, h) {
  const r = w / 2;
  return checkBoxHouseCollision(x - r, x + r, y, y + h, z - r, z + r);
}

function applyHouseStairsPhysics() {
  const footY = playerPos.y - EYE_HEIGHT;
  for (let h = 0; h < placedHouses.length; h++) {
    const house = placedHouses[h];
    if (!house.partsAlive[7]) continue;
    const loc = toLocalHouse(playerPos.x, playerPos.z, house);
    if (loc.x >= 8.2 && loc.x <= 12.0 && loc.z >= -3.8 && loc.z <= 3.8) {
      const t = Math.max(0, Math.min(1, (3.6 - loc.z) / 7.2));
      const stairSurfaceY = house.y + t * 3.62;
      if (footY >= stairSurfaceY - 0.65 && footY <= stairSurfaceY + 0.45 && velY <= 0.5) {
        playerPos.y = stairSurfaceY + EYE_HEIGHT; velY = 0; isGrounded = true;
      }
    }
  }
}

function applyEntityHouseStairsPhysics(ent) {
  for (let h = 0; h < placedHouses.length; h++) {
    const house = placedHouses[h];
    if (!house.partsAlive[7]) continue;
    const loc = toLocalHouse(ent.x, ent.z, house);
    if (loc.x >= 8.2 && loc.x <= 12.0 && loc.z >= -3.8 && loc.z <= 3.8) {
      const t = Math.max(0, Math.min(1, (3.6 - loc.z) / 7.2));
      const stairSurfaceY = house.y + t * 3.62;
      if (ent.y >= stairSurfaceY - 0.65 && ent.y <= stairSurfaceY + 0.45 && ent.velY <= 0.5) {
        ent.y = stairSurfaceY; ent.velY = 0; ent.grounded = true;
      }
    }
  }
}

function raycastHouseSurface() {
  const dir = { x: -Math.sin(yaw)*Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw)*Math.cos(pitch) };
  let prevX = Math.round(playerPos.x), prevY = Math.floor(playerPos.y), prevZ = Math.round(playerPos.z);
  for (let d = 0.25; d <= 6.0; d += 0.08) {
    const rx = playerPos.x + dir.x * d, ry = playerPos.y + dir.y * d, rz = playerPos.z + dir.z * d;
    for (let h = 0; h < placedHouses.length; h++) {
      const house = placedHouses[h], loc = toLocalHouse(rx, rz, house);
      for (let p = 0; p < 8; p++) {
        if (!house.partsAlive[p]) continue;
        const cols = housePartDefs[p].colliders;
        for (let c = 0; c < cols.length; c++) {
          const b = cols[c];
          if (loc.x >= b.x0 && loc.x <= b.x1 && ry >= house.y + b.y0 && ry <= house.y + b.y1 && loc.z >= b.z0 && loc.z <= b.z1) {
            return { hit: true, dist: d, px: prevX, py: prevY, pz: prevZ };
          }
        }
      }
    }
    prevX = Math.round(rx); prevY = Math.floor(ry); prevZ = Math.round(rz);
  }
  return { hit: false, dist: 999 };
}

function tryBreakHousePart() {
  const dir = { x: -Math.sin(yaw)*Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw)*Math.cos(pitch) };
  let blockDist = 999;
  for (let d = 0.2; d <= 6.0; d += 0.08) {
    if (getBlock(Math.round(playerPos.x + dir.x * d), Math.floor(playerPos.y + dir.y * d), Math.round(playerPos.z + dir.z * d)) !== 0) {
      blockDist = d; break;
    }
  }
  for (let d = 0.3; d <= 6.0; d += 0.1) {
    if (d >= blockDist) return false;
    const rx = playerPos.x + dir.x * d, ry = playerPos.y + dir.y * d, rz = playerPos.z + dir.z * d;
    for (let h = 0; h < placedHouses.length; h++) {
      const house = placedHouses[h], loc = toLocalHouse(rx, rz, house);
      for (let p = 0; p < 8; p++) {
        if (!house.partsAlive[p]) continue;
        const b = housePartDefs[p].rayBox;
        if (loc.x >= b.x0 && loc.x <= b.x1 && ry >= house.y + b.y0 && ry <= house.y + b.y1 && loc.z >= b.z0 && loc.z <= b.z1) {
          house.partsAlive[p] = false;
          return true;
        }
      }
    }
  }
  return false;
}

function renderHouses(vpMatrix) {
  for (let h = 0; h < placedHouses.length; h++) {
    const house = placedHouses[h], ryAngle = house.rotY || 0;
    const cy = Math.cos(ryAngle), sy = Math.sin(ryAngle);
    const rx = house.x - lastBuildPos.x, ry = house.y - lastBuildPos.y, rz = house.z - lastBuildPos.z;
    const modelMat = mulMat4([cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1], vpMatrix);
    for (let p = 0; p < 8; p++) {
      if (house.partsAlive[p]) {
        const part = housePartDefs[p];
        drawMesh(part.mesh, part.tex, modelMat);
      }
    }
  }
}

const invBtn = document.getElementById('invBtn'), quickInvModal = document.getElementById('quickInvModal');
const tabCubes = document.getElementById('tabCubes'), tabHouses = document.getElementById('tabHouses');
const invCubesGrid = document.getElementById('invCubesGrid'), invHousesGrid = document.getElementById('invHousesGrid');

function populateQuickInventory() {
  if (invCubesGrid) {
    invCubesGrid.innerHTML = '';
    for (let i = 0; i < blockTypes.length; i++) {
      const bt = blockTypes[i], slot = document.createElement('div');
      slot.className = 'inv-slot' + (buildModeCategory === 'cubes' && currentBlockIndex === i ? ' selected' : '');
      slot.style.backgroundImage = `url('${bt.file}')`;
      slot.innerText = bt.id;
      slot.onclick = () => {
        buildModeCategory = 'cubes'; currentBlockIndex = i;
        updateSelectorCube(bt.preview || `url('${bt.file}')`, bt.id);
        if (typeof updateWeaponUI === 'function') updateWeaponUI();
        quickInvModal.style.display = 'none';
      };
      invCubesGrid.appendChild(slot);
    }
  }
  if (invHousesGrid) {
    invHousesGrid.innerHTML = '';
    const hSlot = document.createElement('div');
    hSlot.className = 'inv-slot' + (buildModeCategory === 'houses' ? ' selected' : '');
    hSlot.style.backgroundImage = `url('текстураДома1.png')`;
    hSlot.innerText = 'Дом';
    hSlot.onclick = () => {
      buildModeCategory = 'houses';
      updateSelectorCube(`url('текстураДома1.png')`, 'Дом');
      if (typeof updateWeaponUI === 'function') updateWeaponUI();
      quickInvModal.style.display = 'none';
    };
    invHousesGrid.appendChild(hSlot);
  }
}

if (invBtn) {
  invBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const open = quickInvModal.style.display === 'block'; if (!open) populateQuickInventory(); quickInvModal.style.display = open ? 'none' : 'block'; }, { passive: false });
  invBtn.addEventListener('mousedown', e => { e.stopPropagation(); const open = quickInvModal.style.display === 'block'; if (!open) populateQuickInventory(); quickInvModal.style.display = open ? 'none' : 'block'; });
}

if (tabCubes) tabCubes.onclick = () => { tabCubes.classList.add('active'); if (tabHouses) tabHouses.classList.remove('active'); if (invCubesGrid) invCubesGrid.style.display = 'grid'; if (invHousesGrid) invHousesGrid.style.display = 'none'; };
if (tabHouses) tabHouses.onclick = () => { if (tabHouses) tabHouses.classList.add('active'); if (tabCubes) tabCubes.classList.remove('active'); if (invHousesGrid) invHousesGrid.style.display = 'grid'; if (invCubesGrid) invCubesGrid.style.display = 'none'; };

function handleBuildAction() {
  if (buildModeCategory === 'houses') {
    const res = raycast();
    const baseX = res.hit ? res.px : Math.round(playerPos.x - Math.sin(yaw) * 4);
    const baseY = res.hit ? (res.by + 1) : Math.floor(playerPos.y - EYE_HEIGHT);
    const baseZ = res.hit ? res.pz : Math.round(playerPos.z - Math.cos(yaw) * 4);
    const sx = Math.round(baseX - Math.sin(yaw) * 5), sz = Math.round(baseZ - Math.cos(yaw) * 5);
    spawnHouseAt(sx, baseY, sz);
  } else {
    const hRes = raycastHouseSurface();
    if (hRes.hit && getBlock(hRes.px, hRes.py, hRes.pz) === 0) {
      setBlock(hRes.px, hRes.py, hRes.pz, blockTypes[currentBlockIndex].id);
      if (checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z)) setBlock(hRes.px, hRes.py, hRes.pz, 0);
    } else {
      buildBlock();
    }
  }
}

const bBtn = document.getElementById('buildBtn');
if (bBtn) {
  bBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopImmediatePropagation(); handleBuildAction(); }, { capture: true, passive: false });
  bBtn.addEventListener('mousedown', e => { e.stopImmediatePropagation(); handleBuildAction(); }, { capture: true });
}

const brkBtn = document.getElementById('breakBtn');
if (brkBtn) {
  brkBtn.addEventListener('touchstart', e => { if (tryBreakHousePart()) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  brkBtn.addEventListener('mousedown', e => { if (tryBreakHousePart()) { e.stopImmediatePropagation(); } }, { capture: true });
}

