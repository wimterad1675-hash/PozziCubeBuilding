const eyeTexturesList = [
  { file: 'original.png', tex: noseTex },
  { file: 'schast.png',   tex: loadTexture('schast.png') },
  { file: 'neutral.png',  tex: loadTexture('neutral.png') }
];

const playerSkinsList = [
  { name: 'Поззи',         file: 'pozzi2.png',      model: 'sphere', scale: [1.0, 1.0, 1.0],               tex: playerTex },
  { name: 'Рейхугольник',  file: 'Reichtangle.png', model: 'plane',  scale: [1.0, 1.0, 1.0],               tex: loadTexture('Reichtangle.png') },
  { name: 'піпідастр',     file: 'pipidastr.png',   model: 'sphere', scale: [1.0, 1.0, 1.0],               tex: loadTexture('pipidastr.png') },
  { name: 'Кобяков',       file: 'kobyakov.png',    model: 'sphere', scale: [1.0, 1.0, 1.0],               tex: loadTexture('kobyakov.png') },
  { name: 'эщкерія',       file: 'eshkeria.png',    model: 'sphere', scale: [1.2, 1.12 / 0.92, 1.2],       tex: loadTexture('eshkeria.png') },
  { name: 'Польша',        file: 'poland.png',      model: 'sphere', scale: [0.8, 0.75 / 0.92, 0.8],       tex: loadTexture('poland.png') },
  { name: 'Россия',        file: 'RussiaF.png',     model: 'sphere', scale: [1.8, 1.75 / 0.92, 1.8],       tex: loadTexture('RussiaF.png') },
  { name: 'поззіугольник', file: 'PozziPrime.png',  model: 'plane',  scale: [1.0, 1.0, 1.0],               tex: loadTexture('PozziPrime.png') }
];

let currentEyeIndex = Number(localStorage.getItem('pozzi_eye_index') || 0);
if (currentEyeIndex < 0 || currentEyeIndex >= eyeTexturesList.length) currentEyeIndex = 0;
noseTex = eyeTexturesList[currentEyeIndex].tex;

let currentSkinIndex = Number(localStorage.getItem('pozzi_skin_index') || 0);
if (currentSkinIndex < 0 || currentSkinIndex >= playerSkinsList.length) currentSkinIndex = 0;
playerTex = playerSkinsList[currentSkinIndex].tex;
playerSkinModel = playerSkinsList[currentSkinIndex].model;
if (typeof playerSkinScale !== 'undefined') playerSkinScale = playerSkinsList[currentSkinIndex].scale;

const inGameSkinsBtn = document.createElement('button');
inGameSkinsBtn.innerText = 'скины';
inGameSkinsBtn.style.cssText = 'position:fixed;bottom:2%;right:calc(2% + 14vmin + 2%);width:14vmin;height:14vmin;background:#cc1111;border:2px solid #8a0b0b;border-radius:6px;color:#ffffff;font-size:13px;display:flex;align-items:center;justify-content:center;padding:0;box-sizing:border-box;z-index:25;cursor:pointer;';

const gameHudEl = document.getElementById('gameHud');
if (gameHudEl) gameHudEl.appendChild(inGameSkinsBtn);

const skinModal = document.createElement('div');
skinModal.style.cssText = 'display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:82vw;max-width:560px;height:52vh;min-height:240px;background:rgba(0,0,0,0.5);border:2px solid rgba(255,255,255,0.3);box-sizing:border-box;padding:12px;z-index:70;flex-direction:row;align-items:center;gap:10px;';

const closeSkinBtn = document.createElement('button');
closeSkinBtn.innerText = '✕';
closeSkinBtn.style.cssText = 'position:absolute;top:8px;right:8px;width:34px;height:34px;background:#cc1111;color:#fff;border:1px solid #fff;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5;';
const closeSkinAction = e => { e.preventDefault(); e.stopPropagation(); skinModal.style.display = 'none'; };
closeSkinBtn.addEventListener('touchstart', closeSkinAction, { passive: false });
closeSkinBtn.addEventListener('mousedown', closeSkinAction);
skinModal.appendChild(closeSkinBtn);

const eyeCol = document.createElement('div');
eyeCol.style.cssText = 'display:flex;flex-direction:column;justify-content:center;gap:8px;height:100%;width:32%;flex-shrink:0;';

const eyeSlots = [];
function refreshEyeSelection() {
  for (let i = 0; i < eyeSlots.length; i++) eyeSlots[i].style.border = (i === currentEyeIndex) ? '3px solid #23d116' : '2px solid rgba(255,255,255,0.25)';
}

for (let i = 0; i < eyeTexturesList.length; i++) {
  const item = eyeTexturesList[i], btn = document.createElement('div');
  btn.style.cssText = `height:26%;background-color:transparent;background-image:url('${item.file}');background-size:contain;background-repeat:no-repeat;background-position:center;image-rendering:pixelated;cursor:pointer;box-sizing:border-box;`;
  const selectEye = e => { e.preventDefault(); e.stopPropagation(); currentEyeIndex = i; noseTex = item.tex; localStorage.setItem('pozzi_eye_index', i); refreshEyeSelection(); };
  btn.addEventListener('touchstart', selectEye, { passive: false });
  btn.addEventListener('mousedown', selectEye);
  eyeSlots.push(btn); eyeCol.appendChild(btn);
}

const skinsCol = document.createElement('div');
skinsCol.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px;height:100%;width:66%;padding-right:36px;overflow-y:auto;box-sizing:border-box;touch-action:pan-y;';

const skinSlots = [];
function refreshSkinSelection() {
  for (let i = 0; i < skinSlots.length; i++) skinSlots[i].style.border = (i === currentSkinIndex) ? '3px solid #23d116' : '2px solid rgba(255,255,255,0.25)';
}

for (let i = 0; i < playerSkinsList.length; i++) {
  const sk = playerSkinsList[i], card = document.createElement('div');
  card.style.cssText = `min-height:84px;background-color:rgba(255,255,255,0.08);background-image:url('${sk.file}');background-size:contain;background-repeat:no-repeat;background-position:center;image-rendering:pixelated;display:flex;align-items:flex-end;justify-content:center;padding:3px;font-size:10px;color:#fff;text-shadow:1px 1px 2px #000;cursor:pointer;box-sizing:border-box;`;
  card.innerText = sk.name;
  const selectSkin = e => {
    e.preventDefault(); e.stopPropagation();
    currentSkinIndex = i; playerTex = sk.tex; playerSkinModel = sk.model;
    if (typeof playerSkinScale !== 'undefined') playerSkinScale = sk.scale;
    localStorage.setItem('pozzi_skin_index', i); refreshSkinSelection();
  };
  card.addEventListener('touchstart', selectSkin, { passive: false });
  card.addEventListener('mousedown', selectSkin);
  skinSlots.push(card); skinsCol.appendChild(card);
}

skinModal.appendChild(eyeCol);
skinModal.appendChild(skinsCol);
if (gameHudEl) gameHudEl.appendChild(skinModal);
refreshEyeSelection();
refreshSkinSelection();

const toggleSkinModal = e => { e.preventDefault(); e.stopPropagation(); skinModal.style.display = (skinModal.style.display === 'flex') ? 'none' : 'flex'; };
inGameSkinsBtn.addEventListener('touchstart', toggleSkinModal, { passive: false });
inGameSkinsBtn.addEventListener('mousedown', toggleSkinModal);
// Заполнение вкладок "Кубы 1" (1..16) и "Кубы 2" (17..31) в быстром инвентаре
(function init31BlocksInventory() {
  const tC1 = document.getElementById('tabCubes1'), tC2 = document.getElementById('tabCubes2');
  const tH = document.getElementById('tabHouses'), tW = document.getElementById('tabWeapons');
  const gC1 = document.getElementById('invCubes1Grid'), gC2 = document.getElementById('invCubes2Grid');
  const gH = document.getElementById('invHousesGrid'), gW = document.getElementById('invWeaponsGrid');
  if (!tC1 || !tC2 || !gC1 || !gC2) return;

  function showInvTab(activeTab, activeGrid) {
    [tC1, tC2, tH, tW].forEach(t => t && t.classList.remove('active'));
    [gC1, gC2, gH, gW].forEach(g => { if (g) g.style.display = 'none'; });
    if (activeTab) activeTab.classList.add('active');
    if (activeGrid) activeGrid.style.display = 'grid';
  }

  function fillBlockRange(grid, startIdx, endIdx) {
    grid.innerHTML = '';
    for (let i = startIdx; i < endIdx && i < blockTypes.length; i++) {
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
      grid.appendChild(slot);
    }
  }

  populateQuickInventory = function() {
    fillBlockRange(gC1, 0, 16);   // Вкладка "Кубы 1": 16 блоков (1..16)
    fillBlockRange(gC2, 16, 31);  // Вкладка "Кубы 2": 15 блоков (17..31)
    if (gH) {
      gH.innerHTML = '';
      const hSlot = document.createElement('div');
      hSlot.className = 'inv-slot' + (buildModeCategory === 'houses' ? ' selected' : '');
      hSlot.style.backgroundImage = `url('текстураДома1.png')`; hSlot.innerText = 'Дом';
      hSlot.onclick = () => {
        buildModeCategory = 'houses'; updateSelectorCube(`url('текстураДома1.png')`, 'Дом');
        if (typeof updateWeaponUI === 'function') updateWeaponUI(); quickInvModal.style.display = 'none';
      };
      gH.appendChild(hSlot);
    }
  };

  tC1.onclick = () => { fillBlockRange(gC1, 0, 16); showInvTab(tC1, gC1); };
  tC2.onclick = () => { fillBlockRange(gC2, 16, 31); showInvTab(tC2, gC2); };
  if (tH) tH.onclick = () => showInvTab(tH, gH);
  if (tW) tW.onclick = () => {
    showInvTab(tW, gW);
    if (gW) {
      gW.innerHTML = '';
      const wSlot = document.createElement('div');
      wSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' ? ' selected' : '');
      wSlot.style.backgroundImage = `url('ak47.png')`; wSlot.style.backgroundSize = 'contain'; wSlot.style.backgroundRepeat = 'no-repeat'; wSlot.style.backgroundPosition = 'center'; wSlot.innerText = 'АК-47';
      wSlot.onclick = () => { buildModeCategory = 'weapons'; updateSelectorCube(`url('ak47.png')`, 'АК-47'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
      gW.appendChild(wSlot);
    }
  };
})();

