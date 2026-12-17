const houseTex1 = loadTexture('текстураДома1.png');
const houseTex2 = loadTexture('ТекстураДома2.png');
const houseTex3 = loadTexture('текстураДома3.png');
const H_SCALE = 24.0; // Высота 1 этажа = 0.15 * 24 = 3.6 блока (весь дом 24 x 7.2 x 7.2)

function makeHouseQuadMesh(quads, shade) {
  const v = new Array(), ind = new Array();
  for (let i = 0; i < quads.length; i++) {
    const q = quads.at(i), b = v.length / 6;
    v.push(
      q.p0.x*H_SCALE, q.p0.y*H_SCALE, q.p0.z*H_SCALE, q.u0, q.v0, shade,
      q.p1.x*H_SCALE, q.p1.y*H_SCALE, q.p1.z*H_SCALE, q.u1, q.v1, shade,
      q.p2.x*H_SCALE, q.p2.y*H_SCALE, q.p2.z*H_SCALE, q.u2, q.v2, shade,
      q.p3.x*H_SCALE, q.p3.y*H_SCALE, q.p3.z*H_SCALE, q.u3, q.v3, shade
    );
    ind.push(b, b+1, b+2, b, b+2, b+3, b, b+2, b+1, b, b+3, b+2);
  }
  const buf = createMeshBuffer(); updateMeshBuffer(buf, v, ind); return buf;
}

const housePartDefs = new Array(
  // 1. Передняя стена с вырезом (Z = +3.6)
  {
    name: 'Передняя стена', tex: houseTex1,
    rayBox: { x0:-12, x1:12, y0:0, y1:7.2, z0:3.35, z1:3.85 },
    colliders: new Array(
      { x0:-12, x1:2.4,  y0:0, y1:7.2, z0:3.35, z1:3.85 },
      { x0:2.4, x1:4.8,  y0:3.6, y1:7.2, z0:3.35, z1:3.85 },
      { x0:4.8, x1:12,   y0:0, y1:7.2, z0:3.35, z1:3.85 }
    ),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:-0.5,y:0,z:0.15}, p1:{x:0.1,y:0,z:0.15}, p2:{x:0.1,y:0.3,z:0.15}, p3:{x:-0.5,y:0.3,z:0.15}, u0:0,v0:0, u1:0.6,v1:0, u2:0.6,v2:1, u3:0,v3:1 },
      { p0:{x:0.1,y:0.15,z:0.15}, p1:{x:0.2,y:0.15,z:0.15}, p2:{x:0.2,y:0.3,z:0.15}, p3:{x:0.1,y:0.3,z:0.15}, u0:0.6,v0:0.5, u1:0.7,v1:0.5, u2:0.7,v2:1, u3:0.6,v3:1 },
      { p0:{x:0.2,y:0,z:0.15}, p1:{x:0.5,y:0,z:0.15}, p2:{x:0.5,y:0.3,z:0.15}, p3:{x:0.2,y:0.3,z:0.15}, u0:0.7,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0.7,v3:1 }
    ), 0.92)
  },
  // 2. Задняя глухая стена (Z = -3.6)
  {
    name: 'Задняя стена', tex: houseTex1,
    rayBox: { x0:-12, x1:12, y0:0, y1:7.2, z0:-3.85, z1:-3.35 },
    colliders: new Array({ x0:-12, x1:12, y0:0, y1:7.2, z0:-3.85, z1:-3.35 }),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:-0.5,y:0,z:-0.15}, p1:{x:0.5,y:0,z:-0.15}, p2:{x:0.5,y:0.3,z:-0.15}, p3:{x:-0.5,y:0.3,z:-0.15}, u0:0,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0,v3:1 }
    ), 0.85)
  },
  // 3. Левая стена (X = -12)
  {
    name: 'Левая стена', tex: houseTex2,
    rayBox: { x0:-12.25, x1:-11.75, y0:0, y1:7.2, z0:-3.6, z1:3.6 },
    colliders: new Array({ x0:-12.25, x1:-11.75, y0:0, y1:7.2, z0:-3.6, z1:3.6 }),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:-0.5,y:0,z:-0.15}, p1:{x:-0.5,y:0,z:0.15}, p2:{x:-0.5,y:0.3,z:0.15}, p3:{x:-0.5,y:0.3,z:-0.15}, u0:0,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0,v3:1 }
    ), 0.78)
  },
  // 4. Правая стена (X = +12)
  {
    name: 'Правая стена', tex: houseTex2,
    rayBox: { x0:11.75, x1:12.25, y0:0, y1:7.2, z0:-3.6, z1:3.6 },
    colliders: new Array({ x0:11.75, x1:12.25, y0:0, y1:7.2, z0:-3.6, z1:3.6 }),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:0.5,y:0,z:0.15}, p1:{x:0.5,y:0,z:-0.15}, p2:{x:0.5,y:0.3,z:-0.15}, p3:{x:0.5,y:0.3,z:0.15}, u0:0,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0,v3:1 }
    ), 0.78)
  },
  // 5. Пол 1 этажа
  {
    name: 'Пол 1 этажа', tex: houseTex3,
    rayBox: { x0:-12, x1:12, y0:0, y1:0.25, z0:-3.6, z1:3.6 },
    colliders: new Array({ x0:-12, x1:12, y0:0, y1:0.25, z0:-3.6, z1:3.6 }),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:-0.5,y:0.01,z:0.15}, p1:{x:0.5,y:0.01,z:0.15}, p2:{x:0.5,y:0.01,z:-0.15}, p3:{x:-0.5,y:0.01,z:-0.15}, u0:0,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0,v3:1 }
    ), 0.70)
  },
  // 6. Перекрытие 2 этажа с вырезом под лестницу (Y = 3.6)
  {
    name: 'Перекрытие 2 этажа', tex: houseTex3,
    rayBox: { x0:-12, x1:8.4, y0:3.45, y1:3.75, z0:-3.6, z1:3.6 },
    colliders: new Array({ x0:-12, x1:8.4, y0:3.45, y1:3.75, z0:-3.6, z1:3.6 }),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:-0.5,y:0.15,z:0.15}, p1:{x:0.35,y:0.15,z:0.15}, p2:{x:0.35,y:0.15,z:-0.15}, p3:{x:-0.5,y:0.15,z:-0.15}, u0:0,v0:0, u1:0.85,v1:0, u2:0.85,v2:1, u3:0,v3:1 }
    ), 0.90)
  },
  // 7. Крыша дома (Y = 7.2)
  {
    name: 'Крыша', tex: houseTex3,
    rayBox: { x0:-12, x1:12, y0:7.05, y1:7.35, z0:-3.6, z1:3.6 },
    colliders: new Array({ x0:-12, x1:12, y0:7.05, y1:7.35, z0:-3.6, z1:3.6 }),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:-0.5,y:0.30,z:0.15}, p1:{x:0.5,y:0.30,z:0.15}, p2:{x:0.5,y:0.30,z:-0.15}, p3:{x:-0.5,y:0.30,z:-0.15}, u0:0,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0,v3:1 }
    ), 0.96)
  },
  // 8. Лестница на 2 этаж (от X=8.4 до X=12, высота от 0 до 3.6)
  {
    name: 'Лестница', tex: houseTex3,
    rayBox: { x0:8.4, x1:12, y0:0, y1:3.6, z0:-3.6, z1:3.6 },
    colliders: new Array(),
    mesh: makeHouseQuadMesh(new Array(
      { p0:{x:0.35,y:0.01,z:0.15}, p1:{x:0.50,y:0.01,z:0.15}, p2:{x:0.50,y:0.15,z:-0.15}, p3:{x:0.35,y:0.15,z:-0.15}, u0:0,v0:0, u1:1,v1:0, u2:1,v2:1, u3:0,v3:1 }
    ), 0.88)
  }
);

