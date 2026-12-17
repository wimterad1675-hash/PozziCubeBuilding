const TOTAL_BLOCKS = 31;
const blockTypes = [];
for (let i = 1; i <= TOTAL_BLOCKS; i++) {
  blockTypes.push({ id: i, file: `${i}.png`, tex: loadTexture(`${i}.png`), mesh: createMeshBuffer(), preview: '' });
}

const blockSelector = document.getElementById('blockSelector');
const faceTop = document.getElementById('faceTop'), faceLeft = document.getElementById('faceLeft'), faceRight = document.getElementById('faceRight');
const blockIdLabel = document.getElementById('blockIdLabel');
let currentBlockIndex = 0;

function updateSelectorCube(bgUrl, id) {
  faceTop.style.backgroundImage = bgUrl;
  faceLeft.style.backgroundImage = bgUrl;
  faceRight.style.backgroundImage = bgUrl;
  blockIdLabel.innerText = id;
}

for (let i = 0; i < blockTypes.length; i++) {
  const item = blockTypes[i], img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    c.getContext('2d').drawImage(img, 0, 0, 64, 64);
    item.preview = `url('${c.toDataURL()}')`;
    if (i === currentBlockIndex) updateSelectorCube(item.preview, item.id);
  };
  img.src = item.file;
}

function nextBlock() {
  if (typeof buildModeCategory !== 'undefined') buildModeCategory = 'cubes';
  if (typeof updateWeaponUI === 'function') updateWeaponUI();
  currentBlockIndex = (currentBlockIndex + 1) % blockTypes.length;
  const sel = blockTypes[currentBlockIndex];
  updateSelectorCube(sel.preview || `url('${sel.file}')`, sel.id);
}
blockSelector.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); nextBlock(); }, { passive: false });
blockSelector.addEventListener('mousedown', e => { e.stopPropagation(); nextBlock(); });

const HALF = 128;
const worldEdits = new Map();

function getBlock(x, y, z) {
  if (worldEdits.size > 0) {
    const edited = worldEdits.get(`${x},${y},${z}`);
    if (edited !== undefined) return edited;
  }
  if (x >= -HALF && x < HALF && z >= -HALF && z < HALF) {
    if (y === 5) return 1;
    if (y >= 1 && y <= 4) return 2;
    if (y === 0) return 3;
  }
  return 0;
}

function setBlock(x, y, z, id) {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z)) return;
  worldEdits.set(`${x},${y},${z}`, id);
  needRebuild = true;
}

playerPos.x = 0; playerPos.y = 7.65; playerPos.z = 0; pitch = -0.35;

let needRebuild = true;
let lastBuildPos = { x: Infinity, y: Infinity, z: Infinity };

function addFaceFast(v, ind, x0,y0,z0, x1,y1,z1, x2,y2,z2, x3,y3,z3, shade) {
  const base = v.length / 6;
  v.push(x0,y0,z0,0,1,shade, x1,y1,z1,1,1,shade, x2,y2,z2,1,0,shade, x3,y3,z3,0,0,shade);
  ind.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function rebuildWorldMesh() {
  const r = 48;
  const px = Math.round(playerPos.x), py = Math.floor(playerPos.y), pz = Math.round(playerPos.z);
  lastBuildPos = { x: px, y: py, z: pz };
  needRebuild = false;

  const verts = Array.from({ length: TOTAL_BLOCKS }, () => []);
  const inds = Array.from({ length: TOTAL_BLOCKS }, () => []);
  const minX = px - r, maxX = px + r, minZ = pz - r, maxZ = pz + r;
  const playerAboveGround = playerPos.y > 0;
  const visitedEdits = new Set();

  function emitCube(x, y, z, id) {
    if (id < 1 || id > TOTAL_BLOCKS) return;
    const v = verts[id - 1], ind = inds[id - 1];
    const lx = x - px, ly = y - py, lz = z - pz;
    const x0 = lx - 0.5, x1 = lx + 0.5, y0 = ly, y1 = ly + 1, z0 = lz - 0.5, z1 = lz + 0.5;

    if (getBlock(x, y + 1, z) === 0) addFaceFast(v, ind, x0,y1,z1, x1,y1,z1, x1,y1,z0, x0,y1,z0, 1.00);
    if (getBlock(x, y - 1, z) === 0 && !(y === 0 && playerAboveGround && x >= -HALF && x < HALF && z >= -HALF && z < HALF)) {
      addFaceFast(v, ind, x0,y0,z0, x1,y0,z0, x1,y0,z1, x0,y0,z1, 0.50);
    }
    if (getBlock(x, y, z + 1) === 0) addFaceFast(v, ind, x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y1,z1, 0.85);
    if (getBlock(x, y, z - 1) === 0) addFaceFast(v, ind, x1,y0,z0, x0,y0,z0, x0,y1,z0, x1,y1,z0, 0.85);
    if (getBlock(x + 1, y, z) === 0) addFaceFast(v, ind, x1,y0,z1, x1,y0,z0, x1,y1,z0, x1,y1,z1, 0.70);
    if (getBlock(x - 1, y, z) === 0) addFaceFast(v, ind, x0,y0,z0, x0,y0,z1, x0,y1,z1, x0,y1,z0, 0.70);
  }

  const startZ = Math.max(-HALF, minZ), endZ = Math.min(HALF - 1, maxZ);
  const startX = Math.max(-HALF, minX), endX = Math.min(HALF - 1, maxX);

  for (let y = 0; y <= 5; y++) {
    for (let z = startZ; z <= endZ; z++) {
      for (let x = startX; x <= endX; x++) {
        const id = getBlock(x, y, z);
        if (id !== 0) emitCube(x, y, z, id);
      }
    }
  }

  for (const [key, id] of worldEdits) {
    if (id === 0 || visitedEdits.has(key)) continue;
    visitedEdits.add(key);
    const parts = key.split(',');
    const bx = Number(parts[0]), by = Number(parts[1]), bz = Number(parts[2]);
    if (by >= 0 && by <= 5 && bx >= -HALF && bx < HALF && bz >= -HALF && bz < HALF) continue;
    if (Math.abs(bx - px) <= r && Math.abs(by - py) <= r && Math.abs(bz - pz) <= r) emitCube(bx, by, bz, id);
  }

  for (let i = 0; i < TOTAL_BLOCKS; i++) updateMeshBuffer(blockTypes[i].mesh, verts[i], inds[i]);
}

function raycast() {
  const dir = { x: -Math.sin(yaw)*Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw)*Math.cos(pitch) };
  let prevX = Math.round(playerPos.x), prevY = Math.floor(playerPos.y), prevZ = Math.round(playerPos.z);
  for (let d = 0.2; d <= 6.0; d += 0.08) {
    const bx = Math.round(playerPos.x + dir.x * d), by = Math.floor(playerPos.y + dir.y * d), bz = Math.round(playerPos.z + dir.z * d);
    if (getBlock(bx, by, bz) !== 0) return { hit: true, bx: bx, by: by, bz: bz, px: prevX, py: prevY, pz: prevZ };
    prevX = bx; prevY = by; prevZ = bz;
  }
  return { hit: false };
}

function buildBlock() {
  const res = raycast();
  if (res.hit && getBlock(res.px, res.py, res.pz) === 0) {
    setBlock(res.px, res.py, res.pz, blockTypes[currentBlockIndex].id);
    if (checkPlayerCollision(playerPos.x, playerPos.y, playerPos.z)) setBlock(res.px, res.py, res.pz, 0);
  }
}
function breakBlock() { const res = raycast(); if (res.hit) setBlock(res.bx, res.by, res.bz, 0); }

const buildBtn = document.getElementById('buildBtn');
buildBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); buildBlock(); }, { passive: false });
buildBtn.addEventListener('mousedown', e => { e.stopPropagation(); buildBlock(); });

const breakBtn = document.getElementById('breakBtn');
breakBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); breakBlock(); }, { passive: false });
breakBtn.addEventListener('mousedown', e => { e.stopPropagation(); breakBlock(); });

function renderWorld(aspect) {
  const distMoved = Math.hypot(playerPos.x - lastBuildPos.x, playerPos.y - lastBuildPos.y, playerPos.z - lastBuildPos.z);
  if (needRebuild || distMoved > 16) rebuildWorldMesh();

  const vpMatrix = getViewProj(aspect, lastBuildPos);
  for (let i = 0; i < TOTAL_BLOCKS; i++) {
    const b = blockTypes[i];
    drawMesh(b.mesh, b.tex, vpMatrix);
  }

  if (typeof renderHouses === 'function') renderHouses(vpMatrix);
  if (typeof renderPlayerModel === 'function') renderPlayerModel(vpMatrix);
  if (typeof updateAndRenderEntities === 'function') updateAndRenderEntities(vpMatrix);
  if (typeof updateAndRenderWeapons === 'function') updateAndRenderWeapons(vpMatrix);
}

