const GLOBAL_AD_URL = [
  'https:/',
  'gist' + '.githubusercontent.com',
  'wimterad1675-hash',
  '18071782ee2a1883e26a3caee47df1f7',
  'raw',
  'ad.json'
].join('/');

window.gameSettings = {
  volume: Number(localStorage.getItem('pozzi_master_vol') ?? 1.0),
  lang: localStorage.getItem('pozzi_lang') || 'ru'
};

window.activeServerAd = {
  active: false,
  title: 'Поззи Куб 2.0 Alpha',
  text: 'Зови друзей в мультиплеер!',
  img: '',
  url: '',
  dur: 15
};

(function fetchOwnerAdConfig() {
  if (!GLOBAL_AD_URL || GLOBAL_AD_URL.includes('никнейм')) return;
  fetch(GLOBAL_AD_URL + '?nocache=' + Date.now())
    .then(r => r.json())
    .then(data => {
      if (data && typeof data === 'object') {
        window.activeServerAd.active = !!data.active;
        window.activeServerAd.title = String(data.title || '').slice(0, 42);
        window.activeServerAd.text = String(data.text || '').slice(0, 80);
        window.activeServerAd.img = String(data.img || '');
        window.activeServerAd.url = String(data.url || '');
        window.activeServerAd.dur = Math.max(10, Math.min(30, Number(data.dur) || 15));
      }
    })
    .catch(() => {});
})();

if (typeof playSound2D === 'function') {
  const origPlay2D = playSound2D;
  playSound2D = function(file, volume = 1.0) {
    const master = Math.max(0, Math.min(1, Number(window.gameSettings.volume) || 0));
    if (master <= 0.001) return;
    origPlay2D(file, volume * master);
  };
}

function createMenuWindow(titleText, widthCss) {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:160;align-items:center;justify-content:center;padding:3vh 4vw;box-sizing:border-box;';

  const box = document.createElement('div');
  box.style.cssText = `width:${widthCss || '86vw'};max-width:440px;max-height:84vh;overflow-y:auto;background:rgb(192,192,192);border:2px solid #000;padding:14px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;color:#000;`;

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:bold;border-bottom:1px solid #666;padding-bottom:6px;';
  hdr.innerHTML = `<span>${titleText}</span>`;

  const closeB = document.createElement('button');
  closeB.innerText = '✕';
  closeB.style.cssText = 'width:32px;height:32px;background:#cc1111;color:#fff;border:1px solid #000;font-size:18px;cursor:pointer;';
  closeB.onclick = e => { e.stopPropagation(); overlay.style.display = 'none'; };
  hdr.appendChild(closeB);

  box.appendChild(hdr);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  return { overlay, box };
}

(function initButtonsAndSettings() {
  const mainMenu = document.getElementById('mainMenu');
  if (!mainMenu) return;

  const oldWimterBtn = document.getElementById('wimterAccountMenuBtn');
  if (oldWimterBtn) oldWimterBtn.remove();

  const accBtn = document.createElement('button');
  accBtn.id = 'accountsStubBtn';
  accBtn.className = 'menu-bottom-btn';
  accBtn.innerText = 'аккаунты\n(не работает)';
  accBtn.style.cssText = 'left: calc(2% + 30vw + 4%); background: #239b16; color: #ffffff; cursor: default;';
  accBtn.onclick = e => { e.preventDefault(); e.stopPropagation(); };
  mainMenu.appendChild(accBtn);

  const settingsBtn = document.createElement('button');
  settingsBtn.id = 'settingsMenuBtn';
  settingsBtn.className = 'menu-bottom-btn';
  settingsBtn.innerText = 'настройки';
  settingsBtn.style.cssText = 'left: 2%; bottom: calc(3% + 8vh + 2%);';
  mainMenu.appendChild(settingsBtn);

  const setWin = createMenuWindow('Настройки', '82vw');
  const box = setWin.box;

  const volLabel = document.createElement('div');
  volLabel.style.cssText = 'font-size:13px;font-weight:bold;';
  volLabel.innerText = `Громкость звука: ${Math.round(window.gameSettings.volume * 100)}%`;

  const volSlider = document.createElement('input');
  volSlider.type = 'range';
  volSlider.min = '0';
  volSlider.max = '100';
  volSlider.value = String(Math.round(window.gameSettings.volume * 100));
  volSlider.style.cssText = 'width:100%;height:28px;cursor:pointer;touch-action:auto;';
  volSlider.oninput = () => {
    const v = Number(volSlider.value) / 100;
    window.gameSettings.volume = v;
    volLabel.innerText = `Громкость звука: ${volSlider.value}%`;
    try { localStorage.setItem('pozzi_master_vol', String(v)); } catch (e) {}
  };

  const langLabel = document.createElement('div');
  langLabel.style.cssText = 'font-size:13px;font-weight:bold;margin-top:6px;';
  langLabel.innerText = 'Язык игры (локализация):';

  const langSelect = document.createElement('select');
  langSelect.style.cssText = 'width:100%;height:36px;background:#fff;color:#000;border:1px solid #000;padding:0 8px;font-size:14px;touch-action:auto;';
  langSelect.innerHTML =
    '<option value="ru">Русский (основной)</option>' +
    '<option value="en" disabled>English (в следующих версиях)</option>' +
    '<option value="ps" disabled>پښتو / Пушту (в следующих версиях)</option>';
  langSelect.value = 'ru';

  box.appendChild(volLabel);
  box.appendChild(volSlider);
  box.appendChild(langLabel);
  box.appendChild(langSelect);

  settingsBtn.onclick = e => { e.stopPropagation(); setWin.overlay.style.display = 'flex'; };
})();
(function initCleanAdToolModal() {
  const mainMenu = document.getElementById('mainMenu');
  if (!mainMenu) return;

  const oldBtn = document.getElementById('adToolMenuBtn');
  if (oldBtn) oldBtn.remove();

  const adBtn = document.createElement('button');
  adBtn.id = 'adToolMenuBtn';
  adBtn.className = 'menu-bottom-btn';
  adBtn.innerText = 'Ad tool';
  adBtn.style.cssText = 'left: calc(2% + 45vw + 6%);';
  mainMenu.appendChild(adBtn);

  const overlay = document.createElement('div');
  overlay.id = 'adToolFullOverlay';
  overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:165;padding:3vh 4vw;box-sizing:border-box;flex-direction:column;color:#ffffff;';

  const closeBtn = document.createElement('button');
  closeBtn.innerText = '✕';
  closeBtn.style.cssText = 'position:fixed;top:2.5vh;right:3vw;width:11vmin;height:11vmin;min-width:44px;min-height:44px;background:#b81414;color:#ffffff;border:2px solid #7a0909;font-size:clamp(22px,5vmin,32px);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:166;';
  closeBtn.onclick = e => { e.stopPropagation(); overlay.style.display = 'none'; };
  overlay.appendChild(closeBtn);

  const scrollWrap = document.createElement('div');
  scrollWrap.style.cssText = 'width:86vw;max-width:740px;height:100%;margin:0 auto;overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding-right:10px;box-sizing:border-box;';

  const title = document.createElement('div');
  title.style.cssText = 'font-size:clamp(18px,3.8vmin,26px);font-weight:bold;color:#90cdf4;border-bottom:1px solid rgba(255,255,255,0.25);padding-bottom:6px;';
  title.innerText = 'Ad tool — заказ рекламы в Поззи Куб';
  scrollWrap.appendChild(title);

  const rulesBox = document.createElement('div');
  rulesBox.style.cssText = 'background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.25);border-radius:6px;padding:10px 12px;font-size:clamp(11px,2.2vmin,14px);line-height:1.4;color:#e8e8e8;';
  rulesBox.innerHTML =
    '<div style="font-weight:bold;color:#ffeb7a;margin-bottom:4px;">Условия размещения и возврата:</div>' +
    '<div>• <b>Базовый тариф:</b> 1 секунда показа баннера на 100 пользователей стоит <b>0.20 ₽</b>.</div>' +
    '<div>• <b>Гарантия возврата:</b> реклама может быть отменена в любой момент с возвратом средств за непоказанную часть (например, из 100 ₽ при показе половины возвращается 50 ₽).</div>' +
    '<div style="font-weight:bold;color:#ff8866;margin-top:6px;margin-bottom:4px;">Правила модерации (строго запрещено):</div>' +
    '<div>1. Реалистичная порнография (фото/видео из реальной жизни или высокодетализированные 3D-модели).</div>' +
    '<div>2. Любая ультрапропаганда, экстремизм и призывы к вражде.</div>';
  scrollWrap.appendChild(rulesBox);

  const formBox = document.createElement('div');
  formBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.2);border-radius:6px;padding:10px 12px;';

  const inpStyle = 'width:100%;height:36px;background:rgba(0,0,0,0.55);color:#fff;border:1px solid #888;border-radius:4px;padding:0 10px;font-size:13px;box-sizing:border-box;touch-action:auto;user-select:text;';
  const mkField = (lbl, el) => {
    const w = document.createElement('div');
    w.style.cssText = 'display:flex;flex-direction:column;gap:3px;';
    w.innerHTML = `<div style="font-size:12px;color:#bde0fe;font-weight:bold;">${lbl}</div>`;
    w.appendChild(el);
    return w;
  };

  const titleInp = document.createElement('input');
  titleInp.type = 'text'; titleInp.maxLength = 42; titleInp.style.cssText = inpStyle;
  titleInp.placeholder = 'Заголовок баннера';

  const textInp = document.createElement('input');
  textInp.type = 'text'; textInp.maxLength = 80; textInp.style.cssText = inpStyle;
  textInp.placeholder = 'Текст объявления';

  const imgInp = document.createElement('input');
  imgInp.type = 'text'; imgInp.style.cssText = inpStyle;
  imgInp.placeholder = 'Ссылка на картинку https://... (необязательно)';

  const urlInp = document.createElement('input');
  urlInp.type = 'text'; urlInp.style.cssText = inpStyle;
  urlInp.placeholder = 'Ссылка перехода https://... (необязательно)';

  const durInp = document.createElement('input');
  durInp.type = 'number'; durInp.min = '10'; durInp.max = '30'; durInp.style.cssText = inpStyle;
  durInp.value = '15';

  const agreeRow = document.createElement('label');
  agreeRow.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:12px;color:#fff;cursor:pointer;margin-top:2px;';
  const agreeChk = document.createElement('input');
  agreeChk.type = 'checkbox';
  agreeChk.style.cssText = 'width:18px;height:18px;cursor:pointer;';
  agreeRow.appendChild(agreeChk);
  agreeRow.appendChild(document.createTextNode('Принимаю соглашение, правила модерации и условия возврата'));

  const sendOrderBtn = document.createElement('button');
  sendOrderBtn.innerText = 'Отправить предложение на рекламу';
  sendOrderBtn.style.cssText = 'height:42px;background:#2b6cb0;color:#fff;border:1px solid #90cdf4;border-radius:5px;font-size:14px;font-weight:bold;cursor:pointer;';
  sendOrderBtn.onclick = e => {
    e.stopPropagation();
    if (!agreeChk.checked) { alert('Сначала примите соглашение и правила размещения!'); return; }
    if (!titleInp.value.trim()) { alert('Укажите заголовок баннера!'); return; }

    const dur = Math.max(10, Math.min(30, Number(durInp.value) || 15));
    const cost = (dur * 0.05).toFixed(2);

    fetch('https://formsubmit.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: `Заявка на рекламу Поззи Куб (${cost} ₽ / 100 показов)`,
        Заголовок: titleInp.value.trim(),
        Текст: textInp.value.trim() || 'нет',
        Картинка: imgInp.value.trim() || 'нет',
        Ссылка: urlInp.value.trim() || 'нет',
        Длительность_сек: dur,
        Расчёт_стоимости: cost + ' ₽ за 100 показов'
      })
    }).catch(() => {});

    alert('Предложение отправлено автору (pozzicubead@gmail.com)!');
    overlay.style.display = 'none';
  };

  formBox.appendChild(mkField('Заголовок баннера:', titleInp));
  formBox.appendChild(mkField('Текст баннера:', textInp));
  formBox.appendChild(mkField('Картинка баннера (URL):', imgInp));
  formBox.appendChild(mkField('Ссылка перехода (URL):', urlInp));
  formBox.appendChild(mkField('Длительность показа (10–30 сек):', durInp));
  formBox.appendChild(agreeRow);
  formBox.appendChild(sendOrderBtn);

  scrollWrap.appendChild(formBox);
  overlay.appendChild(scrollWrap);
  document.body.appendChild(overlay);

  adBtn.onclick = e => { e.stopPropagation(); overlay.style.display = 'flex'; };
})();
(function initControlledBannerHUD() {
  const hud = document.getElementById('gameHud');
  if (!hud) return;

  const oldBanner = document.getElementById('pozziServerAdBanner');
  if (oldBanner) oldBanner.remove();

  const bannerBox = document.createElement('div');
  bannerBox.id = 'pozziServerAdBanner';
  bannerBox.style.cssText = 'display:none;position:fixed;top:9.5%;left:50%;transform:translateX(-50%);width:54vw;max-width:320px;height:44px;background:rgba(15,15,20,0.88);border:1.5px solid #23d116;border-radius:6px;padding:3px 24px 3px 8px;box-sizing:border-box;z-index:22;color:#fff;align-items:center;gap:8px;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,0.5);';

  const closeAd = document.createElement('button');
  closeAd.innerText = '✕';
  closeAd.style.cssText = 'position:absolute;top:2px;right:2px;width:18px;height:18px;background:#b81414;color:#fff;border:none;border-radius:3px;font-size:10px;line-height:1;cursor:pointer;padding:0;z-index:2;';
  closeAd.onclick = e => { e.stopPropagation(); bannerBox.style.display = 'none'; };

  const contentWrap = document.createElement('div');
  contentWrap.id = 'pozziAdContentSlot';
  contentWrap.style.cssText = 'flex:1;display:flex;align-items:center;gap:7px;overflow:hidden;font-size:11px;line-height:1.15;';

  bannerBox.appendChild(contentWrap);
  bannerBox.appendChild(closeAd);
  hud.appendChild(bannerBox);

  let nextShowAt = Date.now() + (120 + Math.random() * 30) * 1000;
  let hideAt = 0;

  function renderBannerBody() {
    const ad = window.activeServerAd || {};
    contentWrap.innerHTML = '';

    if (ad.img) {
      const img = document.createElement('img');
      img.src = ad.img;
      img.style.cssText = 'width:34px;height:34px;object-fit:cover;border-radius:4px;flex-shrink:0;';
      img.onerror = () => { img.style.display = 'none'; };
      contentWrap.appendChild(img);
    }

    const txtCol = document.createElement('div');
    txtCol.style.cssText = 'flex:1;overflow:hidden;';
    const tSafe = typeof escapeChatHtml === 'function' ? escapeChatHtml(ad.title) : ad.title;
    const dSafe = typeof escapeChatHtml === 'function' ? escapeChatHtml(ad.text) : ad.text;
    txtCol.innerHTML =
      `<div style="font-weight:bold;color:#99ffaa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${tSafe}</div>` +
      `<div style="color:#e0e0e0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${dSafe}</div>`;
    contentWrap.appendChild(txtCol);

    if (ad.url) {
      contentWrap.style.cursor = 'pointer';
      contentWrap.onclick = () => window.open(ad.url, '_blank');
    } else {
      contentWrap.style.cursor = 'default';
      contentWrap.onclick = null;
    }
  }

  setInterval(() => {
    const ad = window.activeServerAd || {};
    const inGame = typeof isGameplayActive === 'function' && isGameplayActive();

    // Если ты поставил active: false в своём Gist или игрок в меню — реклама НЕ появляется вообще
    if (!ad.active || !inGame) {
      if (bannerBox.style.display !== 'none') bannerBox.style.display = 'none';
      return;
    }

    const now = Date.now();
    if (bannerBox.style.display === 'flex' && now >= hideAt) {
      bannerBox.style.display = 'none';
      nextShowAt = now + (120 + Math.random() * 30) * 1000;
    } else if (bannerBox.style.display === 'none' && now >= nextShowAt) {
      hideAt = now + (ad.dur || 15) * 1000;
      renderBannerBody();
      bannerBox.style.display = 'flex';
    }
  }, 1000);
})();