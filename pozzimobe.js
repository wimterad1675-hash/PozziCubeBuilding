const pozzimobeTex = loadTexture('pozzimobe.png');

function createPozzimobePlaneMesh() {
  const v = new Array(), ind = new Array();
  const hw = 0.5, h = 1.99;
  v.push(
    -hw, 0, 0, 0, 1, 1.0,
     hw, 0, 0, 1, 1, 1.0,
     hw, h, 0, 1, 0, 1.0,
    -hw, h, 0, 0, 0, 1.0
  );
  ind.push(0, 1, 2,  0, 2, 3,   0, 2, 1,  0, 3, 2);
  const buf = createMeshBuffer();
  updateMeshBuffer(buf, v, ind);
  return buf;
}

const pozzimobeMesh = createPozzimobePlaneMesh();

function spawnPozzimobe(x, y, z) {
  entities.push({
    type: 'custom:pozzimobe', hp: 10,
    x: x, y: y, z: z, velY: 0, grounded: false,
    bodyYaw: Math.random() * Math.PI * 2,
    headYaw: 0, headPitch: 0, walkAnim: 0,
    aiState: 'idle', aiTimer: 1 + Math.random() * 2, targetYaw: 0
  });
}

(function initPozzimobeButton() {
  const hud = document.getElementById('gameHud');
  if (!hud) return;
  const btn = document.createElement('button');
  btn.id = 'spawnPozzimobeBtn';
  btn.className = 'action-btn';
  btn.innerHTML = 'заспавнить<br>поззі';
  btn.style.cssText = 'top:calc(9% + 36px + 2%);right:calc(1% + 14vmin + 1%);width:14vmin;height:9vmin;font-size:clamp(8px,2vmin,11px);z-index:25;background:#078707;color:#ffffff;';

  const doSpawn = e => {
    e.preventDefault(); e.stopPropagation();
    const res = typeof raycast === 'function' ? raycast() : { hit: false };
    if (res.hit) spawnPozzimobe(res.px, res.py, res.pz);
    else spawnPozzimobe(playerPos.x - Math.sin(yaw) * 3, playerPos.y, playerPos.z - Math.cos(yaw) * 3);
  };
  btn.addEventListener('touchstart', doSpawn, { passive: false });
  btn.addEventListener('mousedown', doSpawn);
  hud.appendChild(btn);
})();

let lastPozziMobTime = performance.now();
updateAndRenderEntities = function(vpMatrix) {
  const now = performance.now(), dt = Math.min(0.05, (now - lastPozziMobTime) / 1000);
  lastPozziMobTime = now;

  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    if (e.y < -20.0) { e.y = 35.0; e.velY = 0; }

    const distToPlayer = Math.hypot(playerPos.x - e.x, playerPos.z - e.z);

    if (typeof mpConnected !== 'undefined' && mpConnected && typeof mpIsHost !== 'undefined' && !mpIsHost) {
      if (e.netX !== undefined) {
        const smooth = Math.min(1, dt * 10.0);
        e.x += (e.netX - e.x) * smooth;
        e.y += (e.netY - e.y) * smooth;
        e.z += (e.netZ - e.z) * smooth;
        e.bodyYaw = e.netYaw !== undefined ? e.netYaw : e.bodyYaw;
        e.walkAnim += dt * 8.0;
      }
      if (distToPlayer <= 70.0) {
        if (e.type === 'custom:pozzimobe') {
          const rx = e.x - lastBuildPos.x, ry = e.y - lastBuildPos.y, rz = e.z - lastBuildPos.z;
          const cy = Math.cos(e.bodyYaw), sy = Math.sin(e.bodyYaw);
          drawMesh(pozzimobeMesh, pozzimobeTex, mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1), vpMatrix));
        } else {
          const swing = Math.sin(e.walkAnim) * 0.4;
          drawEntityPart(creeperGeo.body, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:0, y:0, z:0}, 0, 0);
          drawEntityPart(creeperGeo.head, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:0, y:18/16, z:0}, 0, 0);
          drawEntityPart(creeperGeo.legBack, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:-2/16, y:6/16, z:2/16}, swing, 0);
          drawEntityPart(creeperGeo.legBack, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:2/16, y:6/16, z:2/16}, -swing, 0);
          drawEntityPart(creeperGeo.legFront, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:-2/16, y:6/16, z:-2/16}, -swing, 0);
          drawEntityPart(creeperGeo.legFront, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:2/16, y:6/16, z:-2/16}, swing, 0);
        }
      }
      continue;
    }
    if (distToPlayer > 80.0) continue;

    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      if (e.aiState === 'idle') {
        e.aiState = 'walk'; e.aiTimer = 1.5 + Math.random() * 2.5; e.targetYaw = Math.random() * Math.PI * 2;
      } else {
        e.aiState = 'idle'; e.aiTimer = 1.5 + Math.random() * 3;
        e.headYaw = (Math.random() - 0.5) * 1.4; e.headPitch = (Math.random() - 0.5) * 0.5;
      }
    }

    if (distToPlayer < 8.0) {
      let diff = Math.atan2(-(playerPos.x - e.x), -(playerPos.z - e.z)) - e.bodyYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (e.type === 'custom:pozzimobe') {
        e.bodyYaw += diff * Math.min(1, dt * 3.5);
      } else {
        e.headYaw = Math.max(-0.8, Math.min(0.8, diff));
        e.headPitch = Math.atan2(playerPos.y - (e.y + 1.4), distToPlayer) * 0.6;
      }
    } else if (e.aiState === 'walk') {
      e.headYaw *= 0.9; e.headPitch *= 0.9;
    }

    const mobH = e.type === 'custom:pozzimobe' ? 1.99 : 1.8;
    const mobStuck = checkMobCollision(e.x, e.y, e.z, 0.6, mobH);

    if (e.aiState === 'walk' || mobStuck) {
      let yawDiff = e.targetYaw - e.bodyYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      e.bodyYaw += yawDiff * Math.min(1, dt * 4.0);
      const dx = -Math.sin(e.bodyYaw) * 2.2 * dt, dz = -Math.cos(e.bodyYaw) * 2.2 * dt;
      let blocked = false;
      if (mobStuck || !checkMobCollision(e.x + dx, e.y, e.z, 0.6, mobH)) e.x += dx; else blocked = true;
      if (mobStuck || !checkMobCollision(e.x, e.y, e.z + dz, 0.6, mobH)) e.z += dz; else blocked = true;
      if ((blocked && e.grounded) || mobStuck) { e.velY = 8.2; e.grounded = false; }
      e.walkAnim += dt * 10.0;
    } else {
      e.walkAnim = 0;
    }

    e.velY -= 24.0 * dt;
    const dy = e.velY * dt;
    if (mobStuck || !checkMobCollision(e.x, e.y + dy, e.z, 0.6, mobH)) {
      e.y += dy; e.grounded = false;
    } else {
      if (e.velY < 0) e.grounded = true;
      e.velY = 0;
    }
    if (typeof applyEntityHouseStairsPhysics === 'function') applyEntityHouseStairsPhysics(e);

    if (distToPlayer <= 70.0) {
      if (e.type === 'custom:pozzimobe') {
        const rx = e.x - lastBuildPos.x, ry = e.y - lastBuildPos.y, rz = e.z - lastBuildPos.z;
        const cy = Math.cos(e.bodyYaw), sy = Math.sin(e.bodyYaw);
        const modelMat = mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1), vpMatrix);
        drawMesh(pozzimobeMesh, pozzimobeTex, modelMat);
      } else {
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
};

if (typeof loadWorldFromJavaFormat === 'function') {
  const prevLoadPozzi = loadWorldFromJavaFormat;
  loadWorldFromJavaFormat = function(jsonObj) {
    const ok = prevLoadPozzi(jsonObj);
    if (ok && jsonObj && jsonObj.Data && Array.isArray(jsonObj.Data.Entities)) {
      for (let i = 0; i < jsonObj.Data.Entities.length; i++) {
        const ent = jsonObj.Data.Entities.at(i);
        if (ent.id === 'custom:pozzimobe' && ent.Pos) {
          spawnPozzimobe(ent.Pos.at(0), ent.Pos.at(1), ent.Pos.at(2));
          if (ent.Rotation) entities.at(entities.length - 1).bodyYaw = ent.Rotation.at(0);
        }
      }
    }
    return ok;
  };
}

