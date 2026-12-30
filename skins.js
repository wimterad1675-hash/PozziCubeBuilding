const eyeTexturesList = [
  { file: 'original.png', tex: noseTex },
  { file: 'schast.png',   tex: loadTexture('schast.png') },
  { file: 'neutral.png',  tex: loadTexture('neutral.png') }, // <-- ВОТ ЭТА ЗАПЯТАЯ
  { file: 'glad.png',     tex: loadTexture('glad.png') },
  { file: 'angry.png',    tex: loadTexture('angry.png') },
  { file: '1a.png',        tex: loadTexture('1a.png') },
  { file: '2a.png',        tex: loadTexture('2a.png') }
];

const playerSkinsList = [
  { name: 'Поззи',         file: 'pozzi2.png',      model: 'sphere', scale: [1.0, 1.0, 1.0],               tex: playerTex },
  { name: 'Рейхугольник',  file: 'Reichtangle.png', model: 'plane',  scale: [1.25, 1.25, 1.0],             tex: loadTexture('Reichtangle.png') },
  { name: 'піпідастр',     file: 'pipidastr.png',   model: 'sphere', scale: [1.0, 1.0, 1.0],               tex: loadTexture('pipidastr.png') },
  { name: 'Кобяков',       file: 'kobyakov.png',    model: 'sphere', scale: [1.0, 1.0, 1.0],               tex: loadTexture('kobyakov.png') },
  { name: 'эщкерія',       file: 'eshkeria.png',    model: 'sphere', scale: [1.2, 1.12 / 0.92, 1.2],       tex: loadTexture('eshkeria.png') },
  { name: 'Польша',        file: 'poland.png',      model: 'sphere', scale: [0.8, 0.75 / 0.92, 0.8],       tex: loadTexture('poland.png') },
  { name: 'Россия',        file: 'RussiaF.png',     model: 'sphere', scale: [1.8, 1.75 / 0.92, 1.8],       tex: loadTexture('RussiaF.png') },
  { name: 'поззіугольник', file: 'PozziPrime.png', model: 'plane', scale: [1.25, 1.25, 1.0], tex: loadTexture('PozziPrime.png') }, // <-- ВОТ ЭТА ЗАПЯТАЯ
  {
    name: 'афганістан 1',
    file: 'afghanistanR.png',
    model: 'sphere',
    scale: [1.2, 1.1, 1.2],
    tex: loadTexture('afghanistanR.png')
  }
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
      slot.innerText = bt.name || bt.id;
      slot.onclick = () => {
        buildModeCategory = 'cubes'; currentBlockIndex = i;
        updateSelectorCube(bt.preview || `url('${bt.file}')`, bt.name || bt.id);
        if (typeof updateWeaponUI === 'function') updateWeaponUI();
        quickInvModal.style.display = 'none';
      };
      grid.appendChild(slot);
    }
  }

  populateQuickInventory = function() {
    fillBlockRange(gC1, 0, 16);   // вкладка кубы 1
    fillBlockRange(gC2, 16, 32);  // вкладка кубы 2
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
  tC2.onclick = () => { fillBlockRange(gC2, 16, 32); showInvTab(tC2, gC2); };
    if (tW) tW.onclick = () => {
    showInvTab(tW, gW);
    if (gW) {
      gW.innerHTML = '';
      const wSlot = document.createElement('div');
      wSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' && (typeof activeToolMode === 'undefined' || activeToolMode === 'ak47') ? ' selected' : '');
      wSlot.style.backgroundImage = `url('ak47.png')`; wSlot.style.backgroundSize = 'contain'; wSlot.style.backgroundRepeat = 'no-repeat'; wSlot.style.backgroundPosition = 'center'; wSlot.innerText = 'АК-47';
      wSlot.onclick = () => { if (typeof activeToolMode !== 'undefined') activeToolMode = 'ak47'; buildModeCategory = 'weapons'; updateSelectorCube(`url('ak47.png')`, 'АК-47'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
      gW.appendChild(wSlot);
      const rSlot = document.createElement('div');
      rSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' && typeof activeToolMode !== 'undefined' && activeToolMode === 'rpg7' ? ' selected' : '');
      rSlot.style.backgroundImage = `url('rpg7.png')`; rSlot.style.backgroundSize = 'contain'; rSlot.style.backgroundRepeat = 'no-repeat'; rSlot.style.backgroundPosition = 'center'; rSlot.innerText = 'РПГ-7';
      rSlot.onclick = () => { if (typeof activeToolMode !== 'undefined') activeToolMode = 'rpg7'; buildModeCategory = 'weapons'; updateSelectorCube(`url('rpg7.png')`, 'РПГ-7'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
      gW.appendChild(rSlot);
      const aSlot = document.createElement('div');
      aSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' && typeof activeToolMode !== 'undefined' && activeToolMode === 'awp' ? ' selected' : '');
      aSlot.style.backgroundImage = `url('awp.png')`; aSlot.style.backgroundSize = 'contain'; aSlot.style.backgroundRepeat = 'no-repeat'; aSlot.style.backgroundPosition = 'center'; aSlot.innerText = 'АВП';
      aSlot.onclick = () => { if (typeof activeToolMode !== 'undefined') activeToolMode = 'awp'; buildModeCategory = 'weapons'; updateSelectorCube(`url('awp.png')`, 'АВП'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
      gW.appendChild(aSlot);
      const uSlot = document.createElement('div');
      uSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' && typeof activeToolMode !== 'undefined' && activeToolMode === 'aks74u' ? ' selected' : '');
      uSlot.style.backgroundImage = `url('aks74u.png')`; uSlot.style.backgroundSize = 'contain'; uSlot.style.backgroundRepeat = 'no-repeat'; uSlot.style.backgroundPosition = 'center'; uSlot.innerText = 'АКС-74У';
      uSlot.onclick = () => { if (typeof activeToolMode !== 'undefined') activeToolMode = 'aks74u'; buildModeCategory = 'weapons'; updateSelectorCube(`url('aks74u.png')`, 'АКС-74У'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
      gW.appendChild(uSlot);

      const mSlot = document.createElement('div');
      mSlot.className = 'inv-slot' + (buildModeCategory === 'weapons' && typeof activeToolMode !== 'undefined' && activeToolMode === 'muha' ? ' selected' : '');
      mSlot.style.backgroundImage = `url('muhoartel.png')`; mSlot.style.backgroundSize = 'contain'; mSlot.style.backgroundRepeat = 'no-repeat'; mSlot.style.backgroundPosition = 'center'; mSlot.innerText = 'Муховая арт.';
      mSlot.onclick = () => { if (typeof activeToolMode !== 'undefined') activeToolMode = 'muha'; buildModeCategory = 'weapons'; updateSelectorCube(`url('muhoartel.png')`, 'Муховая арт.'); quickInvModal.style.display = 'none'; updateWeaponUI(); };
      gW.appendChild(mSlot);
    }
  };
})();
const invertedEyesCache = {};

function getEyeTextureForSkin(skinObj, eyeIdx) {
  const safeEyeIdx = (eyeIdx >= 0 && eyeIdx < eyeTexturesList.length) ? eyeIdx : 0;
  const eyeItem = eyeTexturesList[safeEyeIdx] || eyeTexturesList[0];
  if (!eyeItem) return noseTex;

  const isReichtangle = skinObj && (skinObj.name === 'Рейхугольник' || skinObj.file === 'Reichtangle.png');
  const needInvert = isReichtangle && (eyeItem.file === 'glad.png' || eyeItem.file === '1a.png');
  if (!needInvert) return eyeItem.tex;

  if (invertedEyesCache[eyeItem.file]) return invertedEyesCache[eyeItem.file];

  const invTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, invTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const cvs = document.createElement('canvas');
    cvs.width = img.width || 64;
    cvs.height = img.height || 64;
    const ctx = cvs.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, cvs.width, cvs.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0) {
        d[i] = 255 - d[i];
        d[i + 1] = 255 - d[i + 1];
        d[i + 2] = 255 - d[i + 2];
      }
    }
    ctx.putImageData(imgData, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, invTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  img.src = eyeItem.file;

  invertedEyesCache[eyeItem.file] = invTex;
  return invTex;
}
(function hookReichtangleEyesInvert() {
  if (typeof drawMesh !== 'function') return;
  const origDrawMesh = drawMesh;
  let lastWasReichtangle = false;

  drawMesh = function(buf, tex, vpMatrix) {
    const reichSkin = Array.isArray(playerSkinsList)
      ? playerSkinsList.find(s => s && (s.name === 'Рейхугольник' || s.file === 'Reichtangle.png'))
      : null;

    if (reichSkin && tex === reichSkin.tex) {
      lastWasReichtangle = true;
    } else if (
      lastWasReichtangle &&
      typeof playerNoseMesh !== 'undefined' &&
      typeof playerPlaneEyesMesh !== 'undefined' &&
      (buf === playerNoseMesh || buf === playerPlaneEyesMesh)
    ) {
      const eyeIdx = Array.isArray(eyeTexturesList) ? eyeTexturesList.findIndex(e => e && e.tex === tex) : -1;
      if (eyeIdx !== -1 && typeof getEyeTextureForSkin === 'function') {
        tex = getEyeTextureForSkin(reichSkin, eyeIdx);
      }
      lastWasReichtangle = false;
    } else {
      lastWasReichtangle = false;
    }

    return origDrawMesh(buf, tex, vpMatrix);
  };
})();