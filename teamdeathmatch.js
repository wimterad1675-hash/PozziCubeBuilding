function findSafeRespawnPos() {
  const half = typeof HALF !== 'undefined' ? HALF : 128;
  const eyeH = typeof EYE_HEIGHT !== 'undefined' ? EYE_HEIGHT : 1.62;

  for (let attempt = 0; attempt < 90; attempt++) {
    const rx = Math.floor((Math.random() * 2 - 1) * (half - 6));
    const rz = Math.floor((Math.random() * 2 - 1) * (half - 6));

    for (let y = 40; y >= 0; y--) {
      const b = typeof getBlock === 'function' ? getBlock(rx, y, rz) : 0;
      if (b !== 0 && b !== 32) {
        const bAbove1 = typeof getBlock === 'function' ? getBlock(rx, y + 1, rz) : 0;
        const bAbove2 = typeof getBlock === 'function' ? getBlock(rx, y + 2, rz) : 0;
        if (bAbove1 === 0 && bAbove2 === 0) {
          const spawnY = y + 1 + eyeH + 0.05;
          const blocked = typeof checkPlayerCollision === 'function'
            ? checkPlayerCollision(rx, spawnY, rz)
            : false;
          if (!blocked) {
            return { x: rx, y: spawnY, z: rz };
          }
        }
        break;
      }
    }
  }

  const fallbackY = (typeof activeWorldPreset !== 'undefined' && (activeWorldPreset === 'muhosrancsk' || activeWorldPreset === 'muhosrancsk_snow')) ? 5.65 : 7.65;
  return { x: 0, y: fallbackY, z: 0 };
}

window.teleportToRandomSafeSpot = function(useBed) {
  if (useBed && window.playerSpawnBed) {
    playerPos.x = window.playerSpawnBed.x;
    playerPos.y = window.playerSpawnBed.y + (typeof EYE_HEIGHT !== 'undefined' ? EYE_HEIGHT : 1.62);
    playerPos.z = window.playerSpawnBed.z;
  } else {
    const pos = findSafeRespawnPos();
    playerPos.x = pos.x;
    playerPos.y = pos.y;
    playerPos.z = pos.z;
  }
  velY = 0;
};

setInterval(() => {
  if (typeof isGameplayActive === 'function' && isGameplayActive() && playerPos.y < -15.0) {
    window.teleportToRandomSafeSpot(false);
  }
}, 80);

// возрождение 
// возрождаение два
(function bindGlobalRespawnButton() {
  const dOv = document.getElementById('deathScreenOverlay');
  if (!dOv) return;
  const btns = dOv.querySelectorAll('button');
  for (let i = 0; i < btns.length; i++) {
    if ((btns[i].innerText || '').toLowerCase().includes('возрод')) {
      const onRespawn = e => {
        e.preventDefault();
        e.stopPropagation();
        window.isPlayerDead = false;
        window.playerHP = window.playerMaxHP || 20;
        window.spawnInvulnUntil = performance.now() + 2500;
        dOv.style.display = 'none';
        const hud = document.getElementById('gameHud');
        if (hud) {
          for (let j = 0; j < hud.children.length; j++) {
            const ch = hud.children.item(j);
            if (ch.id !== 'deathScreenOverlay' && ch.id !== 'quickInvModal') ch.style.visibility = '';
          }
        }
        window.teleportToRandomSafeSpot(true);
        if (typeof updateModeHUD === 'function') updateModeHUD();
      };
      btns[i].addEventListener('touchstart', onRespawn, { capture: true, passive: false });
      btns[i].addEventListener('mousedown', onRespawn, { capture: true });
    }
  }
})();

if (typeof startNewTdmRound === 'function') {
  const origTdmRound = startNewTdmRound;
  startNewTdmRound = function(resetTeams) {
    origTdmRound(resetTeams);
    window.teleportToRandomSafeSpot(false);
  };
}
window.myTeam = null;
window.teamScores = { blue: 0, red: 0 };
window.tdmMatchEndTime = 0;
window.playerTeamsMap = new Map();
let tdmRoundResetGuard = false;

function isSurvivalLikeMode() {
  return window.currentGameMode === 'freemode' || window.currentGameMode === 'teamdeathmatch';
}

function getPlayerTeam(id) {
  if (window.playerTeamsMap.has(id)) return window.playerTeamsMap.get(id);
  if (typeof remotePlayers !== 'undefined') {
    const rp = remotePlayers.get(id);
    if (rp && rp.team) return rp.team;
  }
  return null;
}

(function injectTdmModeCard() {
  if (typeof createModeSwitcherRow === 'function') {
    const origRow = createModeSwitcherRow;
    createModeSwitcherRow = function() {
      const row = origRow();
      addTdmCardToRow(row);
      return row;
    };
  }
  const existingFree = document.querySelector('[data-mode-btn="freemode"]');
  if (existingFree && existingFree.parentElement) addTdmCardToRow(existingFree.parentElement);

  function addTdmCardToRow(row) {
    if (!row || row.querySelector('[data-mode-btn="teamdeathmatch"]')) return;
    row.style.width = '82vw';
    row.style.left = '4vw';

    const card = document.createElement('div');
    card.dataset.modeBtn = 'teamdeathmatch';
    const active = (window.currentGameMode === 'teamdeathmatch');
    card.style.cssText = 'flex:1;height:100%;background:' + (active ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)') + ';border:2px solid ' + (active ? '#15EE15' : 'rgba(255,255,255,0.65)') + ';border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 6px;box-sizing:border-box;cursor:pointer;';

    const img = document.createElement('img');
    img.src = 'tf.png';
    img.style.cssText = 'height:58%;max-width:44px;object-fit:contain;image-rendering:pixelated;pointer-events:none;';

    const lbl = document.createElement('div');
    lbl.innerText = 'командный бой';
    lbl.style.cssText = 'font-size:clamp(9px,2vmin,12px);line-height:1.05;color:#ffffff;text-shadow:1px 1px 2px #000;text-align:center;pointer-events:none;';

    card.appendChild(img);
    card.appendChild(lbl);

    const pick = e => {
      e.preventDefault();
      e.stopPropagation();
      window.currentGameMode = 'teamdeathmatch';
      window.myTeam = null;
      document.querySelectorAll('[data-mode-btn]').forEach(el => {
        el.style.borderColor = (el.dataset.modeBtn === 'teamdeathmatch') ? '#15EE15' : 'rgba(255,255,255,0.65)';
        el.style.background = (el.dataset.modeBtn === 'teamdeathmatch') ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)';
      });
    };
    card.addEventListener('touchstart', pick, { passive: false });
    card.addEventListener('mousedown', pick);
    row.appendChild(card);
  }
})();

if (typeof startGameScene === 'function') {
  const origStartScene = startGameScene;
  startGameScene = function() {
    if (window.currentGameMode === 'teamdeathmatch') {
      window.myTeam = null;
      if (!window.tdmMatchEndTime || window.tdmMatchEndTime <= Date.now()) {
        window.tdmMatchEndTime = Date.now() + 5 * 60 * 1000;
      }
    }
    origStartScene();
  };
}

if (typeof openRoomChannel === 'function') {
  const origOpenRoom = openRoomChannel;
  openRoomChannel = function(code, asHost, statusEl, modalEl) {
    window.myTeam = null;
    if (asHost && window.currentGameMode === 'teamdeathmatch') {
      window.teamScores = { blue: 0, red: 0 };
      window.tdmMatchEndTime = Date.now() + 5 * 60 * 1000;
    }
    origOpenRoom(code, asHost, statusEl, modalEl);
  };
}

if (typeof openRoomControlPanel === 'function') {
  const origCtrl = openRoomControlPanel;
  openRoomControlPanel = function() {
    origCtrl();
    const box = document.getElementById('pozziRoomCtrl');
    if (box && typeof mpIsHost !== 'undefined' && mpIsHost) {
      const tdmBtn = document.createElement('button');
      tdmBtn.innerText = window.currentGameMode === 'teamdeathmatch' ? 'сменить команду (Командный бой)' : '⚔️ включить Командный бой';
      tdmBtn.style.cssText = 'height:40px;background:#2b6cb0;color:#fff;border:1px solid #90cdf4;border-radius:5px;font-weight:bold;cursor:pointer;';
      tdmBtn.onclick = () => {
        window.currentGameMode = 'teamdeathmatch';
        window.myTeam = null;
        startNewTdmRound(true);
        if (typeof broadcastPacket === 'function') {
          broadcastPacket({ type: 'S30_ModeSync', mode: 'teamdeathmatch', scores: window.teamScores, endTime: window.tdmMatchEndTime });
        }
        box.remove();
      };
      box.insertBefore(tdmBtn, box.lastChild);
    }
  };
}
(function initTeamDeathmatchUI() {
  const hud = document.getElementById('gameHud');
  if (!hud) return;

  const topBar = document.createElement('div');
  topBar.id = 'tdmTopHud';
  topBar.style.cssText = 'display:none;position:fixed;top:1.5%;left:50%;transform:translateX(-50%);align-items:center;justify-content:center;gap:14px;z-index:35;pointer-events:none;text-shadow:1px 1px 2px #000;';

  const blueScoreEl = document.createElement('div');
  blueScoreEl.id = 'tdmBlueScore';
  blueScoreEl.innerText = '0';
  blueScoreEl.style.cssText = 'color:#2d8cff;font-size:clamp(18px,3.6vmin,26px);font-weight:bold;min-width:36px;text-align:right;';

  const timerEl = document.createElement('div');
  timerEl.id = 'tdmTimerText';
  timerEl.innerText = '05:00';
  timerEl.style.cssText = 'color:#ffffff;font-size:clamp(18px,3.6vmin,26px);font-weight:bold;background:rgba(0,0,0,0.45);padding:2px 10px;border-radius:4px;';

  const redScoreEl = document.createElement('div');
  redScoreEl.id = 'tdmRedScore';
  redScoreEl.innerText = '0';
  redScoreEl.style.cssText = 'color:#ff3b3b;font-size:clamp(18px,3.6vmin,26px);font-weight:bold;min-width:36px;text-align:left;';

  topBar.appendChild(blueScoreEl);
  topBar.appendChild(timerEl);
  topBar.appendChild(redScoreEl);
  hud.appendChild(topBar);

  const selectOverlay = document.createElement('div');
  selectOverlay.id = 'tdmTeamSelectOverlay';
  selectOverlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(255,255,255,0.92);z-index:135;flex-direction:column;align-items:center;justify-content:center;padding:4vh 5vw;box-sizing:border-box;';

  const exitCrossBtn = document.createElement('button');
  exitCrossBtn.innerText = '✕';
  exitCrossBtn.style.cssText = 'position:fixed;top:2.5vh;right:2.5vw;width:11vmin;height:11vmin;min-width:44px;min-height:44px;background:#b81414;color:#ffffff;border:2px solid #7a0909;font-size:clamp(22px,5vmin,32px);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:136;';
  const onExitCross = e => {
    e.preventDefault();
    e.stopPropagation();
    window.myTeam = null;
    selectOverlay.style.display = 'none';
    if (typeof exitToMenu === 'function') exitToMenu();
    else {
      hud.style.display = 'none';
      const mm = document.getElementById('mainMenu');
      if (mm) mm.style.display = 'block';
    }
  };
  exitCrossBtn.addEventListener('touchstart', onExitCross, { passive: false });
  exitCrossBtn.addEventListener('mousedown', onExitCross);
  selectOverlay.appendChild(exitCrossBtn);

  const colsWrap = document.createElement('div');
  colsWrap.style.cssText = 'display:flex;width:86vw;max-width:780px;height:76vh;justify-content:space-between;gap:6vw;';

  function buildTeamColumn(teamId, titleText, titleColor) {
    const col = document.createElement('div');
    col.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;height:100%;';

    const topSection = document.createElement('div');
    topSection.style.cssText = 'width:100%;display:flex;flex-direction:column;align-items:center;overflow-y:auto;max-height:60vh;';

    const title = document.createElement('div');
    title.innerText = titleText;
    title.style.cssText = 'color:' + titleColor + ';font-size:clamp(13px,2.5vmin,18px);font-weight:bold;margin-bottom:14px;text-align:center;';

    const listBox = document.createElement('div');
    listBox.id = teamId === 'blue' ? 'tdmBluePlayersList' : 'tdmRedPlayersList';
    listBox.style.cssText = 'width:100%;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:clamp(16px,3.2vmin,24px);font-weight:bold;text-align:center;';

    topSection.appendChild(title);
    topSection.appendChild(listBox);

    const joinBtn = document.createElement('button');
    joinBtn.innerText = 'вступить';
    joinBtn.style.cssText = 'width:78%;max-width:240px;height:7.5vh;min-height:42px;background:rgb(192,192,192);color:#000000;border:none;font-size:clamp(15px,3vmin,22px);cursor:pointer;';

    const onJoin = e => {
      e.preventDefault();
      e.stopPropagation();
      window.myTeam = teamId;
      window.isPlayerDead = false;
      window.playerHP = window.playerMaxHP || 20;
      window.spawnInvulnUntil = performance.now() + 2500;
      selectOverlay.style.display = 'none';
      if (typeof broadcastLocalPlayerState === 'function') broadcastLocalPlayerState();
      refreshTdmLists();
      updateModeHUD();
    };
    joinBtn.addEventListener('touchstart', onJoin, { passive: false });
    joinBtn.addEventListener('mousedown', onJoin);

    col.appendChild(topSection);
    col.appendChild(joinBtn);
    return col;
  }

  colsWrap.appendChild(buildTeamColumn('blue', 'команда синих', '#1967d2'));
  colsWrap.appendChild(buildTeamColumn('red', 'команда красных', '#d93025'));
  selectOverlay.appendChild(colsWrap);
  document.body.appendChild(selectOverlay);
})();

function refreshTdmLists() {
  const bList = document.getElementById('tdmBluePlayersList');
  const rList = document.getElementById('tdmRedPlayersList');
  if (!bList || !rList) return;

  const nickEl = document.getElementById('nickInput');
  const myNick = (nickEl && nickEl.value.trim()) ? nickEl.value.trim() : 'Игрок';
  const cleanNick = typeof stripFormatTags === 'function' ? stripFormatTags(myNick) : myNick;

  const blues = [];
  const reds = [];
  if (window.myTeam === 'blue') blues.push(cleanNick);
  else if (window.myTeam === 'red') reds.push(cleanNick);

  if (typeof remotePlayers !== 'undefined') {
    for (const [id, rp] of remotePlayers) {
      const t = getPlayerTeam(id);
      const rpName = typeof stripFormatTags === 'function' ? stripFormatTags(rp.nick || 'Игрок') : (rp.nick || 'Игрок');
      if (t === 'blue') blues.push(rpName);
      else if (t === 'red') reds.push(rpName);
    }
  }

  const nextB = blues.join('|');
  const nextR = reds.join('|');
  if (bList.dataset.cache !== nextB) {
    bList.dataset.cache = nextB;
    bList.innerHTML = blues.map(n => `<div style="color:#1967d2">${n}</div>`).join('');
  }
  if (rList.dataset.cache !== nextR) {
    rList.dataset.cache = nextR;
    rList.innerHTML = reds.map(n => `<div style="color:#d93025">${n}</div>`).join('');
  }
}
function startNewTdmRound(resetTeams) {
  window.teamScores = { blue: 0, red: 0 };
  window.tdmMatchEndTime = Date.now() + 5 * 60 * 1000;
  window.isPlayerDead = false;
  window.playerHP = window.playerMaxHP || 20;
  velY = 0;

  if (resetTeams) {
    window.myTeam = null;
    window.playerTeamsMap.clear();
  }

  if (window.playerSpawnBed) {
    playerPos.x = window.playerSpawnBed.x;
    playerPos.y = window.playerSpawnBed.y + (typeof EYE_HEIGHT !== 'undefined' ? EYE_HEIGHT : 1.62);
    playerPos.z = window.playerSpawnBed.z;
  } else {
    playerPos.x = 0;
    playerPos.y = 7.65;
    playerPos.z = 0;
  }

  const dOv = document.getElementById('deathScreenOverlay');
  if (dOv) dOv.style.display = 'none';
  const hud = document.getElementById('gameHud');
  if (hud) {
    for (let i = 0; i < hud.children.length; i++) {
      const ch = hud.children.item(i);
      if (ch.id !== 'deathScreenOverlay' && ch.id !== 'quickInvModal') ch.style.visibility = '';
    }
  }

  if (typeof broadcastLocalPlayerState === 'function') broadcastLocalPlayerState();
  if (typeof mpIsHost !== 'undefined' && mpIsHost && typeof broadcastPacket === 'function') {
    broadcastPacket({ type: 'S32_TdmRoundReset', endTime: window.tdmMatchEndTime });
  }
}

updateModeHUD = function() {
  const activeGame = typeof isGameplayActive === 'function' ? isGameplayActive() : false;
  const isTdm = (window.currentGameMode === 'teamdeathmatch');
  const isSurv = isSurvivalLikeMode();

  const dOv = document.getElementById('deathScreenOverlay');
  const selOv = document.getElementById('tdmTeamSelectOverlay');
  const topHud = document.getElementById('tdmTopHud');

  if (!activeGame) {
    window.isPlayerDead = false;
    if (dOv && dOv.style.display !== 'none') dOv.style.display = 'none';
    if (selOv && selOv.style.display !== 'none') selOv.style.display = 'none';
    if (topHud && topHud.style.display !== 'none') topHud.style.display = 'none';
    return;
  }

  if (isTdm) {
    if (!window.tdmMatchEndTime || window.tdmMatchEndTime <= 0) {
      window.tdmMatchEndTime = Date.now() + 5 * 60 * 1000;
    }
    const needPick = !window.myTeam;
    if (selOv) {
      const targetDisp = needPick ? 'flex' : 'none';
      if (selOv.style.display !== targetDisp) selOv.style.display = targetDisp;
      if (needPick) refreshTdmLists();
    }
    if (topHud) {
      const barDisp = needPick ? 'none' : 'flex';
      if (topHud.style.display !== barDisp) topHud.style.display = barDisp;

      const bEl = document.getElementById('tdmBlueScore');
      const rEl = document.getElementById('tdmRedScore');
      const tEl = document.getElementById('tdmTimerText');
      const bStr = String(window.teamScores.blue || 0);
      const rStr = String(window.teamScores.red || 0);
      if (bEl && bEl.innerText !== bStr) bEl.innerText = bStr;
      if (rEl && rEl.innerText !== rStr) rEl.innerText = rStr;

      const remMs = Math.max(0, window.tdmMatchEndTime - Date.now());
      const totalSec = Math.ceil(remMs / 1000);
      const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const secs = String(totalSec % 60).padStart(2, '0');
      const timeStr = mins + ':' + secs;
      if (tEl && tEl.innerText !== timeStr) tEl.innerText = timeStr;

      if (remMs <= 0 && !tdmRoundResetGuard) {
        tdmRoundResetGuard = true;
        startNewTdmRound(true);
        setTimeout(() => { tdmRoundResetGuard = false; }, 1000);
      }
    }
  } else {
    if (selOv && selOv.style.display !== 'none') selOv.style.display = 'none';
    if (topHud && topHud.style.display !== 'none') topHud.style.display = 'none';
  }

  const hpWrap = document.getElementById('playerHpBarWrap');
  const hpFill = document.getElementById('playerHpBarFill');
  const showHp = activeGame && isSurv && !window.isPlayerDead && (!isTdm || !!window.myTeam);
  if (hpWrap) {
    const hpDisp = showHp ? 'block' : 'none';
    if (hpWrap.style.display !== hpDisp) hpWrap.style.display = hpDisp;
  }
  if (hpFill) {
    const wStr = Math.max(0, Math.min(100, (window.playerHP / window.playerMaxHP) * 100)) + '%';
    if (hpFill.style.width !== wStr) hpFill.style.width = wStr;
  }

  const allBtns = document.querySelectorAll('button');
  for (let i = 0; i < allBtns.length; i++) {
    const b = allBtns.item(i);
    if (typeof keepButtonsSet !== 'undefined' && keepButtonsSet.has(b.id)) continue;
    const txt = (b.innerText || '').toLowerCase();
    const idLow = (b.id || '').toLowerCase();
    if (idLow.includes('freeze') || idLow.includes('mob') || txt.includes('движ') || txt.includes('замороз') || (txt.includes('моб') && txt.includes('стоп'))) {
      if (activeGame && isSurv) {
        if (b.style.display !== 'none') b.style.display = 'none';
        if (typeof window.mobsFrozen !== 'undefined') window.mobsFrozen = false;
        if (typeof mobsFrozen !== 'undefined') mobsFrozen = false;
      } else if (activeGame && b.style.display === 'none') {
        b.style.display = '';
      }
    }
  }
};

window.applyLocalPlayerDamage = function(dmg, attackerId) {
  if (!isGameplayActive() || !isSurvivalLikeMode() || window.isPlayerDead) return;
  if (window.currentGameMode === 'teamdeathmatch' && !window.myTeam) return;
  if (performance.now() < window.spawnInvulnUntil) return;

  window.playerHP = Math.max(0, window.playerHP - dmg);
  updateModeHUD();

  if (window.playerHP <= 0) {
    window.isPlayerDead = true;
    isFiring = false;
    if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }

    if (window.currentGameMode === 'teamdeathmatch' && window.myTeam) {
      let killerTeam = attackerId ? getPlayerTeam(attackerId) : null;
      if (!killerTeam || killerTeam === window.myTeam) {
        killerTeam = (window.myTeam === 'blue') ? 'red' : 'blue';
      }

      window.teamScores[killerTeam] = (window.teamScores[killerTeam] || 0) + 10;
      if (typeof broadcastPacket === 'function') {
        broadcastPacket({ type: 'C33_TeamScore', team: killerTeam, add: 10 });
      }
      updateModeHUD();
    }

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
if (typeof broadcastPacket === 'function') {
  const origBroadcastPkt = broadcastPacket;
  broadcastPacket = function(obj) {
    if (obj && obj.type === 'C01_MoveAndLook') {
      obj.team = window.myTeam || '';
      if (typeof mpIsHost !== 'undefined' && mpIsHost) {
        obj.mode = window.currentGameMode || 'sandbox';
        obj.scores = window.teamScores;
        obj.endTime = window.tdmMatchEndTime;
      }
    }
    origBroadcastPkt(obj);
  };
}

if (typeof updateAndRenderWeapons === 'function') {
  const origRenderWeaponsTdm = updateAndRenderWeapons;
  updateAndRenderWeapons = function(vpMatrix) {
    if (isGameplayActive() && window.currentGameMode === 'teamdeathmatch' && window.myTeam && Array.isArray(bullets) && typeof remotePlayers !== 'undefined') {
      const stepFraction = 0.025;
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets.at(i);
        if (!b || b.isRpg) continue;
        let hitTargetId = null;
        const checks = 14;
        for (let s = 0; s <= checks; s++) {
          const t = (s / checks) * stepFraction;
          const sx = b.x + b.vx * t;
          const sy = b.y + b.vy * t;
          const sz = b.z + b.vz * t;
          for (const [id, rp] of remotePlayers) {
            if (rp.isDead) continue;
            const targetTeam = getPlayerTeam(id);
            if (targetTeam && targetTeam === window.myTeam) continue;
            const rx = rp.curX !== undefined ? rp.curX : rp.x;
            const ry = rp.curY !== undefined ? rp.curY : rp.y;
            const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
            if (ry < -500) continue;
            if (Math.hypot(sx - rx, sz - rz) < 0.85 && sy >= ry - 2.2 && sy <= ry + 0.6) {
              hitTargetId = id;
              break;
            }
          }
          if (hitTargetId) break;
        }
        if (hitTargetId) {
          const dmg = b.isFly ? 5 : (b.dmg || 7);
          if (typeof broadcastPacket === 'function') {
            broadcastPacket({ type: 'C30_HitPlayer', target: hitTargetId, dmg: dmg, from: typeof mpMyId !== 'undefined' ? mpMyId : '' });
          }
          bullets.splice(i, 1);
        }
      }
    }
    origRenderWeaponsTdm(vpMatrix);
  };
}

if (typeof explodeRpgAt === 'function') {
  const origExplodeTdm = explodeRpgAt;
  explodeRpgAt = function(ex, ey, ez) {
    if (window.currentGameMode !== 'teamdeathmatch') {
      origExplodeTdm(ex, ey, ez);
      return;
    }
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
    if (Math.hypot(playerPos.x - ex, playerPos.y - ey, playerPos.z - ez) <= 5.0) {
      window.applyLocalPlayerDamage(19, null);
    }
    if (window.myTeam && typeof remotePlayers !== 'undefined' && typeof broadcastPacket === 'function') {
      for (const [id, rp] of remotePlayers) {
        if (rp.isDead) continue;
        const targetTeam = getPlayerTeam(id);
        if (targetTeam && targetTeam === window.myTeam) continue;
        const rx = rp.curX !== undefined ? rp.curX : rp.x;
        const ry = (rp.curY !== undefined ? rp.curY : rp.y) - 0.8;
        const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
        if (ry > -500 && Math.hypot(rx - ex, ry - ey, rz - ez) <= 5.0) {
          broadcastPacket({ type: 'C30_HitPlayer', target: id, dmg: 19, from: typeof mpMyId !== 'undefined' ? mpMyId : '' });
        }
      }
    }
  };
}

if (typeof broadcastLocalPlayerState === 'function') {
  const origBroadcastState = broadcastLocalPlayerState;
  broadcastLocalPlayerState = function() {
    origBroadcastState();
    if (typeof mpConnected !== 'undefined' && mpConnected && typeof broadcastPacket === 'function') {
      broadcastPacket({
        type: 'C32_TeamState',
        team: window.myTeam || '',
        scores: window.teamScores,
        endTime: window.tdmMatchEndTime
      });
    }
  };
}

if (typeof handleIncomingPacket === 'function') {
  const origHandleTdm = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (!pkt || !pkt.type) return;

    if (pkt.type === 'C01_MoveAndLook') {
      if (pkt.team === 'blue' || pkt.team === 'red') {
        window.playerTeamsMap.set(senderId, pkt.team);
      } else if (pkt.team === '') {
        window.playerTeamsMap.delete(senderId);
      }
      if (typeof mpIsHost !== 'undefined' && !mpIsHost && pkt.mode) {
        if (window.currentGameMode !== pkt.mode) {
          window.currentGameMode = pkt.mode;
          window.myTeam = null;
        }
        if (pkt.endTime && pkt.endTime > 0 && (!window.tdmMatchEndTime || Math.abs(window.tdmMatchEndTime - pkt.endTime) > 3000)) {
          window.tdmMatchEndTime = pkt.endTime;
        }
      }
      origHandleTdm(senderId, pkt);
      const rp = typeof remotePlayers !== 'undefined' ? remotePlayers.get(senderId) : null;
      if (rp) rp.team = window.playerTeamsMap.get(senderId) || null;
      return;
    }

    if (pkt.type === 'C00_RequestWorld' && typeof mpIsHost !== 'undefined' && mpIsHost) {
      broadcastPacket({
        type: 'S30_ModeSync',
        target: senderId,
        mode: window.currentGameMode,
        scores: window.teamScores,
        endTime: window.tdmMatchEndTime
      });
    }
    if (pkt.type === 'S30_ModeSync' && !mpIsHost && (!pkt.target || pkt.target === mpMyId)) {
      window.currentGameMode = pkt.mode || 'sandbox';
      window.myTeam = null;
      window.playerHP = 20;
      window.isPlayerDead = false;
      if (pkt.scores) window.teamScores = { blue: pkt.scores.blue || 0, red: pkt.scores.red || 0 };
      if (pkt.endTime) window.tdmMatchEndTime = pkt.endTime;
      updateModeHUD();
      return;
    }
    if (pkt.type === 'C32_TeamState') {
      if (pkt.team === 'blue' || pkt.team === 'red') window.playerTeamsMap.set(senderId, pkt.team);
      else window.playerTeamsMap.delete(senderId);

      const rp = typeof remotePlayers !== 'undefined' ? remotePlayers.get(senderId) : null;
      if (rp) rp.team = window.playerTeamsMap.get(senderId) || null;

      if (typeof mpIsHost !== 'undefined' && !mpIsHost && pkt.endTime && pkt.endTime > 0) {
        window.tdmMatchEndTime = pkt.endTime;
      }
      refreshTdmLists();
      return;
    }
    if (pkt.type === 'C33_TeamScore') {
      if (pkt.team === 'blue' || pkt.team === 'red') {
        window.teamScores[pkt.team] = (window.teamScores[pkt.team] || 0) + (pkt.add || 10);
      }
      updateModeHUD();
      return;
    }
    if (pkt.type === 'S32_TdmRoundReset' && !mpIsHost) {
      window.tdmMatchEndTime = pkt.endTime || (Date.now() + 5 * 60 * 1000);
      startNewTdmRound(true);
      updateModeHUD();
      return;
    }
    if (pkt.type === 'C30_HitPlayer' && pkt.target === mpMyId) {
      window.applyLocalPlayerDamage(pkt.dmg || 2, pkt.from || senderId);
      return;
    }
    origHandleTdm(senderId, pkt);
  };
}

if (typeof update3DNameTags === 'function') {
  const origUpdateTags = update3DNameTags;
  update3DNameTags = function(vpMatrix) {
    origUpdateTags(vpMatrix);
    if (typeof playerTagEls === 'undefined') return;
    for (const [id, tag] of playerTagEls) {
      const t = getPlayerTeam(id);
      if (window.currentGameMode === 'teamdeathmatch' && t) {
        const col = t === 'blue' ? '#3b9eff' : '#ff4747';
        if (tag.style.color !== col) tag.style.color = col;
        const spans = tag.getElementsByTagName('span');
        for (let i = 0; i < spans.length; i++) {
          if (spans[i].style.color !== col) spans[i].style.color = col;
        }
      } else if (tag.style.color !== 'rgb(255, 255, 255)' && tag.style.color !== '#ffffff') {
        tag.style.color = '#ffffff';
      }
    }
  };
}
window.playerScoresMap = new Map(); // id -> number (личные очки игроков)
window.myPersonalScore = 0;
window.playerCoins = Number(localStorage.getItem('pozzi_coins') || 0);
let tdmResultShown = false;

window.addPlayerCoins = function(amount) {
  const add = Math.max(0, Math.floor(Number(amount) || 0));
  window.playerCoins += add;
  try { localStorage.setItem('pozzi_coins', String(window.playerCoins)); } catch (e) {}
};

(function initTdmMatchEndModal() {
  const overlay = document.createElement('div');
  overlay.id = 'tdmMatchEndOverlay';
  overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(255,255,255,0.92);z-index:140;align-items:center;justify-content:center;padding:4vh 4vw;box-sizing:border-box;';

  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;align-items:flex-start;justify-content:center;gap:3vw;width:92vw;max-width:860px;';

  const leftCol = document.createElement('div');
  leftCol.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:1.8vh;';

  const panel = document.createElement('div');
  panel.style.cssText = 'width:100%;height:70vh;min-height:240px;background:rgb(192,192,192);padding:2.2vh 2.5vw;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;';

  const statusTitle = document.createElement('div');
  statusTitle.id = 'tdmEndStatusTitle';
  statusTitle.innerText = 'победа';
  statusTitle.style.cssText = 'color:#000000;font-size:clamp(22px,4.5vmin,36px);line-height:1.1;margin-bottom:1.5vh;';
  panel.appendChild(statusTitle);

  const cols = document.createElement('div');
  cols.style.cssText = 'display:flex;flex:1;width:100%;gap:3vw;overflow-y:auto;';

  const redCol = document.createElement('div');
  redCol.id = 'tdmEndRedList';
  redCol.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:4px;';

  const blueCol = document.createElement('div');
  blueCol.id = 'tdmEndBlueList';
  blueCol.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:4px;';

  cols.appendChild(redCol);
  cols.appendChild(blueCol);
  panel.appendChild(cols);
  leftCol.appendChild(panel);

  const continueBtn = document.createElement('button');
  continueBtn.innerText = 'продолжить';
  continueBtn.style.cssText = 'background:transparent;border:none;color:#000000;font-size:clamp(16px,3.2vmin,24px);padding:4px 8px;cursor:pointer;';
  const onContinue = e => {
    e.preventDefault();
    e.stopPropagation();
    tdmResultShown = false;
    overlay.style.display = 'none';
    startNewTdmRound(false); // false = НЕ сбрасываем команду игрока!
  };
  continueBtn.addEventListener('touchstart', onContinue, { passive: false });
  continueBtn.addEventListener('mousedown', onContinue);
  leftCol.appendChild(continueBtn);

  const exitCross = document.createElement('button');
  exitCross.innerText = '✕';
  exitCross.style.cssText = 'width:12vmin;height:12vmin;min-width:46px;min-height:46px;background:#b81414;color:#ffffff;border:2px solid #7a0909;font-size:clamp(24px,5.5vmin,36px);display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;';
  const onExit = e => {
    e.preventDefault();
    e.stopPropagation();
    tdmResultShown = false;
    window.myTeam = null;
    overlay.style.display = 'none';
    if (typeof exitToMenu === 'function') exitToMenu();
    else {
      const hud = document.getElementById('gameHud');
      const mm = document.getElementById('mainMenu');
      if (hud) hud.style.display = 'none';
      if (mm) mm.style.display = 'block';
    }
  };
  exitCross.addEventListener('touchstart', onExit, { passive: false });
  exitCross.addEventListener('mousedown', onExit);

  wrap.appendChild(leftCol);
  wrap.appendChild(exitCross);
  overlay.appendChild(wrap);
  document.body.appendChild(overlay);
})();

function renderTdmEndLists() {
  const redCol = document.getElementById('tdmEndRedList');
  const blueCol = document.getElementById('tdmEndBlueList');
  if (!redCol || !blueCol) return;

  const nickEl = document.getElementById('nickInput');
  const myNick = (nickEl && nickEl.value.trim()) ? nickEl.value.trim() : 'Игрок';
  const cleanMyNick = typeof stripFormatTags === 'function' ? stripFormatTags(myNick) : myNick;

  const redRows = [];
  const blueRows = [];

  if (window.myTeam === 'red') redRows.push({ nick: cleanMyNick, score: window.myPersonalScore || 0 });
  else if (window.myTeam === 'blue') blueRows.push({ nick: cleanMyNick, score: window.myPersonalScore || 0 });

  if (typeof remotePlayers !== 'undefined') {
    for (const [id, rp] of remotePlayers) {
      const t = getPlayerTeam(id);
      const rpName = typeof stripFormatTags === 'function' ? stripFormatTags(rp.nick || 'Игрок') : (rp.nick || 'Игрок');
      const sc = window.playerScoresMap.get(id) || 0;
      if (t === 'red') redRows.push({ nick: rpName, score: sc });
      else if (t === 'blue') blueRows.push({ nick: rpName, score: sc });
    }
  }

  redRows.sort((a, b) => b.score - a.score);
  blueRows.sort((a, b) => b.score - a.score);

  const makeRowHtml = (item, nickColor) =>
    `<div style="display:flex;align-items:center;gap:10px;font-size:clamp(15px,3vmin,23px);line-height:1.15;">` +
    `<span style="color:${nickColor};">${item.nick}</span>` +
    `<span style="color:#ffffff;text-shadow:1px 1px 1px rgba(0,0,0,0.45);">${item.score}</span>` +
    `</div>`;

  redCol.innerHTML = redRows.map(r => makeRowHtml(r, '#d93025')).join('');
  blueCol.innerHTML = blueRows.map(b => makeRowHtml(b, '#1967d2')).join('');
}
function finishTdmMatchAndShowResults() {
  if (tdmResultShown) return;
  tdmResultShown = true;

  const bluePts = window.teamScores.blue || 0;
  const redPts = window.teamScores.red || 0;

  let outcome = 'ничья';
  let statusBonus = 25;

  if (window.myTeam === 'blue') {
    if (bluePts > redPts) { outcome = 'победа'; statusBonus = 50; }
    else if (bluePts < redPts) { outcome = 'поражение'; statusBonus = 25; }
  } else if (window.myTeam === 'red') {
    if (redPts > bluePts) { outcome = 'победа'; statusBonus = 50; }
    else if (redPts < bluePts) { outcome = 'поражение'; statusBonus = 25; }
  }

  const scoreCoins = Math.floor((window.myPersonalScore || 0) / 10) * 2;
  window.addPlayerCoins(scoreCoins + statusBonus);

  const titleEl = document.getElementById('tdmEndStatusTitle');
  if (titleEl) titleEl.innerText = outcome;

  renderTdmEndLists();

  const dOv = document.getElementById('deathScreenOverlay');
  if (dOv) dOv.style.display = 'none';

  const endOv = document.getElementById('tdmMatchEndOverlay');
  if (endOv) endOv.style.display = 'flex';

  isFiring = false;
  if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }
}

startNewTdmRound = function(resetTeams) {
  tdmResultShown = false;
  window.teamScores = { blue: 0, red: 0 };
  window.myPersonalScore = 0;
  window.playerScoresMap.clear();
  window.tdmMatchEndTime = Date.now() + 5 * 60 * 1000;
  window.isPlayerDead = false;
  window.playerHP = window.playerMaxHP || 20;
  velY = 0;

  if (resetTeams) {
    window.myTeam = null;
    window.playerTeamsMap.clear();
  }

  const endOv = document.getElementById('tdmMatchEndOverlay');
  if (endOv) endOv.style.display = 'none';

  const dOv = document.getElementById('deathScreenOverlay');
  if (dOv) dOv.style.display = 'none';

  const hud = document.getElementById('gameHud');
  if (hud) {
    for (let i = 0; i < hud.children.length; i++) {
      const ch = hud.children.item(i);
      if (ch.id !== 'deathScreenOverlay' && ch.id !== 'quickInvModal') ch.style.visibility = '';
    }
  }

  if (typeof window.teleportToRandomSafeSpot === 'function') {
    window.teleportToRandomSafeSpot(false);
  } else {
    playerPos.x = 0; playerPos.y = 7.65; playerPos.z = 0;
  }

  if (typeof broadcastLocalPlayerState === 'function') broadcastLocalPlayerState();
  if (typeof mpIsHost !== 'undefined' && mpIsHost && typeof broadcastPacket === 'function') {
    broadcastPacket({ type: 'S32_TdmRoundReset', endTime: window.tdmMatchEndTime, keepTeams: !resetTeams });
  }
};

const prevUpdateModeHudEnd = updateModeHUD;
updateModeHUD = function() {
  if (typeof isGameplayActive === 'function' && isGameplayActive() && window.currentGameMode === 'teamdeathmatch') {
    if (window.tdmMatchEndTime > 0 && Date.now() >= window.tdmMatchEndTime && !tdmResultShown) {
      finishTdmMatchAndShowResults();
      return;
    }
    if (tdmResultShown) {
      renderTdmEndLists();
      return;
    }
  }
  prevUpdateModeHudEnd();
};

const prevApplyDmgEnd = window.applyLocalPlayerDamage;
window.applyLocalPlayerDamage = function(dmg, attackerId) {
  const wasAlive = !window.isPlayerDead;
  prevApplyDmgEnd(dmg, attackerId);
  if (wasAlive && window.isPlayerDead && window.currentGameMode === 'teamdeathmatch' && attackerId) {
    const prevSc = window.playerScoresMap.get(attackerId) || 0;
    window.playerScoresMap.set(attackerId, prevSc + 10);
    if (typeof broadcastPacket === 'function') {
      broadcastPacket({ type: 'C34_PlayerScore', targetId: attackerId, add: 10 });
    }
  }
};

if (typeof broadcastPacket === 'function') {
  const prevBcastScore = broadcastPacket;
  broadcastPacket = function(obj) {
    if (obj && obj.type === 'C01_MoveAndLook') {
      obj.pScore = window.myPersonalScore || 0;
    }
    prevBcastScore(obj);
  };
}

if (typeof handleIncomingPacket === 'function') {
  const prevHandleEnd = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (!pkt || !pkt.type) return;

    if (pkt.type === 'C01_MoveAndLook' && typeof pkt.pScore === 'number') {
      const cur = window.playerScoresMap.get(senderId) || 0;
      if (pkt.pScore > cur) window.playerScoresMap.set(senderId, pkt.pScore);
    }

    if (pkt.type === 'C34_PlayerScore') {
      if (pkt.targetId === mpMyId) {
        window.myPersonalScore = (window.myPersonalScore || 0) + (pkt.add || 10);
      } else if (pkt.targetId) {
        const cur = window.playerScoresMap.get(pkt.targetId) || 0;
        window.playerScoresMap.set(pkt.targetId, cur + (pkt.add || 10));
      }
      if (tdmResultShown) renderTdmEndLists();
      return;
    }

    if (pkt.type === 'S32_TdmRoundReset' && !mpIsHost) {
      window.tdmMatchEndTime = pkt.endTime || (Date.now() + 5 * 60 * 1000);
      if (!tdmResultShown) {
        startNewTdmRound(!pkt.keepTeams);
      }
      return;
    }

    prevHandleEnd(senderId, pkt);
  };
}
function getNearestPlayerToEntity(e) {
  let best = null;
  let bestDist = Infinity;

  if (typeof playerPos !== 'undefined' && !window.isPlayerDead) {
    const dHost = Math.hypot(playerPos.x - e.x, playerPos.z - e.z);
    if (dHost < bestDist) {
      bestDist = dHost;
      best = { x: playerPos.x, y: playerPos.y, z: playerPos.z, dist: dHost };
    }
  }

  if (typeof mpConnected !== 'undefined' && mpConnected && typeof remotePlayers !== 'undefined') {
    for (const rp of remotePlayers.values()) {
      if (rp.isDead) continue;
      const rx = rp.curX !== undefined ? rp.curX : rp.x;
      const ry = rp.curY !== undefined ? rp.curY : rp.y;
      const rz = rp.curZ !== undefined ? rp.curZ : rp.z;
      if (ry === undefined || ry < -500) continue;
      const dRp = Math.hypot(rx - e.x, rz - e.z);
      if (dRp < bestDist) {
        bestDist = dRp;
        best = { x: rx, y: ry, z: rz, dist: dRp };
      }
    }
  }

  return best;
}

let lastGlobalMobTime = performance.now();
updateAndRenderEntities = function(vpMatrix) {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastGlobalMobTime) / 1000);
  lastGlobalMobTime = now;

  if (typeof findAimedMob === 'function' && typeof freezeBtn !== 'undefined' && freezeBtn) {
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
  }

  if (typeof entities === 'undefined') return;

  for (let i = 0; i < entities.length; i++) {
    const e = entities.at(i);
    if (!e) continue;
    if (e.y < -20.0) { e.y = 35.0; e.velY = 0; }

    const distToHost = Math.hypot(playerPos.x - e.x, playerPos.z - e.z);

    if (typeof mpConnected !== 'undefined' && mpConnected && typeof mpIsHost !== 'undefined' && !mpIsHost) {
      if (e.netX !== undefined) {
        const smooth = Math.min(1, dt * 10.0);
        e.x += (e.netX - e.x) * smooth;
        e.y += (e.netY - e.y) * smooth;
        e.z += (e.netZ - e.z) * smooth;
        e.bodyYaw = e.netYaw !== undefined ? e.netYaw : e.bodyYaw;
        e.walkAnim += dt * 8.0;
      }
      if (distToHost <= 70.0) {
        renderSingleMobMesh(e, vpMatrix, false);
      }
      continue;
    }

    const nearest = getNearestPlayerToEntity(e);
    if (!nearest || nearest.dist > 80.0) continue;

    if (e.frozen) {
      e.walkAnim = 0;
      e.aiState = 'idle';
      if (distToHost <= 70.0) renderSingleMobMesh(e, vpMatrix, true);
      continue;
    }

    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      if (e.aiState === 'idle') {
        e.aiState = 'walk';
        e.aiTimer = 1.5 + Math.random() * 2.5;
        e.targetYaw = Math.random() * Math.PI * 2;
      } else {
        e.aiState = 'idle';
        e.aiTimer = 1.5 + Math.random() * 3;
        e.headYaw = (Math.random() - 0.5) * 1.4;
        e.headPitch = (Math.random() - 0.5) * 0.5;
      }
    }

    if (nearest.dist < 8.0) {
      let diff = Math.atan2(-(nearest.x - e.x), -(nearest.z - e.z)) - e.bodyYaw
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (e.type === 'custom:pozzimobe') {
        e.bodyYaw += diff * Math.min(1, dt * 3.5);
      } else {
        e.headYaw = Math.max(-0.8, Math.min(0.8, diff));
        e.headPitch = Math.atan2(nearest.y - (e.y + 1.4), nearest.dist) * 0.6;
      }
    } else if (e.aiState === 'walk') {
      e.headYaw *= 0.9;
      e.headPitch *= 0.9;
    }

    const mobH = e.type === 'custom:pozzimobe' ? 1.99 : 1.8;
    const mobStuck = checkMobCollision(e.x, e.y, e.z, 0.6, mobH);

    if (e.aiState === 'walk' || mobStuck) {
      let yawDiff = e.targetYaw - e.bodyYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      e.bodyYaw += yawDiff * Math.min(1, dt * 4.0);
      const dx = -Math.sin(e.bodyYaw) * 2.2 * dt;
      const dz = -Math.cos(e.bodyYaw) * 2.2 * dt;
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
      e.y += dy;
      e.grounded = false;
    } else {
      if (e.velY < 0) e.grounded = true;
      e.velY = 0;
    }
    if (typeof applyEntityHouseStairsPhysics === 'function') applyEntityHouseStairsPhysics(e);

    if (distToHost <= 70.0) {
      renderSingleMobMesh(e, vpMatrix, true, mobStuck);
    }
  }
};

function renderSingleMobMesh(e, vpMatrix, isHostSide, mobStuck) {
  if (e.type === 'custom:pozzimobe') {
    if (typeof pozzimobeMesh === 'undefined' || typeof pozzimobeTex === 'undefined') return;
    const rx = e.x - lastBuildPos.x, ry = e.y - lastBuildPos.y, rz = e.z - lastBuildPos.z;
    const cy = Math.cos(e.bodyYaw), sy = Math.sin(e.bodyYaw);
    drawMesh(pozzimobeMesh, pozzimobeTex, mulMat4(new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, rx,ry,rz,1), vpMatrix));
  } else {
    const swing = isHostSide
      ? ((e.aiState === 'walk' || mobStuck) ? Math.sin(e.walkAnim) * 0.6 : 0)
      : (Math.sin(e.walkAnim) * 0.4);
    const hPitch = isHostSide ? e.headPitch : 0;
    const hYaw = isHostSide ? e.headYaw : 0;
    drawEntityPart(creeperGeo.body, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:0, y:0, z:0}, 0, 0);
    drawEntityPart(creeperGeo.head, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:0, y:18/16, z:0}, hPitch, hYaw);
    drawEntityPart(creeperGeo.legBack, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:-2/16, y:6/16, z:2/16}, swing, 0);
    drawEntityPart(creeperGeo.legBack, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:2/16, y:6/16, z:2/16}, -swing, 0);
    drawEntityPart(creeperGeo.legFront, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:-2/16, y:6/16, z:-2/16}, -swing, 0);
    drawEntityPart(creeperGeo.legFront, ambatukamTex, vpMatrix, e, e.bodyYaw, {x:2/16, y:6/16, z:-2/16}, swing, 0);
  }
}