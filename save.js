const STORAGE_KEY = 'pozzi_cube_java_world_v1';

function serializeWorldToJavaFormat() {
  const chunks = {};
  if (typeof worldEdits !== 'undefined') {
    for (const [key, id] of worldEdits) {
      const parts = key.split(',');
      const bx = Number(parts.at(0)), by = Number(parts.at(1)), bz = Number(parts.at(2));
      const chunkX = Math.floor(bx / 16), chunkZ = Math.floor(bz / 16);
      const chunkKey = `${chunkX},${chunkZ}`;
      if (!chunks[chunkKey]) chunks[chunkKey] = { xPos: chunkX, zPos: chunkZ, Sections: new Array() };
      const lx = ((bx % 16) + 16) % 16, lz = ((bz % 16) + 16) % 16;
      chunks[chunkKey].Sections.push(new Array(lx, by, lz, id));
    }
  }

  const savedEntities = new Array();
  if (typeof entities !== 'undefined') {
    for (let i = 0; i < entities.length; i++) {
      const e = entities.at(i);
      savedEntities.push({ id: e.type, Pos: new Array(Number(e.x.toFixed(2)), Number(e.y.toFixed(2)), Number(e.z.toFixed(2))), Rotation: new Array(Number(e.bodyYaw.toFixed(3)), 0) });
    }
  }

  const savedHouses = new Array();
  if (typeof placedHouses !== 'undefined') {
    for (let i = 0; i < placedHouses.length; i++) {
      const h = placedHouses.at(i);
      savedHouses.push({ x: h.x, y: h.y, z: h.z, rotY: h.rotY || 0, partsAlive: h.partsAlive.slice() });
    }
  }

  const savedRotZones = (typeof packRotatedZonesForSave === 'function') ? packRotatedZonesForSave() : new Array();

  return {
    Data: {
      version: 1, LevelName: 'Pozzi Cube World', LastPlayed: Date.now(),
      Player: { Pos: new Array(Number(playerPos.x.toFixed(2)), Number(playerPos.y.toFixed(2)), Number(playerPos.z.toFixed(2))), Rotation: new Array(Number(yaw.toFixed(3)), Number(pitch.toFixed(3))), SelectedItemSlot: typeof currentBlockIndex !== 'undefined' ? currentBlockIndex : 0 },
      Level: { Chunks: chunks }, Entities: savedEntities, Houses: savedHouses, RotatedZones: savedRotZones
    }
  };
}

function loadWorldFromJavaFormat(jsonObj) {
  if (!jsonObj || !jsonObj.Data) return false;
  const data = jsonObj.Data;
  if (typeof worldEdits !== 'undefined') {
    worldEdits.clear();
    const chunks = (data.Level && data.Level.Chunks) ? data.Level.Chunks : {};
    for (const chunkKey of Object.keys(chunks)) {
      const chunk = chunks[chunkKey], baseX = chunk.xPos * 16, baseZ = chunk.zPos * 16, sections = chunk.Sections || new Array();
      for (let i = 0; i < sections.length; i++) {
        const sec = sections.at(i);
        worldEdits.set(`${baseX + sec.at(0)},${sec.at(1)},${baseZ + sec.at(2)}`, sec.at(3));
      }
    }
  }
  if (data.Player && data.Player.Pos) { playerPos.x = data.Player.Pos.at(0); playerPos.y = data.Player.Pos.at(1); playerPos.z = data.Player.Pos.at(2); velY = 0; }
  if (data.Player && data.Player.Rotation) { yaw = data.Player.Rotation.at(0); pitch = data.Player.Rotation.at(1); }
  if (typeof entities !== 'undefined' && Array.isArray(data.Entities)) {
    entities.length = 0;
    for (let i = 0; i < data.Entities.length; i++) {
      const ent = data.Entities.at(i);
      if (ent.id === 'custom:ambatukam' && ent.Pos) {
        spawnAmbatukam(ent.Pos.at(0), ent.Pos.at(1), ent.Pos.at(2));
        if (ent.Rotation) entities.at(entities.length - 1).bodyYaw = ent.Rotation.at(0);
      }
    }
  }
  if (typeof placedHouses !== 'undefined') {
    placedHouses.length = 0;
    if (Array.isArray(data.Houses)) {
      for (let i = 0; i < data.Houses.length; i++) {
        const h = data.Houses.at(i);
        placedHouses.push({ x: h.x, y: h.y, z: h.z, rotY: h.rotY || 0, partsAlive: Array.isArray(h.partsAlive) ? h.partsAlive.slice() : new Array(true,true,true,true,true,true,true,true) });
      }
    }
  }
  if (typeof unpackRotatedZonesFromSave === 'function') {
    unpackRotatedZonesFromSave(data.RotatedZones || new Array());
  }
 let lastRotBuildPos = { x: Infinity, y: Infinity, z: Infinity }; needRebuild = true;
  return true;
}

function autoSaveWorld() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeWorldToJavaFormat())); } catch (e) {} }
setInterval(autoSaveWorld, 3000);
window.addEventListener('beforeunload', autoSaveWorld);
try { const savedStr = localStorage.getItem(STORAGE_KEY); if (savedStr) loadWorldFromJavaFormat(JSON.parse(savedStr)); } catch (e) {}

const exportBtn = document.getElementById('exportBtn');
function exportWorldFile() {
  const blob = new Blob(new Array(JSON.stringify(serializeWorldToJavaFormat(), null, 2)), { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'pozzi_world.pozzic'; a.click(); URL.revokeObjectURL(url);
}
if (exportBtn) {
  exportBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); exportWorldFile(); }, { passive: false });
  exportBtn.addEventListener('mousedown', e => { e.stopPropagation(); exportWorldFile(); });
}

const importInput = document.getElementById('importInput');
if (importInput) {
  importInput.addEventListener('change', e => {
    const file = e.target.files.item(0); if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        if (loadWorldFromJavaFormat(JSON.parse(ev.target.result))) { autoSaveWorld(); if (typeof startGameScene === 'function') startGameScene(); }
        else alert('Неверный формат файла .pozzic!');
      } catch (err) { alert('Ошибка чтения файла мира!'); }
    };
    reader.readAsText(file); importInput.value = '';
  });
}

function resetWorld() {
  localStorage.removeItem(STORAGE_KEY);
  if (typeof worldEdits !== 'undefined') worldEdits.clear();
  if (typeof placedHouses !== 'undefined') placedHouses.length = 0;
  if (typeof rotatedBlocks !== 'undefined') { rotatedBlocks.length = 0; rotMeshDirty = true; }
  if (typeof entities !== 'undefined') { entities.length = 0; spawnAmbatukam(0, 6.0, -4); }
  playerPos.x = 0; playerPos.y = 7.65; playerPos.z = 0; yaw = 0; pitch = -0.35; velY = 0;
  lastBuildPos = { x: 999999, y: 999999, z: 999999 }; needRebuild = true;
}

