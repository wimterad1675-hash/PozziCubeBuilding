import asyncio, base64, hashlib, json, struct, sys

PORT = 25565
PRESET = sys.argv[1] if len(sys.argv) > 1 else 'muhosrancsk'

server_world = {
    'preset': PRESET,
    'skyRGB': [0, 116, 205] if PRESET == 'default' else,
    'customSky': False,
    'edits': {},
    'brokenHouses': {},
    'players': {}
}

clients = {}
next_id = 1

def ws_encode(text):
    data = text.encode('utf-8')
    length = len(data)
    if length < 126:
        header = bytes([0x81, length])
    elif length < 65536:
        header = struct.pack('!BBH', 0x81, 126, length)
    else:
        header = struct.pack('!BBQ', 0x81, 127, length)
    return header + data

async def ws_decode(reader):
    hdr = await reader.readexactly(2)
    opcode = hdr[0] & 0x0F
    if opcode == 8:
        return None
    masked = (hdr[1] & 0x80) != 0
    length = hdr[1] & 0x7F
    if length == 126:
        length = struct.unpack('!H', await reader.readexactly(2))[0]
    elif length == 127:
        length = struct.unpack('!Q', await reader.readexactly(8))[0]
    mask = await reader.readexactly(4) if masked else b'\x00\x00\x00\x00'
    payload = bytearray(await reader.readexactly(length))
    if masked:
        for i in range(length):
            payload[i] ^= mask[i % 4]
    return payload.decode('utf-8', errors='ignore') if opcode == 1 else ''

def broadcast(obj, exclude_id=None):
    raw = ws_encode(json.dumps(obj, ensure_ascii=False))
    for pid, writer in list(clients.items()):
        if pid != exclude_id:
            try:
                writer.write(raw)
            except Exception:
                pass

async def handle_client(reader, writer):
    global next_id
    req = (await reader.read(4096)).decode('utf-8', errors='ignore')
    key = ''
    for line in req.split('\r\n'):
        if line.lower().startswith('sec-websocket-key:'):
            key = line.split(':', 1)[1].strip()
    if not key:
        writer.close()
        return

    accept = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
    resp = (
        'HTTP/1.1 101 Switching Protocols\r\n'
        'Upgrade: websocket\r\n'
        'Connection: Upgrade\r\n'
        f'Sec-WebSocket-Accept: {accept}\r\n\r\n'
    )
    writer.write(resp.encode())
    await writer.drain()

    pid = str(next_id)
    next_id += 1
    clients[pid] = writer
    print(f'[+] Игрок #{pid} подключился')

    writer.write(ws_encode(json.dumps({'type': 'S01_Welcome', 'yourId': pid, 'world': server_world}, ensure_ascii=False)))
    await writer.drain()

    try:
        while True:
            msg = await ws_decode(reader)
            if msg is None:
                break
            if not msg:
                continue
            pkt = json.loads(msg)
            t = pkt.get('type')
            if t == 'C01_MoveAndLook':
                p = {
                    'id': pid,
                    'nick': str(pkt.get('nick') or f'Игрок_{pid}')[:16],
                    'x': pkt.get('x', 0), 'y': pkt.get('y', 6), 'z': pkt.get('z', 0),
                    'yaw': pkt.get('yaw', 0), 'pitch': pkt.get('pitch', 0),
                    'skinIdx': pkt.get('skinIdx', 0), 'eyeIdx': pkt.get('eyeIdx', 0),
                    'weapon': bool(pkt.get('weapon', False))
                }
                server_world['players'][pid] = p
                broadcast({'type': 'S02_PlayerMove', 'player': p}, pid)
            elif t == 'C02_BlockChange':
                server_world['edits'][f"{pkt['x']},{pkt['y']},{pkt['z']}"] = pkt['id']
                broadcast({'type': 'S03_BlockChange', 'x': pkt['x'], 'y': pkt['y'], 'z': pkt['z'], 'id': pkt['id']}, pid)
            elif t == 'C03_HouseDamage':
                server_world['brokenHouses'][f"{pkt['h']},{pkt['p']}"] = True
                broadcast({'type': 'S04_HouseDamage', 'h': pkt['h'], 'p': pkt['p']}, pid)
            elif t == 'C04_SkyChange':
                server_world['skyRGB'] = pkt['rgb']
                server_world['customSky'] = True
                broadcast({'type': 'S05_SkyChange', 'rgb': pkt['rgb']}, pid)
            elif t == 'C05_Shoot':
                broadcast({'type': 'S06_Shoot', 'from': pid, 'x': pkt['x'], 'y': pkt['y'], 'z': pkt['z'], 'vx': pkt['vx'], 'vy': pkt['vy'], 'vz': pkt['vz']}, pid)
    except Exception:
        pass
    finally:
        clients.pop(pid, None)
        server_world['players'].pop(pid, None)
        broadcast({'type': 'S07_PlayerLeave', 'id': pid})
        print(f'[-] Игрок #{pid} отключился')
        writer.close()

async def main():
    srv = await asyncio.start_server(handle_client, '0.0.0.0', PORT)
    print(f'Pozzi Cube Server запущен на порту {PORT} (карта: {PRESET})')
    async with srv:
        await srv.serve_forever()

asyncio.run(main())
