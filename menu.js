let isMenuOpen = true;
const nickInput = document.getElementById('nickInput');
const savedNick = localStorage.getItem('pozzi_player_nick');
if (savedNick) nickInput.value = savedNick;
nickInput.addEventListener('input', () => localStorage.setItem('pozzi_player_nick', nickInput.value));

const mainMenu = document.getElementById('mainMenu'), gameHud = document.getElementById('gameHud'), singleModal = document.getElementById('singleModal');

function startGameScene() {
  isMenuOpen = false;
  singleModal.style.display = 'none';
  mainMenu.style.display = 'none';
  gameHud.style.display = 'block';
  lastTime = performance.now();
  if (typeof lastEntTime !== 'undefined') lastEntTime = performance.now();
}

function exitToMenu() {
  if (typeof autoSaveWorld === 'function') autoSaveWorld();
  isMenuOpen = true;
  gameHud.style.display = 'none';
  singleModal.style.display = 'none';
  mainMenu.style.display = 'block';
  lastTime = performance.now();
}

document.getElementById('singleplayerBtn').addEventListener('click', () => singleModal.style.display = 'flex');
document.getElementById('closeModalBtn').addEventListener('click', () => singleModal.style.display = 'none');
document.getElementById('createWorldBtn').addEventListener('click', () => { if (typeof resetWorld === 'function') resetWorld(); startGameScene(); });

const loadWorldMenuBtn = document.getElementById('loadWorldMenuBtn'), importFileInput = document.getElementById('importInput');
loadWorldMenuBtn.addEventListener('click', () => importFileInput.click());

const exitMenuBtn = document.getElementById('exitMenuBtn');
if (exitMenuBtn) {
  exitMenuBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); exitToMenu(); }, { passive: false });
  exitMenuBtn.addEventListener('mousedown', e => { e.stopPropagation(); exitToMenu(); });
}

const menuCubeTex = loadTexture('1.png'), menuCubeMesh = createMeshBuffer();
(function initMenuCube() {
  const v = new Array(), ind = new Array();
  function quad(p0, p1, p2, p3, shade) {
    const b = v.length / 6;
    v.push(p0.x,p0.y,p0.z,0,1,shade, p1.x,p1.y,p1.z,1,1,shade, p2.x,p2.y,p2.z,1,0,shade, p3.x,p3.y,p3.z,0,0,shade);
    ind.push(b, b+1, b+2, b, b+2, b+3);
  }
  quad({x:-0.5,y:-0.5,z: 0.5},{x: 0.5,y:-0.5,z: 0.5},{x: 0.5,y: 0.5,z: 0.5},{x:-0.5,y: 0.5,z: 0.5}, 0.95);
  quad({x: 0.5,y:-0.5,z:-0.5},{x:-0.5,y:-0.5,z:-0.5},{x:-0.5,y: 0.5,z:-0.5},{x: 0.5,y: 0.5,z:-0.5}, 0.85);
  quad({x:-0.5,y: 0.5,z: 0.5},{x: 0.5,y: 0.5,z: 0.5},{x: 0.5,y: 0.5,z:-0.5},{x:-0.5,y: 0.5,z:-0.5}, 1.00);
  quad({x:-0.5,y:-0.5,z:-0.5},{x: 0.5,y:-0.5,z:-0.5},{x: 0.5,y:-0.5,z: 0.5},{x:-0.5,y:-0.5,z: 0.5}, 0.60);
  quad({x: 0.5,y:-0.5,z: 0.5},{x: 0.5,y:-0.5,z:-0.5},{x: 0.5,y: 0.5,z:-0.5},{x: 0.5,y: 0.5,z: 0.5}, 0.80);
  quad({x:-0.5,y:-0.5,z:-0.5},{x:-0.5,y:-0.5,z: 0.5},{x:-0.5,y: 0.5,z: 0.5},{x:-0.5,y: 0.5,z:-0.5}, 0.80);
  updateMeshBuffer(menuCubeMesh, v, ind);
})();

let menuAngle = 0;
function renderMenuCube(aspect, dt) {
  menuAngle += (40 * Math.PI / 180) * dt;
  const f = 1.0 / Math.tan(Math.PI / 6), near = 0.1, far = 20.0;
  const proj = new Array(f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,(2*far*near)/(near-far),0);
  const cy = Math.cos(menuAngle), sy = Math.sin(menuAngle), cx = Math.cos(0.45), sx = Math.sin(0.45);
  const rotY = new Array(cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, 0,0,0,1);
  const rotX = new Array(1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,-2.6,1);
  drawMesh(menuCubeMesh, menuCubeTex, mulMat4(mulMat4(rotY, rotX), proj));
}
