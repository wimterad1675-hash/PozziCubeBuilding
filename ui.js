const uiStyle = document.createElement('style');
uiStyle.textContent = `
  * { font-family: 'Roboto', sans-serif; font-weight: normal; }
  body { margin: 0; overflow: hidden; background: #0074CD; color: white; touch-action: none; user-select: none; }
  canvas { display: block; width: 100vw; height: 100vh; }
  #mainMenu { position: fixed; inset: 0; z-index: 50; }
  #menuLogo { position: absolute; top: 3%; left: 50%; transform: translateX(-50%); max-width: 55vw; max-height: 14vh; object-fit: contain; pointer-events: none; }
  #nickBox { position: absolute; top: 3%; left: 2%; width: 15vw; height: 8vh; background: rgb(192, 192, 192); display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: 2px; }
  #nickInput { width: 100%; height: 100%; background: transparent; border: none; outline: none; color: #000; font-size: 13px; text-align: center; touch-action: auto; user-select: text; }
  .menu-bottom-btn { position: absolute; bottom: 3%; width: 15vw; height: 8vh; background: rgb(192, 192, 192); color: #000; border: none; font-size: clamp(8px, 2.1vw, 13px); display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1.1; cursor: pointer; padding: 2px; box-sizing: border-box; overflow: hidden; }
  #multiplayerBtn { left: 2%; }
  #singleplayerBtn { left: calc(2% + 15vw + 2%); }
  #singleModal { display: none; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 34vw; min-width: 240px; height: 56vh; background: rgba(215, 215, 215, 0.5); box-sizing: border-box; padding: 14px; flex-direction: column; align-items: center; gap: 10px; z-index: 60; }
  #modalTopRow { width: 100%; display: flex; align-items: center; gap: 8px; }
  #createWorldBtn { flex: 1; height: 38px; background: rgb(192, 192, 192); color: #000; border: none; font-size: 13px; cursor: pointer; }
  #closeModalBtn { width: 38px; height: 38px; background: rgb(192, 192, 192); color: #000; border: 2px solid #000; font-size: 22px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  #loadWorldMenuBtn { width: 100%; height: 38px; background: #239b16; color: #fff; border: none; font-size: 13px; cursor: pointer; }
  #gameHud { display: none; }
  #crosshair { position: absolute; top: 50%; left: 50%; width: 16px; height: 16px; transform: translate(-50%, -50%); pointer-events: none; z-index: 15; }
  #crosshair::before, #crosshair::after { content: ''; position: absolute; background: rgba(255, 255, 255, 0.85); }
  #crosshair::before { top: 7px; left: 0; width: 16px; height: 2px; }
  #crosshair::after { top: 0; left: 7px; width: 2px; height: 16px; }
  #camBtn { position: absolute; top: 3%; left: 3%; width: 8vmin; height: 8vmin; background: rgba(0, 0, 0, 0.55); border: 2px solid rgba(255, 255, 255, 0.45); border-radius: 6px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 4px; z-index: 25; cursor: pointer; }
  #camBtn svg { width: 100%; height: 100%; overflow: visible; }
  #camNum { position: absolute; bottom: 2px; right: 4px; font-size: 10px; color: #fff; text-shadow: 1px 1px 1px #000; }
  #savePanel { position: absolute; top: 3%; left: 42%; transform: translateX(-50%); display: flex; align-items: center; gap: 6px; z-index: 25; }
  .win-btn { height: 11vmin; background: rgb(192, 192, 192); border-top: 3px solid #fff; border-left: 3px solid #fff; border-right: 3px solid #606060; border-bottom: 3px solid #606060; box-sizing: border-box; display: flex; align-items: center; justify-content: center; color: #000; cursor: pointer; }
  #exportBtn { width: 11vmin; font-size: 5.5vmin; padding: 0; }
  #exitMenuBtn { padding: 0 10px; font-size: 12px; }
  #invBtn { position: absolute; top: 4%; right: calc(4% + 16vmin + 2%); width: 16vmin; height: 16vmin; background: rgba(192, 192, 192, 0.85); border-top: 3px solid #fff; border-left: 3px solid #fff; border-right: 3px solid #606060; border-bottom: 3px solid #606060; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #000; font-size: 11px; text-align: center; z-index: 25; cursor: pointer; }
  #quickInvModal { display: none; position: fixed; top: 22%; right: 4%; width: 56vw; max-width: 340px; background: rgba(192, 192, 192, 0.92); border-top: 3px solid #fff; border-left: 3px solid #fff; border-right: 3px solid #505050; border-bottom: 3px solid #505050; padding: 8px; box-sizing: border-box; color: #000; z-index: 40; }
  .inv-tabs { display: flex; gap: 4px; margin-bottom: 8px; }
  .inv-tab { flex: 1; padding: 6px; background: #a8a8a8; border: 2px solid #606060; color: #000; font-size: 12px; text-align: center; cursor: pointer; }
  .inv-tab.active { background: #e0e0e0; border-bottom-color: #e0e0e0; }
  .inv-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .inv-slot { aspect-ratio: 1; background: #888; border: 2px solid #444; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 10px; color: #fff; text-shadow: 1px 1px 1px #000; cursor: pointer; background-size: cover; image-rendering: pixelated; padding: 2px; text-align: center; }
  .inv-slot.selected { border-color: #239b16; box-shadow: inset 0 0 0 2px #239b16; }
  #blockSelector { position: absolute; top: 4%; right: 4%; width: 16vmin; height: 16vmin; z-index: 20; cursor: pointer; }
  .cube-face { position: absolute; background-size: cover; image-rendering: pixelated; box-sizing: border-box; }
  #faceTop { width: 56.5%; height: 56.5%; top: -11.5%; left: 21.75%; transform: scaleY(0.577) rotate(45deg); filter: brightness(1.05); }
  #faceLeft { width: 40%; height: 46%; top: 28.2%; left: 10%; transform: skewY(30deg); filter: brightness(0.82); }
  #faceRight { width: 40%; height: 46%; top: 28.2%; left: 50%; transform: skewY(-30deg); filter: brightness(0.62); }
  #blockIdLabel { position: absolute; bottom: 0; right: 2px; font-size: 11px; color: white; text-shadow: 1px 1px 2px black; pointer-events: none; }
  #joyZone { position: absolute; left: 2%; bottom: 2%; width: 25vmin; height: 25vmin; background: rgba(0, 0, 0, 0.45); border: 2px solid rgba(255, 255, 255, 0.25); border-radius: 50%; box-sizing: border-box; display: flex; align-items: center; justify-content: center; z-index: 20; }
  #joyStick { width: 40%; height: 40%; background: rgba(0, 0, 0, 0.75); border: 2px solid rgba(255, 255, 255, 0.5); border-radius: 50%; position: absolute; pointer-events: none; }
  .action-btn { position: absolute; right: 2%; width: 14vmin; height: 14vmin; color: white; font-size: 13px; display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1.1; z-index: 20; cursor: pointer; box-sizing: border-box; }
  #buildBtn { bottom: calc(2% + 25vmin + 2%); background: rgba(15, 165, 35, 0.65); border: 2px solid rgba(120, 255, 140, 0.7); border-radius: 10px; text-shadow: 1px 1px 2px black; }
  #breakBtn { bottom: calc(2% + 25vmin + 2% + 14vmin + 2%); background: #b87a3d; border: 2px solid #8a5624; border-radius: 6px; padding: 1.5vmin; }
  #jumpBtn { bottom: 2%; background: #b87a3d; border: 2px solid #8a5624; border-radius: 6px; padding: 2vmin; }
  #spawnAmbaBtn { bottom: calc(2% + 25vmin + 2%); right: calc(2% + 14vmin + 2%); background: rgba(0, 0, 0, 0.5); border: 2px solid rgba(255, 255, 255, 0.35); border-radius: 50%; font-size: 10px; padding: 4px; }
`;
document.head.appendChild(uiStyle);
