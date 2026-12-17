const WebSocket = require('ws');
const PORT = process.env.PORT || 25565;
const wss = new WebSocket.Server({ port: PORT });

// Истинное состояние мира на сервере (как в Minecraft Java Server)
const serverWorld = {
  preset: process.argv[2] || 'muhosrancsk', // Можно передать при запуске: node server.js muhosrancsk_snow
  skyRGB:,
  customSky: false,
  edits: {},        // "x,y,z": blockId
  brokenHouses: {}, // "houseIdx,partIdx": true
  players: {}       // id -> { id, nick, x, y, z, yaw, pitch, skinIdx, eyeIdx, weapon }
};

if (serverWorld.preset === 'default') serverWorld.skyRGB =;

let nextPlayerId = 1;

function broadcast(dataObj, excludeWs = null) {
  const raw = JSON.stringify(dataObj);
  wss.clients.forEach(client => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(raw);
    }
  });
}

wss.on('connection', ws => {
  const pid = String(nextPlayerId++);
  ws.playerId = pid;

  // Пакет S01_JoinGame: отправляем новому игроку весь текущий мир, разрушения и всех игроков
  ws.send(JSON.stringify({
    type: 'S01_Welcome',
    yourId: pid,
    world: serverWorld
  }));

  ws.on('message', msg => {
    let pkt;
    try { pkt = JSON.parse(msg); } catch (e) { return; }

    if (pkt.type === 'C01_MoveAndLook') {
      serverWorld.players[pid] = {
        id: pid,
        nick: String(pkt.nick || ('Игрок_' + pid)).slice(0, 16),
        x: pkt.x, y: pkt.y, z: pkt.z,
        yaw: pkt.yaw, pitch: pkt.pitch,
        skinIdx: pkt.skinIdx || 0,
        eyeIdx: pkt.eyeIdx || 0,
        weapon: !!pkt.weapon
      };
      broadcast({ type: 'S02_PlayerMove', player: serverWorld.players[pid] }, ws);
    }
    else if (pkt.type === 'C02_BlockChange') {
      const key = `${pkt.x},${pkt.y},${pkt.z}`;
      serverWorld.edits[key] = pkt.id;
      broadcast({ type: 'S03_BlockChange', x: pkt.x, y: pkt.y, z: pkt.z, id: pkt.id }, ws);
    }
    else if (pkt.type === 'C03_HouseDamage') {
      serverWorld.brokenHouses[`${pkt.h},${pkt.p}`] = true;
      broadcast({ type: 'S04_HouseDamage', h: pkt.h, p: pkt.p }, ws);
    }
    else if (pkt.type === 'C04_SkyChange') {
      serverWorld.skyRGB = pkt.rgb;
      serverWorld.customSky = true;
      broadcast({ type: 'S05_SkyChange', rgb: pkt.rgb }, ws);
    }
    else if (pkt.type === 'C05_Shoot') {
      broadcast({ type: 'S06_Shoot', from: pid, x: pkt.x, y: pkt.y, z: pkt.z, vx: pkt.vx, vy: pkt.vy, vz: pkt.vz }, ws);
    }
  });

  ws.on('close', () => {
    delete serverWorld.players[pid];
    broadcast({ type: 'S07_PlayerLeave', id: pid });
  });
});

console.log(`Pozzi Cube: Server запущен на порту ${PORT} (карта: ${serverWorld.preset})`);
