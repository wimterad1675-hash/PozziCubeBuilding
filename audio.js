const soundCache = new Map();

function getAudioBuffer(file) {
  if (!soundCache.has(file)) {
    const a = new Audio(file);
    a.preload = 'auto';
    soundCache.set(file, a);
  }
  return soundCache.get(file).cloneNode();
}

// 1. Простой 2D-звук (для кнопок меню, перезарядки и событий игрока)
function playSound2D(file, volume = 1.0) {
  try {
    const snd = getAudioBuffer(file);
    snd.volume = Math.max(0, Math.min(1, volume));
    snd.play().catch(() => {});
  } catch (e) {}
}

// 2. 3D-звук с затуханием громкости по расстоянию до координат (x, y, z)
function playSound3D(file, x, y, z, maxDist = 35.0, baseVolume = 1.0) {
  const dist = Math.hypot(playerPos.x - x, playerPos.y - y, playerPos.z - z);
  if (dist >= maxDist) return;
  // Плавное затухание громкости от 1.0 (в упор) до 0.0 (на границе maxDist)
  const factor = Math.pow(1.0 - (dist / maxDist), 1.5);
  playSound2D(file, baseVolume * factor);
}

// Автоматическая привязка звуков к уже готовым действиям (выстрел, блоки, мобы)
(function bindGameSounds() {
  if (typeof fireAk47Bullet === 'function') {
    const prevFire = fireAk47Bullet;
    fireAk47Bullet = function() {
      const prevAmmo = akAmmo;
      prevFire();
      if (akAmmo < prevAmmo) playSound2D('ak47_shoot.ogg', 0.85);
    };
  }

  if (typeof setBlock === 'function') {
    const prevSetBlock = setBlock;
    setBlock = function(x, y, z, id) {
      prevSetBlock(x, y, z, id);
      playSound3D(id === 0 ? 'block_break.ogg' : 'block_place.ogg', x, y, z, 20.0, 0.7);
    };
  }

  if (typeof spawnAmbatukam === 'function') {
    const prevSpawnAmba = spawnAmbatukam;
    spawnAmbatukam = function(x, y, z) {
      prevSpawnAmba(x, y, z);
      playSound3D('ambatukam.ogg', x, y, z, 40.0, 0.9);
    };
  }
})();
