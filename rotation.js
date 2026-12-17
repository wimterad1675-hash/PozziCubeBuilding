let buildRotDeg = 0;
const rotatedBlocks = new Array();
let rotMeshDirty = true;
let lastRotBuildPos = { x: Infinity, y: Infinity, z: Infinity };
const rotBlockMeshes = Array.from({ length: TOTAL_BLOCKS }, () => createMeshBuffer());

const rotBuildBtn = document.getElementById('rotBuildBtn');
if (rotBuildBtn) {
  const cycleRot = () => {
    buildRotDeg = (buildRotDeg + 5) % 360;
    rotBuildBtn.innerText = `↻ ${buildRotDeg}°`;
  };
  rotBuildBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); cycleRot(); }, { passive: false });
  rotBuildBtn.addEventListener('mousedown', e => { e.stopPropagation(); cycleRot(); });
}

function findRotatedBlockNear(px, py, pz, radius) {
  let best = null, bestD = radius;
  for (let i = 0; i < rotatedBlocks.length; i++) {
    const b = rotatedBlocks.at(i);
    if (Math.abs(py - (b.y + 0.5)) > 0.55) continue;
    const d = Math.hypot(px - b.x, pz - b.z);
    if (d < bestD) { best = b; bestD = d; }
  }
  return best;
}

function computeSnappedRotatedPos(hitPoint, fallbackPos, rad) {
  const neighbor = findRotatedBlockNear(hitPoint.x, hitPoint.y, hitPoint.z, 0.95);
  if (!neighbor) return { x: fallbackPos.x, y: fallbackPos.y, z: fallbackPos.z };

  const dx = hitPoint.x - neighbor.x, dz = hitPoint.z - neighbor.z;
  const c = Math.cos(neighbor.rotY), s = Math.sin(neighbor.rotY);
  const locX = dx * c - dz * s, locZ = dx * s + dz * c;

  const step = 1.001;
  let offX = 0, offY = 0, offZ = 0;
  const dy = hitPoint.y - (neighbor.y + 0.5);

  if (Math.abs(dy) > Math.abs(locX) && Math.abs(dy) > Math.abs(locZ) && Math.abs(dy) > 0.35) {
    offY = dy > 0 ? 1 : -1;
  } else if (Math.abs(locX) >= Math.abs(locZ)) {
    offX = locX >= 0 ? step : -step;
  } else {
    offZ = locZ >= 0 ? step : -step;
  }

  const snapAngle = offY !== 0 ? rad : neighbor.rotY;
  const wc = Math.cos(-snapAngle), ws = Math.sin(-snapAngle);
  const wx = neighbor.x + (offX * wc - offZ * ws);
  const wz = neighbor.z + (offX * ws + offZ * wc);

  const angleDiff = rad - neighbor.rotY;
  const arcShiftX = offY === 0 ? (-Math.sin(rad) * Math.sin(angleDiff) * 0.45) : 0;
  const arcShiftZ = offY === 0 ? (Math.cos(rad) * Math.sin(angleDiff) * 0.45) : 0;

  return { x: wx + arcShiftX, y: neighbor.y + offY, z: wz + arcShiftZ };
}

function rebuildRotatedBlocksMesh() {
  rotMeshDirty = false;
  lastRotBuildPos = { x: lastBuildPos.x, y: lastBuildPos.y, z: lastBuildPos.z };
  const verts = Array.from({ length: TOTAL_BLOCKS }, () => new Array());
  const inds = Array.from({ length: TOTAL_BLOCKS }, () => new Array());
  const px = lastBuildPos.x, py = lastBuildPos.y, pz = lastBuildPos.z;

  for (let i = 0; i < rotatedBlocks.length; i++) {
    const b = rotatedBlocks.at(i);
    if (b.id < 1 || b.id > TOTAL_BLOCKS) continue;
    if (Math.abs(b.x - px) > 64 || Math.abs(b.z - pz) > 64) continue;
    const v = verts.at(b.id - 1), ind = inds.at(b.id - 1);
    const cy = Math.cos(-b.rotY), sy = Math.sin(-b.rotY);
    const cx = b.x - px, cyPos = b.y - py, cz = b.z - pz;
    const h = 0.5;

    function rotPt(lx, ly, lz) {
      return { x: cx + lx * cy - lz * sy, y: cyPos + ly, z: cz + lx * sy + lz * cy };
    }
    function quad(p0, p1, p2, p3, shade) {
      const base = v.length / 6;
      v.push(p0.x,p0.y,p0.z,0,1,shade, p1.x,p1.y,p1.z,1,1,shade, p2.x,p2.y,p2.z,1,0,shade, p3.x,p3.y,p3.z,0,0,shade);
      ind.push(base, base+1, base+2, base, base+2, base+3);
    }

    const p000 = rotPt(-h,0,-h), p100 = rotPt(h,0,-h), p101 = rotPt(h,0,h), p001 = rotPt(-h,0,h);
    const p010 = rotPt(-h,1,-h), p110 = rotPt(h,1,-h), p111 = rotPt(h,1,h), p011 = rotPt(-h,1,h);

    quad(p011, p111, p110, p010, 1.00);
    quad(p000, p100, p101, p001, 0.50);
    quad(p001, p101, p111, p011, 0.85);
    quad(p100, p000, p010, p110, 0.85);
    quad(p101, p100, p110, p111, 0.70);
    quad(p000, p001, p011, p010, 0.70);
  }

  for (let i = 0; i < TOTAL_BLOCKS; i++) updateMeshBuffer(rotBlockMeshes.at(i), verts.at(i), inds.at(i));
}

function raycastRotatedBlocks() {
  const dir = { x: -Math.sin(yaw)*Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw)*Math.cos(pitch) };
  for (let d = 0.25; d <= 6.0; d += 0.06) {
    const rx = playerPos.x + dir.x * d, ry = playerPos.y + dir.y * d, rz = playerPos.z + dir.z * d;
    for (let i = 0; i < rotatedBlocks.length; i++) {
      const b = rotatedBlocks.at(i);
      if (ry < b.y || ry > b.y + 1.0) continue;
      const dx = rx - b.x, dz = rz - b.z;
      const c = Math.cos(b.rotY), s = Math.sin(b.rotY);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= 0.5 && Math.abs(lz) <= 0.5) {
        return { hit: true, dist: d, index: i, block: b, hitPt: { x: rx, y: ry, z: rz } };
      }
    }
  }
  return { hit: false, dist: 999 };
}

function packRotatedZonesForSave() {
  return rotatedBlocks.map(b => ({ p1: new Array(Number(b.x.toFixed(3)), b.y, Number(b.z.toFixed(3))), id: b.id, rotY: Number(b.rotY.toFixed(4)) }));
}

function unpackRotatedZonesFromSave(zones) {
  rotatedBlocks.length = 0;
  if (!Array.isArray(zones)) return;
  for (let i = 0; i < zones.length; i++) {
    const z = zones.at(i);
    if (z.p1) rotatedBlocks.push({ x: z.p1.at(0), y: z.p1.at(1), z: z.p1.at(2), id: z.id, rotY: z.rotY });
  }
  rotMeshDirty = true;
}

const baseHandleBuildAction = handleBuildAction;
handleBuildAction = function() {
  const rad = buildRotDeg * Math.PI / 180;
  if (buildModeCategory === 'houses') {
    const res = raycast();
    const baseX = res.hit ? res.px : Math.round(playerPos.x - Math.sin(yaw) * 4);
    const baseY = res.hit ? (res.by + 1) : Math.floor(playerPos.y - EYE_HEIGHT);
    const baseZ = res.hit ? res.pz : Math.round(playerPos.z - Math.cos(yaw) * 4);
    const sx = Math.round(baseX - Math.sin(yaw) * 5), sz = Math.round(baseZ - Math.cos(yaw) * 5);
    placedHouses.push({ x: sx, y: baseY, z: sz, rotY: rad, partsAlive: new Array(true,true,true,true,true,true,true,true) });
  } else if (buildModeCategory === 'cubes' && buildRotDeg !== 0) {
    const rotHit = raycastRotatedBlocks();
    const worldHit = raycast();
    if (rotHit.hit) {
      const pos = computeSnappedRotatedPos(rotHit.hitPt, { x: rotHit.block.x, y: rotHit.block.y + 1, z: rotHit.block.z }, rad);
      rotatedBlocks.push({ x: pos.x, y: pos.y, z: pos.z, id: blockTypes.at(currentBlockIndex).id, rotY: rad });
      rotMeshDirty = true;
    } else if (worldHit.hit && getBlock(worldHit.px, worldHit.py, worldHit.pz) === 0) {
      rotatedBlocks.push({ x: worldHit.px, y: worldHit.py, z: worldHit.pz, id: blockTypes.at(currentBlockIndex).id, rotY: rad });
      rotMeshDirty = true;
    }
  } else {
    baseHandleBuildAction();
  }
};

function checkRotatedBlocksCollision(x, y, z, radius, height) {
  const minY = y, maxY = y + height;
  for (let i = 0; i < rotatedBlocks.length; i++) {
    const b = rotatedBlocks.at(i);
    if (maxY <= b.y + 0.01 || minY >= b.y + 0.99) continue;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5) continue;
    const c = Math.cos(b.rotY), s = Math.sin(b.rotY);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) < 0.5 + radius && Math.abs(lz) < 0.5 + radius) return true;
  }
  return false;
}

const baseCheckPlayerCol = checkPlayerCollision;
checkPlayerCollision = function(ex, ey, ez) {
  if (baseCheckPlayerCol(ex, ey, ez)) return true;
  return checkRotatedBlocksCollision(ex, ey - EYE_HEIGHT, ez, PLAYER_RADIUS, PLAYER_HEIGHT);
};

const baseBreakBlock = breakBlock;
breakBlock = function() {
  const rotHit = raycastRotatedBlocks();
  if (rotHit.hit) {
    rotatedBlocks.splice(rotHit.index, 1);
    rotMeshDirty = true;
    return;
  }
  baseBreakBlock();
};

renderHouses = function(vpMatrix) {
  const anchorChanged = (lastRotBuildPos.x !== lastBuildPos.x || lastRotBuildPos.y !== lastBuildPos.y || lastRotBuildPos.z !== lastBuildPos.z);
  if (rotMeshDirty || anchorChanged) rebuildRotatedBlocksMesh();
  for (let i = 0; i < TOTAL_BLOCKS; i++) drawMesh(rotBlockMeshes.at(i), blockTypes.at(i).tex, vpMatrix);

  for (let h = 0; h < placedHouses.length; h++) {
    const house = placedHouses.at(h), ryAngle = house.rotY || 0;
    const cy = Math.cos(ryAngle), sy = Math.sin(ryAngle);
    const rx = house.x - lastBuildPos.x, ry = house.y - lastBuildPos.y, rz = house.z - lastBuildPos.z;
    const modelMat = mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1), vpMatrix);
    for (let p = 0; p < 8; p++) {
      if (house.partsAlive.at(p)) {
        const part = housePartDefs.at(p);
        drawMesh(part.mesh, part.tex, modelMat);
      }
    }
  }
};
lastRotBuildPos = { x: Infinity, y: Infinity, z: Infinity };
rotMeshDirty = true;

