const ambatukamTex = loadTexture('ambatukam.png');

function buildBoxMesh(v, ind, orig, size, uv, tw, th) {
  const [ox, oy, oz] = orig, [w, h, d] = size, [u, v0] = uv, s = 1 / 16;
  const x0 = ox*s, x1 = (ox+w)*s, y0 = oy*s, y1 = (oy+h)*s, z0 = oz*s, z1 = (oz+d)*s;
  function quad(p0, p1, p2, p3, u1, v1, u2, v2, shade) {
    const b = v.length / 6;
    v.push(p0.x,p0.y,p0.z,u1/tw,v2/th,shade, p1.x,p1.y,p1.z,u2/tw,v2/th,shade, p2.x,p2.y,p2.z,u2/tw,v1/th,shade, p3.x,p3.y,p3.z,u1/tw,v1/th,shade);
    ind.push(b, b+1, b+2, b, b+2, b+3);
  }
  quad({x:x1,y:y0,z:z0},{x:x0,y:y0,z:z0},{x:x0,y:y1,z:z0},{x:x1,y:y1,z:z0}, u+d,v0+d, u+d+w,v0+d+h, 0.95);
  quad({x:x0,y:y0,z:z1},{x:x1,y:y0,z:z1},{x:x1,y:y1,z:z1},{x:x0,y:y1,z:z1}, u+d+w+d,v0+d, u+d+w+d+w,v0+d+h, 0.85);
  quad({x:x0,y:y1,z:z1},{x:x1,y:y1,z:z1},{x:x1,y:y1,z:z0},{x:x0,y:y1,z:z0}, u+d,v0+d, u+d+w,v0, 1.00);
  quad({x:x0,y:y0,z:z0},{x:x1,y:y0,z:z0},{x:x1,y:y0,z:z1},{x:x0,y:y0,z:z1}, u+d+w,v0+d, u+d+w+w,v0, 0.60);
  quad({x:x1,y:y0,z:z1},{x:x1,y:y0,z:z0},{x:x1,y:y1,z:z0},{x:x1,y:y1,z:z1}, u,v0+d, u+d,v0+d+h, 0.80);
  quad({x:x0,y:y0,z:z0},{x:x0,y:y0,z:z1},{x:x0,y:y1,z:z1},{x:x0,y:y1,z:z0}, u+d+w,v0+d, u+d+w+d,v0+d+h, 0.80);
}

function createPartMesh(orig, size, uv) {
  const v = new Array(), ind = new Array(); buildBoxMesh(v, ind, orig, size, uv, 64, 32);
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

const creeperGeo = {
  body: createPartMesh(new Array(-4, 6, -2), new Array(8, 12, 4), new Array(16, 16)),
  head: createPartMesh(new Array(-4, 0, -4), new Array(8, 8, 8), new Array(0, 0)),
  legBack: createPartMesh(new Array(-2, -6, 0), new Array(4, 6, 4), new Array(0, 16)),
  legFront: createPartMesh(new Array(-2, -6, -4), new Array(4, 6, 4), new Array(0, 16))
};

function drawEntityPart(buf, tex, vpMatrix, worldPos, bodyYaw, pivot, rotX, rotY) {
  const rx = worldPos.x - lastBuildPos.x, ry = worldPos.y - lastBuildPos.y, rz = worldPos.z - lastBuildPos.z;
  const cy = Math.cos(bodyYaw), sy = Math.sin(bodyYaw), hcy = Math.cos(rotY), hsy = Math.sin(rotY), pcx = Math.cos(rotX), psx = Math.sin(rotX);
  const localRot = mulMat4(new Array(1,0,0,0, 0,pcx,psx,0, 0,-psx,pcx,0, 0,0,0,1), new Array(hcy,0,-hsy,0, 0,1,0,0, hsy,0,hcy,0, pivot.x,pivot.y,pivot.z,1));
  drawMesh(buf, tex, mulMat4(mulMat4(localRot, new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1)), vpMatrix));
}

function checkMobCollision(x, y, z, w, h) {
  if (typeof checkEntityHouseCollision === 'function' && checkEntityHouseCollision(x, y, z, w, h)) return true;
  if (typeof checkRotatedBlocksCollision === 'function' && checkRotatedBlocksCollision(x, y, z, w / 2, h)) return true;
  const r = w / 2, minX = x-r, maxX = x+r, minY = y, maxY = y+h, minZ = z-r, maxZ = z+r;
  for (let by = Math.floor(minY + 0.001); by <= Math.floor(maxY - 0.001); by++) {
    for (let bz = Math.round(minZ); bz <= Math.round(maxZ); bz++) {
      for (let bx = Math.round(minX); bx <= Math.round(maxX); bx++) {
        if (getBlock(bx, by, bz) !== 0 && maxX > bx-0.5 && minX < bx+0.5 && maxY > by && minY < by+1 && maxZ > bz-0.5 && minZ < bz+0.5) return true;
      }
    }
  }
  return false;
}

const entities = new Array();
function spawnAmbatukam(x, y, z) {
  entities.push({ type: 'custom:ambatukam', hp: 10, x, y, z, velY: 0, grounded: false, bodyYaw: Math.random()*Math.PI*2, headYaw: 0, headPitch: 0, walkAnim: 0, aiState: 'idle', aiTimer: 1 + Math.random()*2, targetYaw: 0 });
}
spawnAmbatukam(0, 6.0, -4);

const spawnAmbaBtn = document.getElementById('spawnAmbaBtn');
function handleSpawnAmbatukam() {
  const res = typeof raycast === 'function' ? raycast() : { hit: false };
  if (res.hit) spawnAmbatukam(res.px, res.py, res.pz);
  else spawnAmbatukam(playerPos.x - Math.sin(yaw)*3, playerPos.y, playerPos.z - Math.cos(yaw)*3);
}
spawnAmbaBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); handleSpawnAmbatukam(); }, { passive: false });
spawnAmbaBtn.addEventListener('mousedown', e => { e.stopPropagation(); handleSpawnAmbatukam(); });

let lastEntTime = performance.now();
function updateAndRenderEntities(vpMatrix) {
  const now = performance.now(), dt = Math.min(0.05, (now - lastEntTime) / 1000); lastEntTime = now;
  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    if (e.y < -20.0) { e.y = 35.0; e.velY = 0; }

    const distToPlayer = Math.hypot(playerPos.x - e.x, playerPos.z - e.z);
    if (distToPlayer > 80.0) continue;

    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      if (e.aiState === 'idle') { e.aiState = 'walk'; e.aiTimer = 1.5 + Math.random()*2.5; e.targetYaw = Math.random()*Math.PI*2; }
      else { e.aiState = 'idle'; e.aiTimer = 1.5 + Math.random()*3; e.headYaw = (Math.random()-0.5)*1.4; e.headPitch = (Math.random()-0.5)*0.5; }
    }

    if (distToPlayer < 8.0) {
      let diff = Math.atan2(-(playerPos.x - e.x), -(playerPos.z - e.z)) - e.bodyYaw;
      while (diff > Math.PI) diff -= Math.PI*2; while (diff < -Math.PI) diff += Math.PI*2;
      e.headYaw = Math.max(-0.8, Math.min(0.8, diff));
      e.headPitch = Math.atan2(playerPos.y - (e.y + 1.4), distToPlayer) * 0.6;
    } else if (e.aiState === 'walk') { e.headYaw *= 0.9; e.headPitch *= 0.9; }

    const mobStuck = checkMobCollision(e.x, e.y, e.z, 0.6, 1.8);
    if (e.aiState === 'walk' || mobStuck) {
      let yawDiff = e.targetYaw - e.bodyYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI*2; while (yawDiff < -Math.PI) yawDiff += Math.PI*2;
      e.bodyYaw += yawDiff * Math.min(1, dt * 4.0);
      const dx = -Math.sin(e.bodyYaw) * 2.2 * dt, dz = -Math.cos(e.bodyYaw) * 2.2 * dt;
      let blocked = false;
      if (mobStuck || !checkMobCollision(e.x + dx, e.y, e.z, 0.6, 1.8)) e.x += dx; else blocked = true;
      if (mobStuck || !checkMobCollision(e.x, e.y, e.z + dz, 0.6, 1.8)) e.z += dz; else blocked = true;
      if ((blocked && e.grounded) || mobStuck) { e.velY = 8.2; e.grounded = false; }
      e.walkAnim += dt * 10.0;
    } else { e.walkAnim = 0; }

    e.velY -= 24.0 * dt; const dy = e.velY * dt;
    if (mobStuck || !checkMobCollision(e.x, e.y + dy, e.z, 0.6, 1.8)) { e.y += dy; e.grounded = false; }
    else { if (e.velY < 0) e.grounded = true; e.velY = 0; }
    if (typeof applyEntityHouseStairsPhysics === 'function') applyEntityHouseStairsPhysics(e);

    if (distToPlayer <= 70.0) {
      const swing = (e.aiState === 'walk' || mobStuck) ? Math.sin(e.walkAnim) * 0.6 : 0;
      drawEntityPart(creeperGeo.body, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:0, y:0, z:0}, 0, 0);
      drawEntityPart(creeperGeo.head, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:0, y:18/16, z:0}, e.headPitch, e.headYaw);
      drawEntityPart(creeperGeo.legBack, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:-2/16, y:6/16, z:2/16}, swing, 0);
      drawEntityPart(creeperGeo.legBack, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:2/16, y:6/16, z:2/16}, -swing, 0);
      drawEntityPart(creeperGeo.legFront, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:-2/16, y:6/16, z:-2/16}, -swing, 0);
      drawEntityPart(creeperGeo.legFront, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:2/16, y:6/16, z:-2/16}, swing, 0);
    }
  }
}

