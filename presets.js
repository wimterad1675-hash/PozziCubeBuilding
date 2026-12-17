const SNOW_BLOCK_ID = 18;
const DIRT_BLOCK_ID = 13;
let activeWorldPreset = 'default';

getBlock = function(x, y, z) {
  if (activeWorldPreset === 'muhosrancsk' || activeWorldPreset === 'muhosrancsk_snow') {
    if (worldEdits.size > 0) {
      const edited = worldEdits.get(`${x},${y},${z}`);
      if (edited !== undefined) return edited;
    }
    if (x >= -HALF && x < HALF && z >= -HALF && z < HALF) {
      if (y === 3) return activeWorldPreset === 'muhosrancsk_snow' ? SNOW_BLOCK_ID : DIRT_BLOCK_ID;
      if (y === 2 || y === 1) return DIRT_BLOCK_ID;
      if (y === 0) return 3;
    }
    return 0;
  }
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
};

const MUHOSRANCSK_HOUSES = new Array(
  new Array(-66, 4, -82, -15), new Array(-34, 4, -86, 0),   new Array(-2, 4, -82, 15),
  new Array(-66, 4, -48, 165), new Array(-34, 4, -52, 180), new Array(-2, 4, -48, 195),
  new Array(-66, 4, -6, 0),    new Array(-34, 4, -6, 0),    new Array(-2, 4, -6, 0),
  new Array(-66, 4, 70, 180),  new Array(-34, 4, 70, 180),  new Array(-2, 4, 70, 180),
  new Array(-92, 4, 12, -90),  new Array(-92, 4, 32, -90),  new Array(-92, 4, 52, -90),
  new Array(24, 4, 12, 90),    new Array(24, 4, 32, 90),    new Array(24, 4, 52, 90),
  new Array(86, 4, -40, -15),  new Array(80, 4, -8, 165)
);

const MUHOSRANCSK_MOBS = new Array(
  new Array(-34, 4, 28), new Array(-48, 4, 38), new Array(8, 4, 24),
  new Array(72, 4, -24), new Array(-68, 4, 24)
);

function startMuhosrancskPreset(isSnow) {
  activeWorldPreset = isSnow ? 'muhosrancsk_snow' : 'muhosrancsk';
  worldEdits.clear();
  if (typeof rotatedBlocks !== 'undefined') rotatedBlocks.length = 0;
  if (typeof droppedItems !== 'undefined') droppedItems.length = 0;
  if (typeof vehicles !== 'undefined') { vehicles.length = 0; seatedVehicle = null; }

  if (isSnow) {
    for (let bx = -HALF; bx < HALF; bx++) {
      for (let bz = -HALF; bz < HALF; bz++) {
        worldEdits.set(`${bx},3,${bz}`, SNOW_BLOCK_ID);
      }
    }
  }

  for (let bx = -74; bx <= 14; bx++) {
    for (let bz = -30; bz <= -24; bz++) worldEdits.set(`${bx},3,${bz}`, 17);
  }

  if (typeof rotatedBlocks !== 'undefined') {
    const roadAng = -15 * Math.PI / 180;
    const cosA = Math.cos(-roadAng), sinA = Math.sin(-roadAng);
    for (let step = 0; step <= 86; step++) {
      for (let lane = -3; lane <= 3; lane += 1.0) {
        const wx = 15 + step * cosA - lane * sinA;
        const wz = -27 + step * sinA + lane * cosA;
        worldEdits.set(`${Math.round(wx)},3,${Math.round(wz)}`, 0);
        rotatedBlocks.push({ x: wx, y: 3.02, z: wz, id: 17, rotY: roadAng });
      }
    }
    lastRotBuildPos = { x: Infinity, y: Infinity, z: Infinity };
    rotMeshDirty = true;
  }

  if (typeof placedHouses !== 'undefined') {
    placedHouses.length = 0;
    for (let i = 0; i < MUHOSRANCSK_HOUSES.length; i++) {
      const h = MUHOSRANCSK_HOUSES.at(i);
      const rad = (h.at(3) || 0) * Math.PI / 180;
      placedHouses.push({ x: h.at(0), y: h.at(1), z: h.at(2), rotY: rad, partsAlive: new Array(true,true,true,true,true,true,true,true) });
    }
  }

  if (typeof entities !== 'undefined') {
    entities.length = 0;
    for (let i = 0; i < MUHOSRANCSK_MOBS.length; i++) {
      const m = MUHOSRANCSK_MOBS.at(i);
      spawnAmbatukam(m.at(0), m.at(1), m.at(2));
    }
  }

  playerPos.x = -34; playerPos.y = 5.65; playerPos.z = -27;
  yaw = -1.57; pitch = -0.12; velY = 0;
  lastBuildPos = { x: Infinity, y: Infinity, z: Infinity };
  needRebuild = true;
  if (typeof rebuildWorldMesh === 'function') rebuildWorldMesh();

  if (typeof setSkyRGB === 'function') setSkyRGB(179, 179, 203, false);
  if (typeof startGameScene === 'function') startGameScene();
}

if (typeof resetWorld === 'function') {
  const prevResetWorld = resetWorld;
  resetWorld = function() { activeWorldPreset = 'default'; prevResetWorld(); };
}

(function initMapSelectScreen() {
  const mainMenu = document.getElementById('mainMenu');
  const singleModal = document.getElementById('singleModal');
  const createWorldBtn = document.getElementById('createWorldBtn');
  if (!mainMenu || !createWorldBtn) return;

  const mapScreen = document.createElement('div');
  mapScreen.style.cssText = 'display:none;position:fixed;inset:0;background:#b3b3cb;z-index:95;padding:4vh 4vw;box-sizing:border-box;flex-direction:row;align-items:center;justify-content:space-between;';

  const closeMapBtn = document.createElement('button');
  closeMapBtn.innerText = '✕';
  closeMapBtn.style.cssText = 'position:fixed;top:4vh;right:4vw;width:12vmin;height:12vmin;min-width:44px;min-height:44px;background:#1eb814;color:#ffffff;border:2px solid #0e6b08;font-size:clamp(22px,5vmin,34px);font-weight:bold;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:96;';
  const closeMaps = e => { e.preventDefault(); e.stopPropagation(); mapScreen.style.display = 'none'; };
  closeMapBtn.addEventListener('touchstart', closeMaps, { passive: false });
  closeMapBtn.addEventListener('mousedown', closeMaps);
  mapScreen.appendChild(closeMapBtn);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(2, 1fr);grid-template-rows:repeat(2, 1fr);gap:2.5vh 2vw;width:68vw;height:74vh;margin-left:2vw;';

  const maps = new Array(
    { name: 'плоский мир 256', icon: 'flat256.png', fallbackBg: '#0074cd', border: '3px solid #1eb814', run: () => { if (typeof resetWorld === 'function') resetWorld(); if (typeof startGameScene === 'function') startGameScene(); } },
    { name: 'мухосранск', icon: 'muhosransk1.png', fallbackBg: '#6e5f58', border: '2px solid #444', run: () => startMuhosrancskPreset(false) },
    { name: 'снежный мухосранск', icon: 'muhosransk2.png', fallbackBg: '#e8eef5', border: '2px solid #444', run: () => startMuhosrancskPreset(true) },
    { name: '•', icon: '', fallbackBg: 'rgba(0,0,0,0.25)', border: '2px dashed rgba(255,255,255,0.4)', run: null }
  );

  for (let i = 0; i < maps.length; i++) {
    const m = maps.at(i);
    const card = document.createElement('div');
    card.style.cssText = `position:relative;width:100%;height:100%;background-color:${m.fallbackBg};border:${m.border};box-sizing:border-box;overflow:hidden;cursor:${m.run ? 'pointer' : 'default'};display:flex;align-items:flex-end;justify-content:center;`;
    if (m.icon) {
      const img = document.createElement('img');
      img.src = m.icon;
      img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';
      img.onerror = () => { img.style.display = 'none'; };
      card.appendChild(img);
    }
    const label = document.createElement('div');
    label.innerText = m.name;
    label.style.cssText = 'position:relative;z-index:2;width:100%;background:rgba(0,0,0,0.45);color:#fff;font-size:clamp(10px,2.2vmin,14px);text-align:center;padding:3px 0;text-shadow:1px 1px 2px #000;';
    card.appendChild(label);
    if (m.run) {
      const launchMap = e => { e.preventDefault(); e.stopPropagation(); mapScreen.style.display = 'none'; if (singleModal) singleModal.style.display = 'none'; m.run(); };
      card.addEventListener('touchstart', launchMap, { passive: false });
      card.addEventListener('mousedown', launchMap);
    }
    grid.appendChild(card);
  }

  mapScreen.appendChild(grid);
  mainMenu.appendChild(mapScreen);

  const openMapSelect = e => { e.preventDefault(); e.stopImmediatePropagation(); if (singleModal) singleModal.style.display = 'none'; mapScreen.style.display = 'flex'; };
  createWorldBtn.addEventListener('touchstart', openMapSelect, { capture: true, passive: false });
  createWorldBtn.addEventListener('mousedown', openMapSelect, { capture: true });
})();

