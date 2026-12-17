const DEFAULT_SKY_RGB = new Array(0, 116, 205);
const MUHOSRANCSK_SKY_RGB = new Array(179, 179, 203);
let worldSkyRGB = new Array(0, 116, 205);
let customSkyApplied = false;

const rawGlClearColor = gl.clearColor.bind(gl);
gl.clearColor = function(r, g, b, a) {
  if (typeof isMenuOpen !== 'undefined' && isMenuOpen) {
    rawGlClearColor(179 / 255, 179 / 255, 203 / 255, 1.0);
    return;
  }
  if (!customSkyApplied && typeof activeWorldPreset !== 'undefined' && (activeWorldPreset === 'muhosrancsk' || activeWorldPreset === 'muhosrancsk_snow')) {
    rawGlClearColor(179 / 255, 179 / 255, 203 / 255, 1.0);
    return;
  }
  rawGlClearColor(worldSkyRGB.at(0) / 255, worldSkyRGB.at(1) / 255, worldSkyRGB.at(2) / 255, 1.0);
};

function setSkyRGB(r, g, b, isCustom) {
  const cr = Math.max(0, Math.min(255, Math.round(Number(r) || 0)));
  const cg = Math.max(0, Math.min(255, Math.round(Number(g) || 0)));
  const cb = Math.max(0, Math.min(255, Math.round(Number(b) || 0)));
  worldSkyRGB = new Array(cr, cg, cb);
  customSkyApplied = !!isCustom;
  if (typeof autoSaveWorld === 'function') autoSaveWorld();
}

if (typeof startMuhosrancskPreset === 'function') {
  const prevStartMuho = startMuhosrancskPreset;
  startMuhosrancskPreset = function(isSnow) {
    prevStartMuho(isSnow);
    setSkyRGB(179, 179, 203, false);
  };
}

if (typeof resetWorld === 'function') {
  const prevResetSky = resetWorld;
  resetWorld = function() {
    prevResetSky();
    setSkyRGB(0, 116, 205, false);
  };
}

if (typeof serializeWorldToJavaFormat === 'function') {
  const prevSerialize = serializeWorldToJavaFormat;
  serializeWorldToJavaFormat = function() {
    const obj = prevSerialize();
    if (obj && obj.Data) {
      obj.Data.SkyColor = worldSkyRGB.slice();
      obj.Data.CustomSky = customSkyApplied;
      obj.Data.Preset = typeof activeWorldPreset !== 'undefined' ? activeWorldPreset : 'default';
    }
    return obj;
  };
}

if (typeof loadWorldFromJavaFormat === 'function') {
  const prevLoad = loadWorldFromJavaFormat;
  loadWorldFromJavaFormat = function(jsonObj) {
    const ok = prevLoad(jsonObj);
    if (ok && jsonObj && jsonObj.Data) {
      if (typeof activeWorldPreset !== 'undefined') activeWorldPreset = jsonObj.Data.Preset || 'default';
      if (Array.isArray(jsonObj.Data.SkyColor) && jsonObj.Data.SkyColor.length >= 3) {
        setSkyRGB(jsonObj.Data.SkyColor.at(0), jsonObj.Data.SkyColor.at(1), jsonObj.Data.SkyColor.at(2), !!jsonObj.Data.CustomSky);
      } else {
        setSkyRGB(0, 116, 205, false);
      }
    }
    return ok;
  };
}

(function initCommandsUI() {
  const hud = document.getElementById('gameHud');
  if (!hud) return;

  const cmdBtn = document.createElement('button');
  cmdBtn.id = 'cmdBtn';
  cmdBtn.innerText = 'команды';
  cmdBtn.style.cssText = 'position:fixed;top:2%;left:calc(2% + 50px + 2%);width:8vmin;height:8vmin;min-width:44px;min-height:44px;background:#0074cd;border:2px solid #88ccff;border-radius:6px;color:white;font-size:clamp(8px,1.8vmin,11px);display:flex;align-items:center;justify-content:center;text-align:center;padding:2px;box-sizing:border-box;z-index:26;cursor:pointer;';
  hud.appendChild(cmdBtn);

  const cmdModal = document.createElement('div');
  cmdModal.style.cssText = 'display:none;position:fixed;top:16%;left:50%;transform:translateX(-50%);width:82vw;max-width:420px;background:rgba(0,0,0,0.85);border:2px solid #0074cd;border-radius:8px;padding:12px;z-index:110;flex-direction:column;gap:8px;box-sizing:border-box;';

  const titleRow = document.createElement('div');
  titleRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;color:white;font-size:13px;';
  titleRow.innerHTML = '<span>Команда (<b>/sky R G B</b>, <b>/players</b>, <b>/kick</b>, <b>/ban</b>)</span>';

  const closeBtn = document.createElement('button');
  closeBtn.innerText = '✕';
  closeBtn.style.cssText = 'background:#cc1111;color:white;border:1px solid white;width:30px;height:30px;border-radius:4px;cursor:pointer;';
  const closeModal = e => { e.preventDefault(); e.stopPropagation(); cmdModal.style.display = 'none'; };
  closeBtn.addEventListener('touchstart', closeModal, { passive: false });
  closeBtn.addEventListener('mousedown', closeModal);
  titleRow.appendChild(closeBtn);

  const inputRow = document.createElement('div');
  inputRow.style.cssText = 'display:flex;gap:6px;';

  const cmdInput = document.createElement('input');
  cmdInput.type = 'text';
  cmdInput.placeholder = '/sky 179 179 203';
  cmdInput.style.cssText = 'flex:1;height:38px;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.4);border-radius:4px;color:white;padding:0 8px;font-size:14px;outline:none;';
  cmdInput.addEventListener('touchstart', e => e.stopPropagation());
  cmdInput.addEventListener('mousedown', e => e.stopPropagation());

  const runBtn = document.createElement('button');
  runBtn.innerText = 'ОК';
  runBtn.style.cssText = 'width:58px;height:38px;background:#0074cd;color:white;border:1px solid #88ccff;border-radius:4px;font-weight:bold;cursor:pointer;';

  function executeCommand(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const raw = cmdInput.value.trim();
    if (!raw) return;

    if (typeof window.runHostAdminCommand === 'function' && window.runHostAdminCommand(raw)) {
      cmdInput.value = '';
      cmdModal.style.display = 'none';
      return;
    }

    const parts = raw.split(/\s+/);
        if (parts.at(0) === '/sky' && typeof mpConnected !== 'undefined' && mpConnected && typeof mpIsHost !== 'undefined' && !mpIsHost) {
      alert('Менять цвет неба (/sky) может только владелец сервера!');
      return;
    }
if (parts.at(0) === '/sky' && parts.length >= 4) {
      const r = Number(parts.at(1)), g = Number(parts.at(2)), b = Number(parts.at(3));
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        setSkyRGB(r, g, b, true);
        cmdInput.value = '';
        cmdModal.style.display = 'none';
        return;
      }
    }
    alert('Доступные команды:\n/sky R G B (например /sky 179 179 203)\n/players\n/kick Ник\n/ban Ник');
  }

  runBtn.addEventListener('touchstart', executeCommand, { passive: false });
  runBtn.addEventListener('mousedown', executeCommand);
  cmdInput.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') executeCommand(e); };

  inputRow.appendChild(cmdInput);
  inputRow.appendChild(runBtn);
  cmdModal.appendChild(titleRow);
  cmdModal.appendChild(inputRow);
  hud.appendChild(cmdModal);

  const toggleCmd = e => {
    e.preventDefault(); e.stopPropagation();
    const open = cmdModal.style.display === 'flex';
    cmdModal.style.display = open ? 'none' : 'flex';
    if (!open) setTimeout(() => cmdInput.focus(), 50);
  };
  cmdBtn.addEventListener('touchstart', toggleCmd, { passive: false });
  cmdBtn.addEventListener('mousedown', toggleCmd);
})();

