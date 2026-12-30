const processedKillIds = new Set();

function sendConfirmedKillScore(killerId, addPts) {
  if (!killerId || typeof broadcastPacket !== 'function') return;
  const killId = 'k_' + (typeof mpMyId !== 'undefined' ? mpMyId : 'x') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const pkt = { type: 'C34_PlayerScore', killId: killId, targetId: killerId, add: addPts || 10 };
  broadcastPacket(pkt);
  setTimeout(() => broadcastPacket(pkt), 120);
  setTimeout(() => broadcastPacket(pkt), 260);
}

const prevApplyDmgReliable = window.applyLocalPlayerDamage;
window.applyLocalPlayerDamage = function(dmg, attackerId) {
  const isDm = (window.currentGameMode === 'deathmatch');
  const isTdm = (window.currentGameMode === 'teamdeathmatch');

  if (!isDm && !isTdm) {
    prevApplyDmgReliable(dmg, attackerId);
    return;
  }

  if (!isGameplayActive() || window.isPlayerDead) return;
  if (isTdm && !window.myTeam) return;
  if (performance.now() < window.spawnInvulnUntil) return;

  window.playerHP = Math.max(0, window.playerHP - dmg);
  updateModeHUD();

  if (window.playerHP <= 0) {
    window.isPlayerDead = true;
    isFiring = false;
    if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }

    // 1. Личные очки убийце (и в PvP, и в TeamFight)
    if (attackerId) {
      if (typeof window.playerScoresMap !== 'undefined') {
        const prevSc = window.playerScoresMap.get(attackerId) || 0;
        window.playerScoresMap.set(attackerId, prevSc + 10);
      }
      sendConfirmedKillScore(attackerId, 10);
    }

    // командный бой
    if (isTdm && window.myTeam) {
      let killerTeam = attackerId && typeof getPlayerTeam === 'function' ? getPlayerTeam(attackerId) : null;
      if (!killerTeam || killerTeam === window.myTeam) {
        killerTeam = (window.myTeam === 'blue') ? 'red' : 'blue';
      }
      window.teamScores[killerTeam] = (window.teamScores[killerTeam] || 0) + 10;
      if (typeof broadcastPacket === 'function') {
        const tPkt = { type: 'C33_TeamScore', killId: 'tk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), team: killerTeam, add: 10 };
        broadcastPacket(tPkt);
        setTimeout(() => broadcastPacket(tPkt), 140);
      }
    }

    updateModeHUD();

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

if (typeof handleIncomingPacket === 'function') {
  const prevHandleReliableScore = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (!pkt || !pkt.type) return;

    if (pkt.type === 'C34_PlayerScore') {
      if (pkt.killId) {
        if (processedKillIds.has(pkt.killId)) return;
        processedKillIds.add(pkt.killId);
      }
      const addVal = pkt.add || 10;
      if (pkt.targetId === mpMyId) {
        window.myPersonalScore = (window.myPersonalScore || 0) + addVal;
      } else if (pkt.targetId && typeof window.playerScoresMap !== 'undefined') {
        const cur = window.playerScoresMap.get(pkt.targetId) || 0;
        window.playerScoresMap.set(pkt.targetId, cur + addVal);
      }

      const bar = document.getElementById('dmBottomCardsBar');
      if (bar) bar.dataset.cache = '';
      if (typeof renderDmBottomCards === 'function') renderDmBottomCards();
      if (typeof renderDmEndModalList === 'function' && dmResultShown) renderDmEndModalList();
      if (typeof renderTdmEndLists === 'function') renderTdmEndLists();
      if (typeof updateModeHUD === 'function') updateModeHUD();
      return;
    }

    if (pkt.type === 'C33_TeamScore') {
      if (pkt.killId) {
        if (processedKillIds.has(pkt.killId)) return;
        processedKillIds.add(pkt.killId);
      }
      if (pkt.team === 'blue' || pkt.team === 'red') {
        window.teamScores[pkt.team] = (window.teamScores[pkt.team] || 0) + (pkt.add || 10);
      }
      if (typeof updateModeHUD === 'function') updateModeHUD();
      return;
    }

    prevHandleReliableScore(senderId, pkt);
  };
}

window.dmMatchEndTime = 0;
let dmResultShown = false;

function isSurvivalLikeMode() {
  return (
    window.currentGameMode === 'freemode' ||
    window.currentGameMode === 'teamdeathmatch' ||
    window.currentGameMode === 'deathmatch'
  );
}

(function injectDmModeCard() {
  const addDmCard = row => {
    if (!row || row.querySelector('[data-mode-btn="deathmatch"]')) return;
    row.style.width = '86vw';
    row.style.left = '2vw';

    const card = document.createElement('div');
    card.dataset.modeBtn = 'deathmatch';
    const active = (window.currentGameMode === 'deathmatch');
    card.style.cssText = 'flex:1;height:100%;background:' + (active ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)') + ';border:2px solid ' + (active ? '#15EE15' : 'rgba(255,255,255,0.65)') + ';border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 6px;box-sizing:border-box;cursor:pointer;';

    const img = document.createElement('img');
    img.src = 'pvp.png';
    img.style.cssText = 'height:58%;max-width:44px;object-fit:contain;image-rendering:pixelated;pointer-events:none;';

    const lbl = document.createElement('div');
    lbl.innerText = 'бой насмерть';
    lbl.style.cssText = 'font-size:clamp(9px,2vmin,12px);line-height:1.05;color:#ffffff;text-shadow:1px 1px 2px #000;text-align:center;pointer-events:none;';

    card.appendChild(img);
    card.appendChild(lbl);

    const pick = e => {
      e.preventDefault();
      e.stopPropagation();
      window.currentGameMode = 'deathmatch';
      window.myTeam = null;
      document.querySelectorAll('[data-mode-btn]').forEach(el => {
        el.style.borderColor = (el.dataset.modeBtn === 'deathmatch') ? '#15EE15' : 'rgba(255,255,255,0.65)';
        el.style.background = (el.dataset.modeBtn === 'deathmatch') ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.28)';
      });
    };
    card.addEventListener('touchstart', pick, { passive: false });
    card.addEventListener('mousedown', pick);
    row.appendChild(card);
  };

  if (typeof createModeSwitcherRow === 'function') {
    const origRowDm = createModeSwitcherRow;
    createModeSwitcherRow = function() {
      const row = origRowDm();
      addDmCard(row);
      return row;
    };
  }
  const existingFree = document.querySelector('[data-mode-btn="freemode"]');
  if (existingFree && existingFree.parentElement) addDmCard(existingFree.parentElement);
})();

if (typeof openRoomControlPanel === 'function') {
  const origCtrlDm = openRoomControlPanel;
  openRoomControlPanel = function() {
    origCtrlDm();
    const box = document.getElementById('pozziRoomCtrl');
    if (box && typeof mpIsHost !== 'undefined' && mpIsHost) {
      const dmBtn = document.createElement('button');
      dmBtn.innerText = '💀 включить Бой насмерть';
      dmBtn.style.cssText = 'height:40px;background:#8a1c1c;color:#fff;border:1px solid #ff9999;border-radius:5px;font-weight:bold;cursor:pointer;';
      dmBtn.onclick = () => {
        window.currentGameMode = 'deathmatch';
        window.myTeam = null;
        startNewDmRound();
        if (typeof broadcastPacket === 'function') {
          broadcastPacket({ type: 'S30_ModeSync', mode: 'deathmatch', endTime: window.dmMatchEndTime });
        }
        box.remove();
      };
      box.insertBefore(dmBtn, box.lastChild);
    }
  };
}

// 3. Интерфейс: верхний таймер, нижние полупрозрачные карточки игроков (Топ-1 слева -> последний справа) и окно итогов
(function initDeathmatchUI() {
  const hud = document.getElementById('gameHud');
  if (!hud) return;

  // Верхний таймер по центру
  const timerBox = document.createElement('div');
  timerBox.id = 'dmTopTimer';
  timerBox.innerText = '05:00';
  timerBox.style.cssText = 'display:none;position:fixed;top:1.5%;left:50%;transform:translateX(-50%);color:#ffffff;font-size:clamp(18px,3.6vmin,26px);font-weight:bold;background:rgba(0,0,0,0.45);padding:2px 12px;border-radius:4px;text-shadow:1px 1px 2px #000;z-index:35;pointer-events:none;';
  hud.appendChild(timerBox);

  // Нижний контейнер карточек игроков (бело-полупрозрачные окна: ник сверху, очки снизу)
  const bottomBoard = document.createElement('div');
  bottomBoard.id = 'dmBottomCardsBar';
  bottomBoard.style.cssText = 'display:none;position:fixed;bottom:2%;left:50%;transform:translateX(-50%);max-width:44vw;overflow-x:auto;align-items:flex-end;justify-content:center;gap:6px;z-index:24;pointer-events:none;';
  hud.appendChild(bottomBoard);

  // Одноплатное финальное окно итогов боя насмерть
  const endOverlay = document.createElement('div');
  endOverlay.id = 'dmMatchEndOverlay';
  endOverlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(255,255,255,0.92);z-index:142;align-items:center;justify-content:center;padding:4vh 4vw;box-sizing:border-box;';

  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;align-items:flex-start;justify-content:center;gap:3vw;width:88vw;max-width:720px;';

  const leftCol = document.createElement('div');
  leftCol.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:1.8vh;';

  const panel = document.createElement('div');
  panel.style.cssText = 'width:100%;height:70vh;min-height:240px;background:rgb(192,192,192);padding:2.2vh 2.5vw;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;';

  const statusTitle = document.createElement('div');
  statusTitle.id = 'dmEndStatusTitle';
  statusTitle.innerText = 'победа';
  statusTitle.style.cssText = 'color:#000000;font-size:clamp(22px,4.5vmin,36px);line-height:1.1;margin-bottom:1.5vh;';
  panel.appendChild(statusTitle);

  const listContainer = document.createElement('div');
  listContainer.id = 'dmEndPlayersList';
  listContainer.style.cssText = 'flex:1;width:100%;display:flex;flex-direction:column;gap:6px;overflow-y:auto;';
  panel.appendChild(listContainer);

  leftCol.appendChild(panel);

  const continueBtn = document.createElement('button');
  continueBtn.innerText = 'продолжить';
  continueBtn.style.cssText = 'background:transparent;border:none;color:#000000;font-size:clamp(16px,3.2vmin,24px);padding:4px 8px;cursor:pointer;';
  const onContinue = e => {
    e.preventDefault();
    e.stopPropagation();
    dmResultShown = false;
    endOverlay.style.display = 'none';
    startNewDmRound();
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
    dmResultShown = false;
    endOverlay.style.display = 'none';
    if (typeof exitToMenu === 'function') exitToMenu();
    else {
      hud.style.display = 'none';
      const mm = document.getElementById('mainMenu');
      if (mm) mm.style.display = 'block';
    }
  };
  exitCross.addEventListener('touchstart', onExit, { passive: false });
  exitCross.addEventListener('mousedown', onExit);

  wrap.appendChild(leftCol);
  wrap.appendChild(exitCross);
  endOverlay.appendChild(wrap);
  document.body.appendChild(endOverlay);
})();
function getSortedDeathmatchPlayers() {
  const nickEl = document.getElementById('nickInput');
  const myNick = (nickEl && nickEl.value.trim()) ? nickEl.value.trim() : 'Игрок';
  const cleanMyNick = typeof stripFormatTags === 'function' ? stripFormatTags(myNick) : myNick;
  const myIdStr = typeof mpMyId !== 'undefined' ? mpMyId : 'local';

  const list = [{
    id: myIdStr,
    nick: cleanMyNick,
    score: window.myPersonalScore || 0,
    isMe: true
  }];

  if (typeof remotePlayers !== 'undefined') {
    for (const [id, rp] of remotePlayers) {
      const rpName = typeof stripFormatTags === 'function' ? stripFormatTags(rp.nick || 'Игрок') : (rp.nick || 'Игрок');
      const sc = (typeof window.playerScoresMap !== 'undefined' ? window.playerScoresMap.get(id) : 0) || 0;
      list.push({ id: id, nick: rpName, score: sc, isMe: false });
    }
  }

  list.sort((a, b) => b.score - a.score);
  return list;
}

function renderDmBottomCards() {
  const bar = document.getElementById('dmBottomCardsBar');
  if (!bar) return;

  const sorted = getSortedDeathmatchPlayers();
  const cacheKey = sorted.map(p => p.id + ':' + p.nick + ':' + p.score).join('|');
  if (bar.dataset.cache === cacheKey) return;
  bar.dataset.cache = cacheKey;

  bar.innerHTML = sorted.map(p => {
    const borderCol = p.isMe ? 'rgba(21,238,21,0.85)' : 'rgba(255,255,255,0.65)';
    return (
      `<div style="min-width:64px;max-width:96px;background:rgba(255,255,255,0.55);border:1.5px solid ${borderCol};border-radius:5px;padding:3px 6px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">` +
      `<div style="width:100%;font-size:clamp(9px,1.9vmin,12px);color:#111111;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.nick}</div>` +
      `<div style="font-size:clamp(12px,2.5vmin,16px);color:#000000;font-weight:bold;line-height:1.15;">${p.score}</div>` +
      `</div>`
    );
  }).join('');
}

function renderDmEndModalList() {
  const box = document.getElementById('dmEndPlayersList');
  if (!box) return;
  const sorted = getSortedDeathmatchPlayers();
  box.innerHTML = sorted.map((p, idx) =>
    `<div style="display:flex;align-items:center;gap:12px;font-size:clamp(16px,3.2vmin,24px);line-height:1.2;">` +
    `<span style="color:#111111;font-weight:bold;">${idx + 1}. ${p.nick}</span>` +
    `<span style="color:#ffffff;text-shadow:1px 1px 1px rgba(0,0,0,0.55);">${p.score}</span>` +
    `</div>`
  ).join('');
}

function finishDmMatchAndShowResults() {
  if (dmResultShown) return;
  dmResultShown = true;

  const sorted = getSortedDeathmatchPlayers();
  const topScore = sorted.length > 0 ? sorted[0].score : 0;
  const myScore = window.myPersonalScore || 0;
  const isWinner = (sorted.length > 0 && myScore >= topScore && (myScore > 0 || sorted.length === 1));

  const statusBonus = isWinner ? 50 : 25;
  const scoreCoins = Math.floor(myScore / 10) * 2;
  if (typeof window.addPlayerCoins === 'function') {
    window.addPlayerCoins(scoreCoins + statusBonus);
  }

  const titleEl = document.getElementById('dmEndStatusTitle');
  if (titleEl) titleEl.innerText = isWinner ? 'победа' : 'поражение';

  renderDmEndModalList();

  const dOv = document.getElementById('deathScreenOverlay');
  if (dOv) dOv.style.display = 'none';

  const endOv = document.getElementById('dmMatchEndOverlay');
  if (endOv) endOv.style.display = 'flex';

  isFiring = false;
  if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }
}

function startNewDmRound() {
  dmResultShown = false;
  window.myPersonalScore = 0;
  if (typeof window.playerScoresMap !== 'undefined') window.playerScoresMap.clear();
  window.dmMatchEndTime = Date.now() + 5 * 60 * 1000;
  window.isPlayerDead = false;
  window.playerHP = window.playerMaxHP || 20;
  window.spawnInvulnUntil = performance.now() + 2500;
  velY = 0;

  const endOv = document.getElementById('dmMatchEndOverlay');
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
    broadcastPacket({ type: 'S35_DmRoundReset', endTime: window.dmMatchEndTime });
  }
}

const prevUpdateModeHudDm = updateModeHUD;
updateModeHUD = function() {
  const activeGame = typeof isGameplayActive === 'function' ? isGameplayActive() : false;
  const isDm = (window.currentGameMode === 'deathmatch');
  const dmTimer = document.getElementById('dmTopTimer');
  const dmCards = document.getElementById('dmBottomCardsBar');
  const dropB = document.getElementById('dropBtn');

  if (!activeGame || !isDm) {
    if (dmTimer && dmTimer.style.display !== 'none') dmTimer.style.display = 'none';
    if (dmCards && dmCards.style.display !== 'none') dmCards.style.display = 'none';
    if (dropB && dropB.style.bottom === '15%') dropB.style.bottom = '2%';
    prevUpdateModeHudDm();
    return;
  }

  if (!window.dmMatchEndTime || window.dmMatchEndTime <= 0) {
    window.dmMatchEndTime = Date.now() + 5 * 60 * 1000;
  }

  if (Date.now() >= window.dmMatchEndTime && !dmResultShown) {
    finishDmMatchAndShowResults();
    return;
  }
  if (dmResultShown) {
    renderDmEndModalList();
    return;
  }

  const selOv = document.getElementById('tdmTeamSelectOverlay');
  const topHud = document.getElementById('tdmTopHud');
  if (selOv && selOv.style.display !== 'none') selOv.style.display = 'none';
  if (topHud && topHud.style.display !== 'none') topHud.style.display = 'none';

  if (dmTimer) {
    if (dmTimer.style.display !== 'block') dmTimer.style.display = 'block';
    const remMs = Math.max(0, window.dmMatchEndTime - Date.now());
    const totalSec = Math.ceil(remMs / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    const timeStr = mins + ':' + secs;
    if (dmTimer.innerText !== timeStr) dmTimer.innerText = timeStr;
  }

  if (dmCards) {
    if (dmCards.style.display !== 'flex') dmCards.style.display = 'flex';
    renderDmBottomCards();
  }

  if (dropB && dropB.style.display === 'flex' && dropB.style.bottom !== '15%') {
    dropB.style.bottom = '15%';
  }

  const hpWrap = document.getElementById('playerHpBarWrap');
  const hpFill = document.getElementById('playerHpBarFill');
  if (hpWrap) {
    const hpDisp = !window.isPlayerDead ? 'block' : 'none';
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
      if (b.style.display !== 'none') b.style.display = 'none';
      if (typeof window.mobsFrozen !== 'undefined') window.mobsFrozen = false;
      if (typeof mobsFrozen !== 'undefined') mobsFrozen = false;
    }
  }
};
if (typeof updateAndRenderWeapons === 'function') {
  const origRenderWeaponsDm = updateAndRenderWeapons;
  updateAndRenderWeapons = function(vpMatrix) {
    if (isGameplayActive() && window.currentGameMode === 'deathmatch' && Array.isArray(bullets) && typeof remotePlayers !== 'undefined') {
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
    origRenderWeaponsDm(vpMatrix);
  };
}

if (typeof explodeRpgAt === 'function') {
  const origExplodeDm = explodeRpgAt;
  explodeRpgAt = function(ex, ey, ez) {
    if (window.currentGameMode !== 'deathmatch') {
      origExplodeDm(ex, ey, ez);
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
    if (typeof remotePlayers !== 'undefined' && typeof broadcastPacket === 'function') {
      for (const [id, rp] of remotePlayers) {
        if (rp.isDead) continue;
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

const prevApplyDmgDm = window.applyLocalPlayerDamage;
window.applyLocalPlayerDamage = function(dmg, attackerId) {
  if (window.currentGameMode !== 'deathmatch') {
    prevApplyDmgDm(dmg, attackerId);
    return;
  }
  if (!isGameplayActive() || window.isPlayerDead) return;
  if (performance.now() < window.spawnInvulnUntil) return;

  window.playerHP = Math.max(0, window.playerHP - dmg);
  updateModeHUD();

  if (window.playerHP <= 0) {
    window.isPlayerDead = true;
    isFiring = false;
    if (typeof joyVec !== 'undefined') { joyVec.x = 0; joyVec.y = 0; }

    if (attackerId && typeof window.playerScoresMap !== 'undefined') {
      const prevSc = window.playerScoresMap.get(attackerId) || 0;
      window.playerScoresMap.set(attackerId, prevSc + 10);
      if (typeof broadcastPacket === 'function') {
        broadcastPacket({ type: 'C34_PlayerScore', targetId: attackerId, add: 10 });
      }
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

//сиххронизация таймера и рестарта по сети
if (typeof broadcastPacket === 'function') {
  const prevBcastDm = broadcastPacket;
  broadcastPacket = function(obj) {
    if (obj && obj.type === 'C01_MoveAndLook' && typeof mpIsHost !== 'undefined' && mpIsHost && window.currentGameMode === 'deathmatch') {
      obj.dmEndTime = window.dmMatchEndTime;
    }
    prevBcastDm(obj);
  };
}

if (typeof handleIncomingPacket === 'function') {
  const prevHandleDm = handleIncomingPacket;
  handleIncomingPacket = function(senderId, pkt) {
    if (!pkt || !pkt.type) return;

    if (pkt.type === 'C01_MoveAndLook' && typeof mpIsHost !== 'undefined' && !mpIsHost && pkt.dmEndTime && pkt.dmEndTime > 0) {
      if (!window.dmMatchEndTime || Math.abs(window.dmMatchEndTime - pkt.dmEndTime) > 3000) {
        window.dmMatchEndTime = pkt.dmEndTime;
      }
    }

    if (pkt.type === 'C00_RequestWorld' && typeof mpIsHost !== 'undefined' && mpIsHost && window.currentGameMode === 'deathmatch') {
      broadcastPacket({
        type: 'S30_ModeSync',
        target: senderId,
        mode: 'deathmatch',
        dmEndTime: window.dmMatchEndTime
      });
    }

    if (pkt.type === 'S30_ModeSync' && !mpIsHost && (!pkt.target || pkt.target === mpMyId) && pkt.mode === 'deathmatch') {
      window.currentGameMode = 'deathmatch';
      window.myTeam = null;
      window.playerHP = 20;
      window.isPlayerDead = false;
      window.dmMatchEndTime = pkt.dmEndTime || (Date.now() + 5 * 60 * 1000);
      updateModeHUD();
      return;
    }

    if (pkt.type === 'S35_DmRoundReset' && !mpIsHost) {
      window.dmMatchEndTime = pkt.endTime || (Date.now() + 5 * 60 * 1000);
      if (!dmResultShown) startNewDmRound();
      return;
    }

    prevHandleDm(senderId, pkt);
  };
}

if (typeof startGameScene === 'function') {
  const prevStartDm = startGameScene;
  startGameScene = function() {
    if (window.currentGameMode === 'deathmatch') {
      window.myTeam = null;
      dmResultShown = false;
      if (!window.dmMatchEndTime || window.dmMatchEndTime <= Date.now()) {
        window.dmMatchEndTime = Date.now() + 5 * 60 * 1000;
      }
    }
    prevStartDm();
  };
}
function getModeMonitorLabel(rawMode) {
  if (rawMode === 'teamdeathmatch') return 'TeamFight';
  if (rawMode === 'freemode') return 'Freemode';
  if (rawMode === 'deathmatch') return 'PvP';
  return 'Песочница';
}

function getPresetIconFile(rawPreset) {
  if (rawPreset === 'muhosrancsk') return 'muhosransk1.png';
  if (rawPreset === 'muhosrancsk_snow') return 'muhosransk2.png';
  return 'flat256.png';
}

buildLobbyLine = function(isClosing) {
  const code = typeof mpRoomCode !== 'undefined' ? String(mpRoomCode) : '';
  const preset = typeof activeWorldPreset !== 'undefined' ? activeWorldPreset : 'default';
  const count = (isClosing || !isServerPublic) ? 0 : ((typeof remotePlayers !== 'undefined' ? remotePlayers.size : 0) + 1);
  const mode = typeof window.currentGameMode !== 'undefined' ? window.currentGameMode : 'sandbox';
  return code + '|' + preset + '|' + count + '|' + Date.now() + '|' + mode;
};

if (typeof ensureLobbyChannel === 'function') {
  const origEnsureLobby = ensureLobbyChannel;
  ensureLobbyChannel = function(onReady) {
    origEnsureLobby(onReady);
    if (lobbySocket && !lobbySocket._hasModeParser) {
      lobbySocket._hasModeParser = true;
      lobbySocket.onmessage = ev => {
        const buf = new Uint8Array(ev.data);
        let cursor = 0;
        while (cursor < buf.length) {
          const pktType = buf[cursor] & 0xF0;
          let idx = cursor + 1, mult = 1, remLen = 0;
          while (idx < buf.length) {
            const b = buf[idx++];
            remLen += (b & 127) * mult;
            mult *= 128;
            if ((b & 128) === 0) break;
          }
          const pktEnd = idx + remLen;
          if (pktType === 0x30 && pktEnd <= buf.length) {
            const tLen = (buf[idx] << 8) | buf[idx + 1];
            const line = new TextDecoder().decode(buf.slice(idx + 2 + tLen, pktEnd));
            const parts = line.split('|');
            if (parts.length >= 4 && parts.at(0)) {
              const code = parts.at(0), cnt = Number(parts.at(2));
              const modeStr = parts.length >= 5 && parts.at(4) ? parts.at(4) : 'sandbox';
              if (cnt <= 0) liveServersMap.delete(code);
              else liveServersMap.set(code, { code: code, preset: parts.at(1), players: cnt, seenAt: Date.now(), mode: modeStr });
            }
          }
          cursor = pktEnd;
        }
      };
    }
  };
}

setInterval(() => {
  const monScreen = document.getElementById('pozziMonitorScreen');
  if (!monScreen || monScreen.style.display === 'none') return;

  const now = Date.now();
  for (const [code, srv] of liveServersMap) {
    if (now - srv.seenAt > 8500) liveServersMap.delete(code);
  }

  const rowsWrap = monScreen.querySelector('div');
  if (!rowsWrap) return;
  const rows = rowsWrap.children;
  const list = Array.from(liveServersMap.values());
  const maxPage = Math.max(0, Math.ceil(list.length / 10) - 1);
  if (typeof monPage !== 'undefined' && monPage > maxPage) monPage = maxPage;
  const pageIdx = typeof monPage !== 'undefined' ? monPage : 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows.item(i);
    const srv = list.at(pageIdx * 10 + i);
    if (srv) {
      const titleHtml = typeof renderSafeFormattedHTML === 'function' ? renderSafeFormattedHTML(srv.code) : srv.code;
      const iconFile = getPresetIconFile(srv.preset);
      const mapName = typeof getPresetDisplayName === 'function' ? getPresetDisplayName(srv.preset) : srv.preset;
      const modeLabel = getModeMonitorLabel(srv.mode);

      const newHtml =
        `<span style="min-width:16%;max-width:24%;overflow:hidden;text-overflow:ellipsis;">${titleHtml}</span>` +
        `<span style="display:inline-flex;align-items:center;gap:6px;max-width:34%;overflow:hidden;text-overflow:ellipsis;">` +
          `<img src="${iconFile}" style="width:22px;height:22px;object-fit:cover;border:1px solid #666;border-radius:2px;flex-shrink:0;" onerror="this.style.display='none'">` +
          `<span>${mapName}</span>` +
        `</span>` +
        `<span style="color:#1b4f9c;font-weight:bold;">${modeLabel}</span>` +
        `<span>Игроков: ${srv.players}</span>`;

      if (r.innerHTML !== newHtml) {
        r.innerHTML = newHtml;
        r.onclick = e => {
          e.stopPropagation();
          monScreen.style.display = 'none';
          if (typeof openRoomChannel === 'function') openRoomChannel(srv.code, false, null, null);
        };
      }
    } else if (r.innerHTML !== '') {
      r.innerHTML = '';
      r.onclick = null;
    }
  }
}, 250);