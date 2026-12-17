// УПРАВЛЕНИЕ КОМНАТОЙ, КАСТОМНЫЕ КОДЫ С БЕЗОПАСНЫМИ ТЕГАМИ И ИНТЕРАКТИВНЫЙ СПИСОК /players
let mpRoomLocked = false;

// Безопасный парсер локального форматирования (разрешены только [color=...] и [size=...], все HTML-теги блокируются)
function renderSafeFormattedHTML(rawStr) {
  let clean = String(rawStr || '').slice(0, 48);
  clean = clean.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  clean = clean.replace(/\[color=(#[0-9a-fA-F]{3,6}|[a-zA-Z]{3,15})\](.*?)\[\/color\]/g, '<span style="color:$1">$2</span>');
  clean = clean.replace(/\[size=(1[0-9]|2[0-4])\](.*?)\[\/size\]/g, '<span style="font-size:$1px">$2</span>');
  return clean;
}

function stripFormatTags(rawStr) {
  return String(rawStr || '').replace(/\[\/?(color|size)[^\]]*\]/g, '').trim();
}

// Замена ввода кода комнаты в меню мультиплеера на текстовый (чтобы можно было писать свой код/текст)
(function upgradeRoomCodeInput() {
  const inputs = document.querySelectorAll('#mainMenu input[type="number"]');
  for (let i = 0; i < inputs.length; i++) {
    inputs[i].type = 'text';
    inputs[i].maxLength = 32;
    inputs[i].placeholder = 'код комнаты или свой текст...';
  }
})();

// Полное отключение сети с сохранением текущего мира в одиночном режиме
function disconnectToSingleplayer() {
  if (typeof leaveMultiplayerRoom === 'function') leaveMultiplayerRoom();
  mpRoomLocked = false;
  alert('сеть отключена. Вы в одиночной игре');
}

// Перехват запроса входа C00_RequestWorld на хосте: если комната закрыта (mpRoomLocked), отказываем во входе
const prevHandleAdmin = handleIncomingPacket;
handleIncomingPacket = function(senderId, pkt) {
  if (pkt && pkt.type === 'C00_RequestWorld' && typeof mpIsHost !== 'undefined' && mpIsHost && mpRoomLocked) {
    broadcastPacket({ type: 'S08_KickOrBan', target: senderId, reason: 'Вход в комнату закрыт владельцем сервера!' });
    return;
  }
  prevHandleAdmin(senderId, pkt);
};

// Переопределяем openRoomChannel, чтобы поддерживать кастомный текст комнаты и сбрасывать замок
const prevOpenRoom = openRoomChannel;
openRoomChannel = function(code, asHost, statusEl, modalEl) {
  mpRoomLocked = false;
  const rawRoom = String(code || '').trim();
  const safeTopicId = stripFormatTags(rawRoom).replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]/g, '_').slice(0, 24) || generateShortCode();
  prevOpenRoom(safeTopicId, asHost, statusEl, modalEl);
  setTimeout(() => {
    if (typeof roomBadge !== 'undefined' && roomBadge) {
      const prefix = asHost ? 'Сервер: ' : 'Комната: ';
      roomBadge.innerHTML = prefix + renderSafeFormattedHTML(rawRoom || safeTopicId) + ' ⚙️';
    }
  }, 260);
};
// Интерактивное окно со списком игроков (/players) + кнопки "Копировать ник", "Кик" и "Бан"
function openPlayersListModal() {
  const old = document.getElementById('pozziPlayersModal');
  if (old) old.remove();

  const box = document.createElement('div');
  box.id = 'pozziPlayersModal';
  box.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:86vw;max-width:440px;max-height:75vh;overflow-y:auto;background:rgba(15,15,20,0.94);border:2px solid #0074cd;border-radius:8px;padding:14px;z-index:130;display:flex;flex-direction:column;gap:8px;color:white;box-sizing:border-box;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-weight:bold;font-size:15px;';
  hdr.innerHTML = '<span>игроки в комнате (' + (remotePlayers.size + 1) + ')</span>';
  const xBtn = document.createElement('button');
  xBtn.innerText = '✕';
  xBtn.style.cssText = 'width:30px;height:30px;background:#cc1111;color:white;border:1px solid white;border-radius:4px;cursor:pointer;';
  xBtn.onclick = () => box.remove();
  hdr.appendChild(xBtn);
  box.appendChild(hdr);

  if (remotePlayers.size === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'color:#aaa;font-size:13px;padding:8px 0;';
    empty.innerText = 'других игроков сейчас нет в сети.';
    box.appendChild(empty);
  } else {
    for (const [id, rp] of remotePlayers) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;background:rgba(255,255,255,0.08);padding:6px 8px;border-radius:5px;font-size:13px;';

      const nameSpan = document.createElement('div');
      nameSpan.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      nameSpan.innerHTML = renderSafeFormattedHTML(rp.nick || 'Игрок') + ' <span style="color:#888;font-size:11px;">(' + id + ')</span>';
      row.appendChild(nameSpan);

      const copyBtn = document.createElement('button');
      copyBtn.innerText = 'копировать';
      copyBtn.style.cssText = 'padding:4px 8px;background:#2b6cb0;color:white;border:1px solid #90cdf4;border-radius:4px;font-size:11px;cursor:pointer;';
      copyBtn.onclick = () => {
        const plainNick = stripFormatTags(rp.nick || id);
        if (navigator.clipboard) navigator.clipboard.writeText(plainNick).catch(() => {});
        else {
          const tmp = document.createElement('textarea'); tmp.value = plainNick;
          document.body.appendChild(tmp); tmp.select(); document.execCommand('copy'); tmp.remove();
        }
        copyBtn.innerText = 'скопировано';
        setTimeout(() => { copyBtn.innerText = 'Копировать'; }, 1200);
      };
      row.appendChild(copyBtn);

      if (typeof mpIsHost !== 'undefined' && mpIsHost) {
        const kickBtn = document.createElement('button');
        kickBtn.innerText = 'кик (выкинуть)';
        kickBtn.style.cssText = 'padding:4px 7px;background:#b7791f;color:white;border:1px solid #f6e05e;border-radius:4px;font-size:11px;cursor:pointer;';
        kickBtn.onclick = () => { runHostAdminCommand('/kick ' + id); box.remove(); };
        row.appendChild(kickBtn);

        const banBtn = document.createElement('button');
        banBtn.innerText = 'бан';
        banBtn.style.cssText = 'padding:4px 7px;background:#c53030;color:white;border:1px solid #feb2b2;border-radius:4px;font-size:11px;cursor:pointer;';
        banBtn.onclick = () => { runHostAdminCommand('/ban ' + id); box.remove(); };
        row.appendChild(banBtn);
      }
      box.appendChild(row);
    }
  }
  document.body.appendChild(box);
}

// Панель управления комнатой по клику на зелёную плашку "Сервер: ... ⚙️" вверху экрана
function openRoomControlPanel() {
  const old = document.getElementById('pozziRoomCtrl');
  if (old) { old.remove(); return; }

  const box = document.createElement('div');
  box.id = 'pozziRoomCtrl';
  box.style.cssText = 'position:fixed;top:12%;left:50%;transform:translateX(-50%);width:84vw;max-width:380px;background:rgba(15,15,20,0.95);border:2px solid #23d116;border-radius:8px;padding:14px;z-index:125;display:flex;flex-direction:column;gap:9px;color:white;box-sizing:border-box;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-weight:bold;font-size:15px;';
  hdr.innerHTML = '<span>Управление комнатой</span>';
  const xBtn = document.createElement('button');
  xBtn.innerText = '✕';
  xBtn.style.cssText = 'width:28px;height:28px;background:#cc1111;color:white;border:1px solid white;border-radius:4px;cursor:pointer;';
  xBtn.onclick = () => box.remove();
  hdr.appendChild(xBtn);
  box.appendChild(hdr);

  const listBtn = document.createElement('button');
  listBtn.innerText = 'список игроков (/players)';
  listBtn.style.cssText = 'height:38px;background:#2b6cb0;color:white;border:1px solid #90cdf4;border-radius:5px;font-weight:bold;cursor:pointer;';
  listBtn.onclick = () => { box.remove(); openPlayersListModal(); };
  box.appendChild(listBtn);

  if (typeof mpIsHost !== 'undefined' && mpIsHost) {
    const lockBtn = document.createElement('button');
    lockBtn.innerText = mpRoomLocked ? 'открыть вход для новых игроков' : '🔒 закрыть вход (сессия только для текущих)';
    lockBtn.style.cssText = 'height:40px;background:' + (mpRoomLocked ? '#2f855a' : '#b7791f') + ';color:white;border:1px solid #f6e05e;border-radius:5px;font-weight:bold;cursor:pointer;';
    lockBtn.onclick = () => {
      mpRoomLocked = !mpRoomLocked;
      box.remove();
      alert(mpRoomLocked ? 'Вход в комнату закрыт! Новые игроки больше не смогут зайти (текущие доигрывают сессию).' : 'вход в комнату снова открыт');
    };
    box.appendChild(lockBtn);
  }

  const singleBtn = document.createElement('button');
  singleBtn.innerText = 'отключить сеть (перейти в одиночный режим))';
  singleBtn.style.cssText = 'height:40px;background:#c53030;color:white;border:1px solid #feb2b2;border-radius:5px;font-weight:bold;cursor:pointer;';
  singleBtn.onclick = () => { box.remove(); disconnectToSingleplayer(); };
  box.appendChild(singleBtn);

  document.body.appendChild(box);
}

if (typeof roomBadge !== 'undefined' && roomBadge) {
  roomBadge.style.cursor = 'pointer';
  roomBadge.onclick = e => { e.stopPropagation(); openRoomControlPanel(); };
}

// Переопределяем /players, чтобы открывалось интерактивное окно вместо обычного alert
if (typeof window.runHostAdminCommand === 'function') {
  const prevAdminCmd = window.runHostAdminCommand;
  window.runHostAdminCommand = function(rawCmd) {
    if (rawCmd.trim() === '/players') { openPlayersListModal(); return true; }
    return prevAdminCmd(rawCmd);
  };
}

// меню сет
setTimeout(() => {
  const savePanel = document.getElementById('savePanel');
  if (!savePanel) return;
  const btns = savePanel.querySelectorAll('button');
  for (let i = 0; i < btns.length; i++) {
    if (btns[i].innerText === 'Сеть') {
      btns[i].onclick = e => {
        e.stopPropagation();
        if (typeof mpConnected !== 'undefined' && mpConnected) { openRoomControlPanel(); return; }
        const custom = prompt('введите свой код комнаты (или оставьте пустым для случайного числа):\nдоступны теги [color=#ff5555]текст[/color] и [size=16]текст[/size]', generateShortCode());
        if (custom === null) return;
        openRoomChannel(custom.trim() || generateShortCode(), true, null, null);
      };
    }
  }
}, 300);
