window.currentGameMode = 'sandbox';
window.playerHP = 20;
window.playerMaxHP = 20;
window.isPlayerDead = false;
window.spawnInvulnUntil = 0;
let deadLockPos = null;

function isGameplayActive() {
  if (typeof isMenuOpen !== 'undefined' && isMenuOpen) return false;
  const hud = document.getElementById('gameHud');
  return !!(hud && hud.style.display !== 'none');
}

(function initGameModeUI() {
  const hud = document.getElementById('gameHud');
  if (!hud) return;

  const hpWrap = document.createElement('div');
  hpWrap.id = 'playerHpBarWrap';
  hpWrap.style.cssText = 'display:none;position:fixed;top:calc(3% + 8vmin + 2%);left:3%;width:20vw;height:2vh;min-height:10px;background:#000000;border:1px solid rgba(255,255,255,0.4);box-sizing:border-box;z-index:26;pointer-events:none;';
  const hpFill = document.createElement('div');
  hpFill.id = 'playerHpBarFill';
  hpFill.style.cssText = 'width:100%;height:100%;background:#15EE15;transition:width 0.12s;';
  hpWrap.appendChild(hpFill);
  hud.appendChild(hpWrap);

  const deathOverlay = document.createElement('div');
  deathOverlay.id = 'deathScreenOverlay';
  deathOverlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(120,0,0,0.45);z-index:120;flex-direction:column;align-items:center;justify-content:center;';

  const btnMenu = document.createElement('button');
  btnMenu.innerText = 'в меню';
  btnMenu.style.cssText = 'width:38vw;max-width:240px;height:7vh;min-height:38px;background:rgb(192,192,192);color:#000000;border:2px solid #404040;font-size:14px;cursor:pointer;';

  const btnRespawn = document.createElement('button');
  btnRespawn.innerText = 'возродиться';
  btnRespawn.style.cssText = 'margin-top:2vh;width:38vw;max-width:240px;height:7vh;min-height:38px;background:rgb(192,192,192);color:#000000;border:2px solid #404040;font-size:14px;cursor:pointer;';

  function restoreHudChildren() {
    for (let i = 0; i < hud.children.length; i++) {
      const ch = hud.children.item(i);
      if (ch.id !== 'deathScreenOverlay' && ch.id !== 'quickInvModal') ch.style.visibility = '';
    }
  }

  const goMenu = e => {
    e.preventDefault(); e.stopPropagation();
    window.isPlayerDead = false; deadLockPos = null; window.playerHP = 20;
    deathOverlay.style.display = 'none'; restoreHudChildren();
    if (typeof exitToMenu === 'function') exitToMenu();
    else { hud.style.display = 'none'; const mm = document.getElementById('mainMenu'); if (mm) mm.style.display = 'block'; }
  };
  btnMenu.addEventListener('touchstart', goMenu, { passive: false });
  btnMenu.addEventListener('mousedown', goMenu);

  const doRespawn = e => {
    e.preventDefault(); e.stopPropagation();
    window.isPlayerDead = false; deadLockPos = null; window.playerHP = 20;
    window.spawnInvulnUntil = performance.now() + 2500;
    deathOverlay.style.display = 'none'; restoreHudChildren();
    if (window.playerSpawnBed) {
      playerPos.x = window.playerSpawnBed.x;
      playerPos.y = window.playerSpawnBed.y + (typeof EYE_HEIGHT !== 'undefined' ? EYE_HEIGHT : 1.62);
      playerPos.z = window.playerSpawnBed.z;
    } else {
      playerPos.x = 0; playerPos.y = 7.65; playerPos.z = 0;
    }
    velY = 0; updateModeHUD();
  };
  btnRespawn.addEventListener('touchstart', doRespawn, { passive: false });
  btnRespawn.addEventListener('mousedown', doRespawn);

  deathOverlay.appendChild(btnMenu);
  deathOverlay.appendChild(btnRespawn);
  document.body.appendChild(deathOverlay);
})();
function createModeSwitcherRow() {
  const row = document.createElement('div');
  row.style.cssText = 'position:absolute;top:2.5vh;left:6vw;width:68vw;height:14vh;min-height:66px;display:flex;gap:2vw;z-index:97;';

  const makeCard = (modeId, imgUrl, labelText) => {
    const card = document.createElement('div');
    card.dataset.modeBtn = modeId;
    const active = (window.currentGameMode === modeId);
    card.style.cssText = 'flex:1;height:100%;background:' + (active ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)') + ';border:2px solid ' + (active ? '#15EE15' : 'rgba(255,255,255,0.65)') + ';border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 6px;box-sizing:border-box;cursor:pointer;';
    const img = document.createElement('img');
    img.src = imgUrl;
    img.style.cssText = 'height:58%;max-width:44px;object-fit:contain;image-rendering:pixelated;pointer-events:none;';
    const lbl = document.createElement('div');
    lbl.innerText = labelText;
    lbl.style.cssText = 'font-size:clamp(9px,2vmin,12px);line-height:1.05;color:#ffffff;text-shadow:1px 1px 2px #000;text-align:center;pointer-events:none;';
    card.appendChild(img); card.appendChild(lbl);

    const pick = e => {
      e.preventDefault(); e.stopPropagation();
      window.currentGameMode = modeId;
      document.querySelectorAll('[data-mode-btn]').forEach(el => {
        el.style.borderColor = (el.dataset.modeBtn === modeId) ? '#15EE15' : 'rgba(255,255,255,0.65)';
        el.style.background = (el.dataset.modeBtn === modeId) ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)';
      });
    };
    card.addEventListener('touchstart', pick, { passive: false });
    card.addEventListener('mousedown', pick);
    return card;
  };

  row.appendChild(makeCard('sandbox', 'sandbox1.png', 'песочница (без убийств)'));
  row.appendChild(makeCard('freemode', 'sandbox2.png', 'песочница - выживание'));
  return row;
}

const keepButtonsSet = new Set(['invBtn','camBtn','buildBtn','breakBtn','jumpBtn','spawnAmbaBtn','spawnPozzimobeBtn','fireBtn','dropBtn','takeItemBtn','rotateItemBtn','exportBtn','exitMenuBtn','doorActionBtn','bedActionBtn']);

function updateModeHUD() {
  const activeGame = isGameplayActive();
  const dOv = document.getElementById('deathScreenOverlay');
  if (!activeGame) {
    window.isPlayerDead = false; deadLockPos = null;
    if (dOv) dOv.style.display = 'none';
  }

  const isFree = (window.currentGameMode === 'freemode');
  const hpWrap = document.getElementById('playerHpBarWrap');
  const hpFill = document.getElementById('playerHpBarFill');
  if (hpWrap) hpWrap.style.display = (activeGame && isFree && !window.isPlayerDead) ? 'block' : 'none';
  if (hpFill) hpFill.style.width = Math.max(0, Math.min(100, (window.playerHP / window.playerMaxHP) * 100)) + '%';

  const allBtns = document.querySelectorAll('button');
  for (let i = 0; i < allBtns.length; i++) {
    const b = allBtns.item(i);
    if (keepButtonsSet.has(b.id)) continue;
    const txt = (b.innerText || '').toLowerCase();
    const idLow = (b.id || '').toLowerCase();
    if (idLow.includes('freeze') || idLow.includes('mob') || txt.includes('движ') || txt.includes('замороз') || (txt.includes('моб') && txt.includes('стоп'))) {
      b.style.display = (activeGame && isFree) ? 'none' : (activeGame ? '' : b.style.display);
      if (isFree) {
        if (typeof window.mobsFrozen !== 'undefined') window.mobsFrozen = false;
        if (typeof mobsFrozen !== 'undefined') mobsFrozen = false;
      }
    }
  }
}

setInterval(() => {
  const allDivs = document.querySelectorAll('div');
  for (let i = 0; i < allDivs.length; i++) {
    const d = allDivs.item(i);
    if (d.style && d.style.zIndex === '95' && !d.dataset.hasModeRow) {
      d.dataset.hasModeRow = '1';
      const grid = d.querySelector('div');
      if (grid) { grid.style.marginTop = '15vh'; grid.style.height = '66vh'; }
      d.appendChild(createModeSwitcherRow());
    }
  }
  updateModeHUD();
}, 150);

setInterval(() => {
  if (window.isPlayerDead && deadLockPos) {
    isFiring = false; velY = 0;
    if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }
    playerPos.x = deadLockPos.x; playerPos.y = deadLockPos.y; playerPos.z = deadLockPos.z;
  }
}, 16);

window.applyLocalPlayerDamage = function(dmg) {
  if (!isGameplayActive() || window.currentGameMode !== 'freemode' || window.isPlayerDead) return;
  if (performance.now() < window.spawnInvulnUntil) return;
  window.playerHP = Math.max(0, window.playerHP - dmg);
  updateModeHUD();
  if (window.playerHP <= 0) {
    window.isPlayerDead = true;
    deadLockPos = { x: playerPos.x, y: playerPos.y, z: playerPos.z };
    isFiring = false;
    if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }
    const hud = document.getElementById('gameHud');
    if (hud) {
      for (let i = 0; i < hud.children.length; i++) {
        const ch = hud.children.item(i);
        if (ch.id !== 'deathScreenOverlay' && ch.id !== 'quickInvModal') ch.style.visibility = 'hidden';
      }
    }
    const dOv = document.getElementById('deathScreenOverlay');
    if (dOv) dOv.style.display = 'flex';
  }
};
let lastAmbaAttackCheck = performance.now();
setInterval(() => {
  if (!isGameplayActive() || window.currentGameMode !== 'freemode' || typeof entities === 'undefined') return;
  const now = performance.now(), dt = Math.min(0.1, (now - lastAmbaAttackCheck) / 1000);
  lastAmbaAttackCheck = now;

  if (typeof mpConnected !== 'undefined' && mpConnected && typeof mpIsHost !== 'undefined' && !mpIsHost) return;

  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    if (!e || e.type === 'custom:pozzimobe') continue;

    let bestDist = 18.0, tgtX = null, tgtZ = null, tgtId = 'local';
    if (!window.isPlayerDead && performance.now() >= window.spawnInvulnUntil) {
      const dMe = Math.hypot(playerPos.x - e.x, playerPos.z - e.z);
      if (dMe < bestDist && Math.abs(playerPos.y - e.y) < 4.5) { bestDist = dMe; tgtX = playerPos.x; tgtZ = playerPos.z; tgtId = 'local'; }
    }
    if (typeof remotePlayers !== 'undefined') {
      for (const [id, rp] of remotePlayers) {
        if (rp.isDead) continue;
        const rx = rp.curX !== undefined ? rp.curX : rp.x, rz = rp.curZ !== undefined ? rp.curZ : rp.z, ry = rp.curY !== undefined ? rp.curY : rp.y;
        if (ry < -500) continue;
        const dRp = Math.hypot(rx - e.x, rz - e.z);
        if (dRp < bestDist && Math.abs(ry - e.y) < 4.5) { bestDist = dRp; tgtX = rx; tgtZ = rz; tgtId = id; }
      }
    }

    if (tgtX !== null) {
      e.aiState = 'walk'; e.aiTimer = 1.0;
      e.targetYaw = Math.atan2(-(tgtX - e.x), -(tgtZ - e.z));
      e.attackCd = Math.max(0, (e.attackCd || 0) - dt);
      if (bestDist < 1.65 && e.attackCd <= 0) {
        e.attackCd = 1.0;
        if (tgtId === 'local') {
          window.applyLocalPlayerDamage(2);
          if (!window.isPlayerDead) velY = 4.5;
        } else if (typeof broadcastPacket === 'function') {
          broadcastPacket({ type: 'C30_HitPlayer', target: tgtId, dmg: 2 });
        }
      }
    }
  }
}, 50);

setInterval(() => {
  if (!isGameplayActive() || window.currentGameMode !== 'freemode' || typeof bullets === 'undefined' || typeof remotePlayers === 'undefined') return;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets.at(i);
    if (!b || b.isRpg) continue;
    for (const [id, rp] of remotePlayers) {
      if (rp.isDead) continue;
      const rx = rp.curX !== undefined ? rp.curX : rp.x;
      const ry = rp.curY !== undefined ? rp.curY : rp.y;
      const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
      if (ry < -500) continue;
      if (Math.hypot(b.x - rx, b.z - rz) < 0.65 && b.y >= ry - 1.7 && b.y <= ry + 0.4) {
        const dmg = b.isFly ? 5 : (b.dmg || 7);
        if (typeof broadcastPacket === 'function') broadcastPacket({ type: 'C30_HitPlayer', target: id, dmg: dmg });
        bullets.splice(i, 1);
        break;
      }
    }
  }
}, 25);

if (typeof explodeRpgAt === 'function') {
  const prevExplodeRpg = explodeRpgAt;
  explodeRpgAt = function(ex, ey, ez) {
    prevExplodeRpg(ex, ey, ez);
    if (window.currentGameMode === 'freemode' && typeof remotePlayers !== 'undefined' && typeof broadcastPacket === 'function') {
      for (const [id, rp] of remotePlayers) {
        if (rp.isDead) continue;
        const rx = rp.curX !== undefined ? rp.curX : rp.x;
        const ry = (rp.curY !== undefined ? rp.curY : rp.y) - 0.8;
        const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
        if (ry > -500 && Math.hypot(rx - ex, ry - ey, rz - ez) <= 5.0) {
          broadcastPacket({ type: 'C30_HitPlayer', target: id, dmg: 19 });
        }
      }
    }
  };
}
let lastSentDeadState = false;
function broadcastLocalPlayerState() {
  if (typeof mpConnected === 'undefined' || !mpConnected || typeof broadcastPacket !== 'function') return;
  const wep = (typeof buildModeCategory !== 'undefined' && buildModeCategory === 'weapons') ? (window.activeToolMode || 'ak47') : '';
  broadcastPacket({ type: 'C31_PlayerState', dead: window.isPlayerDead ? 1 : 0, wep: wep });
}

setInterval(() => {
  if (window.isPlayerDead !== lastSentDeadState) {
    lastSentDeadState = window.isPlayerDead;
    broadcastLocalPlayerState();
  }
  if (typeof remotePlayers !== 'undefined') {
    for (const rp of remotePlayers.values()) {
      if (rp.isDead) { rp.y = -9999; rp.curY = -9999; }
    }
  }
}, 20);

setInterval(broadcastLocalPlayerState, 180);

if (typeof updateAndRenderWeapons === 'function') {
  const prevRenderWeps = updateAndRenderWeapons;
  updateAndRenderWeapons = function(vpMatrix) {
    prevRenderWeps(vpMatrix);
    if (typeof remotePlayers === 'undefined') return;
    const eyeH = typeof EYE_HEIGHT !== 'undefined' ? EYE_HEIGHT : 1.62;
    for (const rp of remotePlayers.values()) {
      if (rp.isDead || !rp.heldWeapon) continue;
      const rx = rp.curX !== undefined ? rp.curX : rp.x;
      const ry = rp.curY !== undefined ? rp.curY : rp.y;
      const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
      if (ry < -500) continue;
      const rYaw = rp.curYaw !== undefined ? rp.curYaw : (rp.yaw || 0);
      const rPitch = rp.curPitch !== undefined ? rp.curPitch : (rp.pitch || 0);
      const px = rx - lastBuildPos.x, py = (ry - eyeH + 0.46) - lastBuildPos.y, pz = rz - lastBuildPos.z;
      const cy = Math.cos(rYaw), sy = Math.sin(rYaw), cp = Math.cos(rPitch), sp = Math.sin(rPitch);
      const m = mulMat4(mulMat4(mulMat4(new Array(1,0,0,0, 0,1,0,0, 0,0,1,0, 0.56, 0.0, -0.25, 1), new Array(1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1)), new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, px,py,pz,1)), vpMatrix);
      if (rp.heldWeapon === 'muha' && typeof muhaArtelMeshes !== 'undefined') { drawMesh(muhaArtelMeshes.body, muhaArtelTex, m); drawMesh(muhaArtelMeshes.sides, muhaWhiteTex, m); }
      else if (rp.heldWeapon === 'aks74u' && typeof aks74uMesh !== 'undefined') drawMesh(aks74uMesh, aks74uTex, m);
      else if (rp.heldWeapon === 'awp' && typeof awpMesh !== 'undefined') drawMesh(awpMesh, awpTex, m);
      else if (rp.heldWeapon === 'rpg7' && typeof rpg7Mesh !== 'undefined') drawMesh(rpg7Mesh, rpg7Tex, m);
      else if (typeof ak47Mesh !== 'undefined') drawMesh(ak47Mesh, ak47Tex, m);
    }
  };
}

if (typeof handleIncomingPacket === 'function') {
  const prevHandleMode = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (pkt && pkt.type === 'C00_RequestWorld' && typeof mpIsHost !== 'undefined' && mpIsHost) {
      broadcastPacket({ type: 'S30_ModeSync', target: senderId, mode: window.currentGameMode });
    }
    if (pkt && pkt.type === 'S30_ModeSync' && !mpIsHost && (!pkt.target || pkt.target === mpMyId)) {
      window.currentGameMode = pkt.mode || 'sandbox';
      window.playerHP = 20; window.isPlayerDead = false; deadLockPos = null;
      updateModeHUD();
      return;
    }
    if (pkt && pkt.type === 'C31_PlayerState') {
      if (typeof remotePlayers !== 'undefined') {
        const rp = remotePlayers.get(senderId);
        if (rp) {
          rp.isDead = (pkt.dead === 1);
          rp.heldWeapon = pkt.wep || '';
          if (rp.isDead) { rp.y = -9999; rp.curY = -9999; }
        }
      }
      return;
    }
    if (pkt && pkt.type === 'C30_HitPlayer' && pkt.target === mpMyId) {
      window.applyLocalPlayerDamage(pkt.dmg || 2);
      return;
    }
    prevHandleMode(senderId, pkt);
  };
}

