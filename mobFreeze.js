let aimedMob = null;

function findAimedMob() {
  if (typeof entities === 'undefined' || entities.length === 0) return null;
  const dirX = -Math.sin(yaw) * Math.cos(pitch);
  const dirY = Math.sin(pitch);
  const dirZ = -Math.cos(yaw) * Math.cos(pitch);
  let best = null, bestDist = 8.0;

  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    const h = e.type === 'custom:pozzimobe' ? 1.99 : 1.8;
    const vx = e.x - playerPos.x;
    const vy = (e.y + h * 0.5) - playerPos.y;
    const vz = e.z - playerPos.z;
    const dist = Math.hypot(vx, vy, vz);
    if (dist > 0.2 && dist < bestDist) {
      const dot = (vx * dirX + vy * dirY + vz * dirZ) / dist;
      if (dot > 0.96) {
        best = e;
        bestDist = dist;
      }
    }
  }
  return best;
}

const freezeBtn = document.createElement('button');
freezeBtn.id = 'freezeMobsBtn';
freezeBtn.innerHTML = 'остановить<br>перемещение';
freezeBtn.style.cssText = 'position:fixed;left:0;top:50%;transform:translateY(-50%);width:10%;height:10%;background:#078707;color:#ffffff;border:2px solid #045204;border-radius:0 6px 6px 0;font-size:clamp(8px,1.8vmin,11px);line-height:1.1;display:flex;align-items:center;justify-content:center;text-align:center;padding:2px;box-sizing:border-box;z-index:26;cursor:pointer;opacity:0.45;';

const hudEl = document.getElementById('gameHud');
if (hudEl) hudEl.appendChild(freezeBtn);
const toggleAimedFreeze = e => {
  e.preventDefault();
  e.stopPropagation();
  const target = aimedMob || findAimedMob();
  if (!target) return;
  target.frozen = !target.frozen;
};

freezeBtn.addEventListener('touchstart', toggleAimedFreeze, { passive: false });
freezeBtn.addEventListener('mousedown', toggleAimedFreeze);

if (typeof updateAndRenderEntities === 'function') {
  const prevUpdateEntities = updateAndRenderEntities;
  updateAndRenderEntities = function(vpMatrix) {
    aimedMob = findAimedMob();
    if (!aimedMob) {
      freezeBtn.style.opacity = '0.45';
      freezeBtn.style.background = '#078707';
      freezeBtn.innerHTML = 'остановить<br>перемещение';
    } else {
      freezeBtn.style.opacity = '1.0';
      freezeBtn.style.background = aimedMob.frozen ? '#b81414' : '#078707';
      freezeBtn.innerHTML = aimedMob.frozen ? 'возобновить<br>перемещение' : 'остановить<br>перемещение';
    }

    if (typeof entities === 'undefined') {
      prevUpdateEntities(vpMatrix);
      return;
    }

    const saved = new Map();
    for (let i = 0; i < entities.length; i++) {
      const e = entities.at(i);
      if (e.frozen) {
        saved.set(e, {
          x: e.x, y: e.y, z: e.z, velY: e.velY,
          bodyYaw: e.bodyYaw, headYaw: e.headYaw, headPitch: e.headPitch
        });
      }
    }

    prevUpdateEntities(vpMatrix);

    for (const [e, s] of saved) {
      e.x = s.x; e.y = s.y; e.z = s.z; e.velY = s.velY;
      e.bodyYaw = s.bodyYaw; e.headYaw = s.headYaw; e.headPitch = s.headPitch;
      e.walkAnim = 0; e.aiState = 'idle';
    }
  };
}
if (typeof serializeWorldToJavaFormat === 'function') {
  const prevSerFreeze = serializeWorldToJavaFormat;
  serializeWorldToJavaFormat = function() {
    const obj = prevSerFreeze();
    if (obj && obj.Data && Array.isArray(obj.Data.Entities) && typeof entities !== 'undefined') {
      for (let i = 0; i < obj.Data.Entities.length && i < entities.length; i++) {
        if (entities.at(i).frozen) obj.Data.Entities.at(i).Frozen = true;
      }
    }
    return obj;
  };
}

if (typeof loadWorldFromJavaFormat === 'function') {
  const prevLoadFreeze = loadWorldFromJavaFormat;
  loadWorldFromJavaFormat = function(jsonObj) {
    const ok = prevLoadFreeze(jsonObj);
    if (ok && jsonObj && jsonObj.Data && Array.isArray(jsonObj.Data.Entities) && typeof entities !== 'undefined') {
      for (let i = 0; i < jsonObj.Data.Entities.length && i < entities.length; i++) {
        if (jsonObj.Data.Entities.at(i).Frozen) entities.at(i).frozen = true;
      }
    }
    return ok;
  };
}
