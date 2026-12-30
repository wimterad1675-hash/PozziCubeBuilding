window.onerror = (m, s, l) => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;top:50%;left:10px;background:red;color:white;padding:8px;z-index:99;font-size:12px';
  d.innerText = s.split('/').pop() + ' (стр.' + l + '): ' + m;
  document.body.appendChild(d);
};

const canvas = document.getElementById('glCanvas');
const gl = canvas.getContext('webgl');
gl.getExtension('OES_element_index_uint');

// Шейдеры с поддержкой прозрачности (alpha discard)
const vsSource = `attribute vec3 aPos; attribute vec2 aTexCoord; attribute float aShade; uniform mat4 uMatrix; varying vec2 vTexCoord; varying float vShade; void main() { gl_Position = uMatrix * vec4(aPos, 1.0); vTexCoord = aTexCoord; vShade = aShade; }`;
const fsSource = `precision mediump float; varying vec2 vTexCoord; varying float vShade; uniform sampler2D uTexture; void main() { vec4 tex = texture2D(uTexture, vTexCoord); if (tex.a < 0.1) discard; gl_FragColor = vec4(tex.rgb * vShade, tex.a); }`;

function createShader(t, s) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; }
const program = gl.createProgram();
gl.attachShader(program, createShader(gl.VERTEX_SHADER, vsSource));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(program); gl.useProgram(program);

const aPos = gl.getAttribLocation(program, 'aPos'); gl.enableVertexAttribArray(aPos);
const aTex = gl.getAttribLocation(program, 'aTexCoord'); gl.enableVertexAttribArray(aTex);
const aShade = gl.getAttribLocation(program, 'aShade'); gl.enableVertexAttribArray(aShade);

function loadTexture(url) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  };
  img.src = url;
  return tex;
}

function mulMat4(a, b) {
  const out = new Array(16);
  for (let i = 0; i < 4; i++) {
    const a0 = a.at(i*4), a1 = a.at(i*4+1), a2 = a.at(i*4+2), a3 = a.at(i*4+3);
    out.splice(i*4, 4,
      a0*b.at(0)+a1*b.at(4)+a2*b.at(8)+a3*b.at(12), a0*b.at(1)+a1*b.at(5)+a2*b.at(9)+a3*b.at(13),
      a0*b.at(2)+a1*b.at(6)+a2*b.at(10)+a3*b.at(14), a0*b.at(3)+a1*b.at(7)+a2*b.at(11)+a3*b.at(15)
    );
  }
  return new Float32Array(out);
}

const uMatrix = gl.getUniformLocation(program, 'uMatrix');
gl.enable(gl.DEPTH_TEST);
gl.enable(gl.CULL_FACE);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

function createMeshBuffer() { return { vbo: gl.createBuffer(), ibo: gl.createBuffer(), count: 0 }; }
function updateMeshBuffer(buf, verts, inds) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(inds), gl.DYNAMIC_DRAW);
  buf.count = inds.length;
}
function drawMesh(buf, tex, vpMatrix) {
  if (!buf || buf.count === 0) return;
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniformMatrix4fv(uMatrix, false, vpMatrix);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf.vbo);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
  gl.vertexAttribPointer(aTex, 2, gl.FLOAT, false, 24, 12);
  gl.vertexAttribPointer(aShade, 1, gl.FLOAT, false, 24, 20);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.ibo);
  gl.drawElements(gl.TRIANGLES, buf.count, gl.UNSIGNED_INT, 0);
}

