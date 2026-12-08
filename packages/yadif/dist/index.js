const Fe = "" + new URL("assets/worker-DHIvZgJh.js", import.meta.url).href, S = `#version 300 es
void main() {
  // From the vertex index alone. There is no geometry here worth a buffer.
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;
function R(n, e, t) {
  const i = n.createProgram(), s = K(n, n.VERTEX_SHADER, t), r = K(n, n.FRAGMENT_SHADER, e);
  if (n.attachShader(i, s), n.attachShader(i, r), n.linkProgram(i), n.deleteShader(s), n.deleteShader(r), !n.getProgramParameter(i, n.LINK_STATUS)) {
    const h = n.getProgramInfoLog(i);
    throw n.deleteProgram(i), new Error(
      `the deinterlacer failed to link: ${h ?? "no reason given"}`
    );
  }
  return i;
}
function y(n, e, t, i = 1) {
  const s = n.createTexture();
  n.activeTexture(n.TEXTURE0), n.bindTexture(n.TEXTURE_2D, s), n.texStorage2D(n.TEXTURE_2D, 1, n.RGBA8, 1, 1), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MIN_FILTER, n.NEAREST), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MAG_FILTER, n.NEAREST);
  const r = n.createFramebuffer();
  n.bindFramebuffer(n.FRAMEBUFFER, r);
  const h = [];
  for (let o = 0; o < i; o++) {
    const A = n.createTexture();
    n.bindTexture(n.TEXTURE_2D, A), n.texStorage2D(n.TEXTURE_2D, 1, t, 1, 1), n.framebufferTexture2D(
      n.FRAMEBUFFER,
      n.COLOR_ATTACHMENT0 + o,
      n.TEXTURE_2D,
      A,
      0
    ), h.push(A);
  }
  n.drawBuffers(h.map((o, A) => n.COLOR_ATTACHMENT0 + A)), n.bindTexture(n.TEXTURE_2D, s), n.useProgram(e), n.viewport(0, 0, 1, 1), n.drawArrays(n.TRIANGLES, 0, 3), n.bindFramebuffer(n.FRAMEBUFFER, null), n.deleteFramebuffer(r);
  for (const o of h) n.deleteTexture(o);
  n.deleteTexture(s);
}
function K(n, e, t) {
  const i = n.createShader(e);
  if (!i) throw new Error("the deinterlacer could not create a shader");
  if (n.shaderSource(i, t), n.compileShader(i), !n.getShaderParameter(i, n.COMPILE_STATUS)) {
    const s = n.getShaderInfoLog(i);
    throw n.deleteShader(i), new Error(
      `the deinterlacer failed to compile: ${s ?? "no reason given"}`
    );
  }
  return i;
}
const Re = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
in vec2 vTextureCoord;
uniform vec3 uTextColor;
uniform vec3 uBackColor;
out vec4 fragColor;

void main() {
  float a = texture(uTexture, vTextureCoord)[3];
  fragColor = vec4(uTextColor * a + uBackColor * (1.0 - a), 1.0);
}
`, ye = `#version 300 es
precision highp float;
in vec4 aVertexPosition;
in vec2 aTextureCoord;
uniform mat4 uMatrix;
uniform mat3 uUvMatrix;
out vec2 vTextureCoord;
out vec3 vTextColor;

void main() {
  gl_Position = uMatrix * aVertexPosition;
  vTextureCoord = vec2(uUvMatrix * vec3(aTextureCoord, 1.0));
}
`;
function De(n, e) {
  const t = R(n, Re, ye), i = n.getAttribLocation(t, "aVertexPosition"), s = n.getAttribLocation(t, "aTextureCoord"), r = n.getUniformLocation(t, "uTexture"), h = n.getUniformLocation(t, "uMatrix"), o = n.getUniformLocation(t, "uUvMatrix"), A = n.getUniformLocation(t, "uTextColor"), u = n.getUniformLocation(t, "uBackColor");
  if (r == null || h == null || o == null || A == null || u == null)
    throw new Error(
      "failed to initialize DEBUG_FRAGMENT_SHADER, DEBUG_VERTEX_SHADER"
    );
  const a = n.createBuffer(), f = n.createBuffer();
  return {
    gl: n,
    ..._e(n, e),
    program: t,
    programUniforms: {
      vertex: i,
      textureCoord: s,
      texture: r,
      matrix: h,
      uvMatrix: o,
      textColor: A,
      backColor: u
    },
    positionBuffer: a,
    textureBuffer: f
  };
}
function _e(n, e) {
  const t = new OffscreenCanvas(0, 0), i = t.getContext("2d"), s = /* @__PURE__ */ new Map();
  let r = 0;
  const h = 0;
  let o = 1;
  i.font = e, i.fillStyle = "white";
  for (let u = 32; u < 128; u++) {
    const a = String.fromCharCode(u), f = i.measureText(a), d = Math.ceil(
      f.actualBoundingBoxDescent + f.actualBoundingBoxAscent + 1
    ), l = Math.ceil(
      f.actualBoundingBoxLeft + f.actualBoundingBoxRight + 1
    );
    s.set(a, {
      x: r,
      y: h,
      width: l,
      height: d,
      metrics: f
    }), o = Math.max(o, d), r += l;
  }
  t.width = r, t.height = o, i.font = e, i.fillStyle = "white";
  for (const [u, a] of s)
    i.fillText(
      u,
      Math.floor(a.x + a.metrics.actualBoundingBoxLeft + 1),
      Math.floor(a.metrics.actualBoundingBoxAscent + 1)
    );
  const A = n.createTexture();
  return n.bindTexture(n.TEXTURE_2D, A), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MIN_FILTER, n.LINEAR), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MAG_FILTER, n.LINEAR), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_WRAP_S, n.CLAMP_TO_EDGE), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_WRAP_T, n.CLAMP_TO_EDGE), n.texImage2D(n.TEXTURE_2D, 0, n.RGBA, n.RGBA, n.UNSIGNED_BYTE, t), { fontTexture: A, chars: s, textureSize: { width: r, height: o } };
}
function Me(n) {
  const e = n.gl;
  e.deleteBuffer(n.positionBuffer), e.deleteBuffer(n.textureBuffer), e.deleteTexture(n.fontTexture), e.deleteProgram(n.program);
}
function Ne(n, e, t, i, s, r, h) {
  const o = [], A = [], u = t;
  for (const d of e) {
    if (d === `
`) {
      t = u, i += h;
      continue;
    }
    const l = n.chars.get(d);
    if (l == null)
      continue;
    if (l.width === 1) {
      t += l.metrics.width;
      continue;
    }
    const c = Math.floor(t - l.metrics.actualBoundingBoxLeft), m = Math.floor(i - l.metrics.actualBoundingBoxAscent), E = c + l.width, b = m + l.height;
    o.push(c, m), A.push(l.x, l.y), o.push(c, b), A.push(l.x, l.y + l.height), o.push(c + l.width, b), A.push(l.x + l.width, l.y + l.height), o.push(E, b), A.push(l.x + l.width, l.y + l.height), o.push(c, m), A.push(l.x, l.y), o.push(E, m), A.push(l.x + l.width, l.y), t += l.metrics.width;
  }
  const a = n.gl;
  a.useProgram(n.program), a.bindBuffer(a.ARRAY_BUFFER, n.positionBuffer), a.bufferData(a.ARRAY_BUFFER, new Float32Array(o), a.STATIC_DRAW), a.vertexAttribPointer(
    n.programUniforms.vertex,
    2,
    a.FLOAT,
    !1,
    0,
    0
  ), a.enableVertexAttribArray(n.programUniforms.vertex), a.bindBuffer(a.ARRAY_BUFFER, n.textureBuffer), a.bufferData(
    a.ARRAY_BUFFER,
    new Float32Array(A),
    a.STATIC_DRAW
  ), a.vertexAttribPointer(
    n.programUniforms.textureCoord,
    2,
    a.FLOAT,
    !1,
    0,
    0
  ), a.enableVertexAttribArray(n.programUniforms.textureCoord), a.activeTexture(a.TEXTURE0), a.bindTexture(a.TEXTURE_2D, n.fontTexture), a.uniform1i(n.programUniforms.texture, 0), a.uniform3fv(n.programUniforms.textColor, [1, 1, 1]), a.uniform3fv(n.programUniforms.backColor, [0, 0, 0]);
  function f(d, l, c) {
    const m = [];
    for (let E = 0; E < l; E++)
      for (let b = 0; b < d; b++)
        m.push(c[b * d + E]);
    return m;
  }
  a.uniformMatrix4fv(n.programUniforms.matrix, !1, f(4, 4, [
    1 / (s / 2),
    0,
    0,
    -1,
    0,
    -2 / r,
    0,
    1,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1
  ])), a.uniformMatrix3fv(n.programUniforms.uvMatrix, !1, f(3, 3, [
    1 / n.textureSize.width,
    0,
    0,
    0,
    1 / n.textureSize.height,
    0,
    0,
    0,
    1
  ])), a.viewport(0, 0, s, r), a.enable(a.BLEND), a.blendFunc(a.SRC_ALPHA, a.ONE_MINUS_SRC_ALPHA), a.drawArrays(a.TRIANGLES, 0, o.length / 2), a.disable(a.BLEND);
}
const p = {
  /** This frame's first field is the previous frame's first field. */
  firstRepeatsPrevious: 0,
  /** This frame's second field is the next frame's second field. */
  secondRepeatsNext: 1,
  /** This frame's second field is the previous frame's second field. */
  secondRepeatsPrevious: 2,
  /** The previous frame's second field was the one before's. */
  previousSecondRepeated: 3,
  /** This frame's first field is the next frame's first field. */
  firstRepeatsNext: 4,
  /** The previous frame's first field was the one before's. */
  previousFirstRepeated: 5,
  phase: 6,
  /**
   * `(score, clean, combed blocks, on)`: the one-instant score; whether this
   * frame was clean and how many blocks were combed (both 0 for a still
   * frame); and whether the verdict is on. See INSTANT_ON and the `instant`
   * function of METRICS.
   */
  instant: 7
}, P = 8, g = 16, X = 8, Se = 15, Pe = 6, Ce = 8, Ie = 30, Be = 0.01, Le = 2e-3, ve = 2, z = 1, Ue = 2, j = 10, ke = {
  a: "uA",
  b: "uB",
  fieldMetrics: "uFieldMetrics",
  first: "uFirst",
  size: "uSize"
}, be = 16, Te = 8, Oe = `#version 300 es

precision highp float;

uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uFieldMetrics;

/** The parity of the field captured first. */
uniform int uFirst;
uniform ivec2 uSize;

layout(location = 0) out vec4 outSecond;
layout(location = 1) out vec4 outFirst;

float luma(vec3 c)
{
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec4 measure(float diff, float total, float threshold)
{
  diff /= total;
  return vec4(diff, diff > threshold ? 1.0 : 0.0, diff, 1.0);
}

void main()
{
  const int BLOCK_W = ${be};
  const int BLOCK_H = ${Te};

  ivec2 block = ivec2(gl_FragCoord.xy);
  ivec2 base = ivec2(block.x * BLOCK_W, block.y * BLOCK_H * 2);

  // Even and odd frame lines, summed apart.
  float diffEven = 0.0;
  float diffOdd = 0.0;
  int totalEven = 0;
  int totalOdd = 0;

  for (int y = 0; y < BLOCK_H; ++y) {
    for (int x = 0; x < BLOCK_W; ++x) {
      ivec2 p = base + ivec2(x, y * 2);

      if (p.x < uSize.x && p.y < uSize.y) {
        float a = luma(texelFetch(uA, p, 0).rgb);
        float b = luma(texelFetch(uB, p, 0).rgb);

        // Ignore small compression artifacts when accumulating differences at moving edges.
        diffEven += max(abs(a - b) - 8.0 / 255.0, 0.0);
        totalEven += 1;
      }
      p.y += 1;
      if (p.x < uSize.x && p.y < uSize.y) {
        float a = luma(texelFetch(uA, p, 0).rgb);
        float b = luma(texelFetch(uB, p, 0).rgb);

        diffOdd += max(abs(a - b) - 8.0 / 255.0, 0.0);
        totalOdd += 1;
      }
    }
  }

  float run = texelFetch(uFieldMetrics, ivec2(${p.phase}, 0), 0)[1];
  float threshold = run == 0.0 ? 0.025 : (run <= 10.0 ? 0.11 : 0.15);

  vec4 even = measure(diffEven, float(totalEven), threshold);
  vec4 odd = measure(diffOdd, float(totalOdd), threshold);
  outFirst = uFirst == 0 ? even : odd;
  outSecond = uFirst == 0 ? odd : even;
}
`, Ge = {
  second: "uSecond",
  first: "uFirst",
  size: "uSize"
}, L = 8, Xe = `#version 300 es
precision highp float;

uniform sampler2D uSecond;
uniform sampler2D uFirst;

uniform ivec2 uSize;

layout(location = 0) out vec4 outSecond;
layout(location = 1) out vec4 outFirst;

void main()
{
  ivec2 dst = ivec2(gl_FragCoord.xy);
  ivec2 base = dst * ${L};

  vec4 second = vec4(0.0);
  vec4 first = vec4(0.0);

  for (int y = 0; y < ${L}; ++y) {
    for (int x = 0; x < ${L}; ++x) {
      ivec2 p = base + ivec2(x, y);

      if (p.x < uSize.x && p.y < uSize.y) {
        vec4 value = texelFetch(uSecond, p, 0);
        second[0] = max(second[0], value[0]);
        second.yzw += value.yzw;
        value = texelFetch(uFirst, p, 0);
        first[0] = max(first[0], value[0]);
        first.yzw += value.yzw;
      }
    }
  }

  outSecond = second;
  outFirst = first;
}
`, ze = {
  previous: "uPrevious",
  second: "uSecond",
  first: "uFirst",
  comb: "uComb",
  size: "uSize"
}, We = `#version 300 es
precision highp float;

uniform sampler2D uPrevious;
uniform sampler2D uSecond;
uniform sampler2D uFirst;
/** The comb counts of the frame being decided, as it stands. */
uniform sampler2D uComb;

/** The size of the reduced comparisons. */
uniform ivec2 uSize;

out vec4 outValue;

vec4 previous(int metric) {
  return texelFetch(uPrevious, ivec2(metric, 0), 0);
}

/** Fold what REDUCTION left into one texel. */
vec4 fold(sampler2D reduced) {
  vec4 sum = vec4(0.0);
  for (int y = 0; y < uSize.y; ++y) {
    for (int x = 0; x < uSize.x; ++x) {
      vec4 value = texelFetch(reduced, ivec2(x, y), 0);
      sum[0] = max(sum[0], value[0]);
      sum.yzw += value.yzw;
    }
  }
  return vec4(sum[0], sum[1], sum[2] / max(sum[3], 1.0), sum[3]);
}

bool same(float differing) {
  return differing <= ${ve}.0;
}

// A repeated field changes less than the opposite field.
// Distinguish motion shared by both fields from a still image with small absolute differences.
bool repeats(vec4 field, vec4 other) {
  return same(field[1]) &&
    (max(field[0], other[0]) < 0.025 || field[2] < other[2] * 0.75);
}

/** The phase texel, (phase, run), from the six comparisons' differing counts. */
vec4 decide(vec4 last, vec4 dFirstRepeatsPrevious, vec4 dSecondRepeatsNext,
            vec4 dSecondRepeatsPrevious, vec4 dPreviousSecondRepeated,
            vec4 dFirstRepeatsNext, vec4 dPreviousFirstRepeated)
{
  bool firstRepeatsPrevious = repeats(dFirstRepeatsPrevious, dSecondRepeatsPrevious);
  bool secondRepeatsNext = repeats(dSecondRepeatsNext, dFirstRepeatsNext);
  bool secondRepeatsPrevious = repeats(dSecondRepeatsPrevious, dFirstRepeatsPrevious);
  bool previousSecondRepeated = repeats(dPreviousSecondRepeated, dPreviousFirstRepeated);
  bool firstRepeatsNext = repeats(dFirstRepeatsNext, dSecondRepeatsNext);
  bool previousFirstRepeated = repeats(dPreviousFirstRepeated, dPreviousSecondRepeated);
  bool still = (firstRepeatsPrevious && secondRepeatsPrevious) || (secondRepeatsNext && firstRepeatsNext);

  int previous = int(last[0]);
  float run = last[1];
  // What each phase looks like: one field repeats, the other plainly does not.
  bool looks1 = firstRepeatsPrevious && !secondRepeatsPrevious;
  bool looks2 = secondRepeatsNext && !firstRepeatsNext;
  bool looks3 = secondRepeatsPrevious && !firstRepeatsPrevious;
  bool looks4 = previousSecondRepeated && !previousFirstRepeated;
  bool looks5 = firstRepeatsNext && !secondRepeatsNext;

  int expected = previous == 0 ? 0 : (previous == 5 ? 1 : previous + 1);
  bool expectedRepeat =
    expected == 1 ? firstRepeatsPrevious :
    expected == 2 ? secondRepeatsNext :
    expected == 3 ? secondRepeatsPrevious :
    expected == 4 ? previousSecondRepeated :
    expected == 5 ? firstRepeatsNext : false;
  bool expectedLooks =
    expected == 1 ? looks1 :
    expected == 2 ? looks2 :
    expected == 3 ? looks3 :
    expected == 4 ? looks4 :
    expected == 5 ? looks5 : false;
  bool believed = run >= ${j}.0;
  bool carried = believed ? expectedRepeat : expectedLooks;

  int phase = 0;
  if (expected != 0 && carried) {
    phase = expected;
    run += 1.0;
  } else if (expected != 0 && (still || expectedRepeat)) {
    // Uninformative: keeps the cycle's place, counts only once believed.
    phase = expected;
    if (believed) run += 1.0;
  } else if (looks1) {
    phase = 1;
  } else if (looks2) {
    phase = 2;
  } else if (looks3) {
    phase = 3;
  } else if (looks4) {
    phase = 4;
  } else if (looks5) {
    phase = 5;
  }
  if (phase != expected) run = phase != 0 ? 1.0 : 0.0;
  return vec4(float(phase), run, 0.0, 0.0);
}

/**
 * The instant texel; see INSTANT_ON. A frame is moving if it differs from
 * the frame before it. This is the pair the comb count uses, and the count
 * only sees what changed since that frame. A frame equal to the one before
 * it shows nothing, however much the next frame differs.
 */
vec4 instant(vec4 last, vec4 dSecondPrevious, vec4 dFirstPrevious)
{
  float score = last[0];
  if (max(dSecondPrevious[2], dFirstPrevious[2]) <= ${Le}) return vec4(score, 0.0, 0.0, last[3]);
  ivec2 blocks = textureSize(uComb, 0);
  float combed = 0.0;
  for (int y = 0; y < blocks.y; ++y) {
    for (int x = 0; x < blocks.x; ++x) {
      if (texelFetch(uComb, ivec2(x, y), 0)[0] > ${X}.0) combed += 1.0;
    }
  }
  bool clean = combed <= ${Be} * float(blocks.x * blocks.y);
  score = clean ? min(score + 1.0, ${Ie}.0) : max(score - ${Ce}.0, 0.0);
  bool on = last[3] > 0.5 ? score >= ${Pe}.0 : score >= ${Se}.0;
  return vec4(score, clean ? 1.0 : 0.0, combed, on ? 1.0 : 0.0);
}

void main()
{
  int metric = int(gl_FragCoord.x);
  // The comparisons against the next frame become, a frame later, the ones
  // against the previous frame, and those the ones before.
  if (metric == ${p.firstRepeatsPrevious}) {
    outValue = previous(${p.firstRepeatsNext});
  } else if (metric == ${p.secondRepeatsNext}) {
    outValue = fold(uSecond);
  } else if (metric == ${p.secondRepeatsPrevious}) {
    outValue = previous(${p.secondRepeatsNext});
  } else if (metric == ${p.previousSecondRepeated}) {
    outValue = previous(${p.secondRepeatsPrevious});
  } else if (metric == ${p.firstRepeatsNext}) {
    outValue = fold(uFirst);
  } else if (metric == ${p.previousFirstRepeated}) {
    outValue = previous(${p.firstRepeatsPrevious});
  } else if (metric == ${p.instant}) {
    outValue = instant(
      previous(${p.instant}),
      previous(${p.secondRepeatsNext}),
      previous(${p.firstRepeatsNext})
    );
  } else {
    outValue = decide(
      previous(${p.phase}),
      previous(${p.firstRepeatsNext}),
      fold(uSecond),
      previous(${p.secondRepeatsNext}),
      previous(${p.secondRepeatsPrevious}),
      fold(uFirst),
      previous(${p.firstRepeatsPrevious})
    );
  }
}
`, He = {
  prev: "uPrev",
  cur: "uCur",
  first: "uFirst",
  size: "uSize"
}, $e = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uPrev;
uniform sampler2D uCur;
/** The parity of the lines of the field captured first. */
uniform int uFirst;
uniform ivec2 uSize;

out vec4 outValue;

const float COMB = 8.0 / 255.0;

float luma(sampler2D image, int x, int y) {
  int line = y < 0 ? -y : (y >= uSize.y ? 2 * (uSize.y - 1) - y : y);
  vec3 c = texelFetch(image, ivec2(x, clamp(line, 0, uSize.y - 1)), 0).rgb;
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

bool combed(float above2, float above, float pixel, float below, float below2) {
  float d1 = pixel - above;
  float d2 = pixel - below;
  return ((d1 > COMB && d2 > COMB) || (d1 < -COMB && d2 < -COMB)) &&
    abs(above2 + 4.0 * pixel + below2 - 3.0 * (above + below)) > 6.0 * COMB;
}

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  int x = at.x;
  int y = 2 * at.y + 1 - uFirst;
  outValue = vec4(0.0);
  if (y >= uSize.y) return;
  float current = luma(uCur, x, y);
  float previous = luma(uPrev, x, y);
  if (abs(current - previous) <= COMB) return;
  // The first field's lines either side are the same whichever second
  // field is woven between them.
  float above = luma(uCur, x, y - 1);
  float below = luma(uCur, x, y + 1);
  outValue.r = float(combed(luma(uCur, x, y - 2), above, current, below, luma(uCur, x, y + 2)));
  outValue.g = float(combed(luma(uPrev, x, y - 2), above, previous, below, luma(uPrev, x, y + 2)));
}
`, Ve = {
  flags: "uFlags",
  size: "uSize"
}, Ye = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFlags;
/** The size of the marks. */
uniform ivec2 uSize;

out vec4 outValue;

void main() {
  ivec2 block = ivec2(gl_FragCoord.xy);
  ivec2 base = block * ivec2(${g}, ${g / 2});
  ivec2 end = min(base + ivec2(${g}, ${g / 2}), uSize);
  vec2 count = vec2(0.0);
  for (int y = base.y; y < end.y; ++y)
    for (int x = base.x; x < end.x; ++x)
      count += texelFetch(uFlags, ivec2(x, y), 0).rg;
  outValue = vec4(count, 0.0, 0.0);
}
`, Qe = {
  prev: "uPrev",
  cur: "uCur",
  next: "uNext",
  size: "uSize",
  parity: "uParity",
  tff: "uTff",
  spatialCheck: "uSpatialCheck",
  debug: "uDebug",
  film: "uFilm",
  second: "uSecond",
  phase: "uPhase",
  fieldMetrics: "uFieldMetrics",
  comb: "uComb",
  combAhead: "uCombAhead",
  match: "uMatch",
  instant: "uInstant"
}, Ze = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uPrev;
uniform sampler2D uCur;
uniform sampler2D uNext;
uniform sampler2D uFieldMetrics;
uniform sampler2D uComb;
uniform sampler2D uCombAhead;
/** The size of a frame in texels. */
uniform ivec2 uSize;
/** The parity of the lines that are kept; the others are interpolated. */
uniform int uParity;
/** Whether the first field of a frame is its top field. */
uniform int uTff;
/** Whether the temporal bound is widened by the local vertical range. */
uniform bool uSpatialCheck;
uniform bool uDebug;
uniform bool uFilm;
uniform bool uSecond;
/** Whether a missing line may be taken from a neighbouring field that fits. */
uniform bool uMatch;
/** Whether it may come from the frame's own other field where frames are one instant. */
uniform bool uInstant;
uniform int uPhase;

out vec4 fragColor;

/**
 * A texel, with the edges of the frame mirrored.
 *
 * The reference reflects its line offsets on the first and last line rather
 * than reading outside the frame, and this is the same thing said once.
 */
vec3 fetch(sampler2D image, int x, int y) {
  int line = y < 0 ? -y : (y >= uSize.y ? 2 * (uSize.y - 1) - y : y);
  return texelFetch(image, ivec2(clamp(x, 0, uSize.x - 1), clamp(line, 0, uSize.y - 1)), 0).rgb;
}

/**
 * Interpolate the missing line along whichever direction the picture runs in.
 *
 * a..g are the seven texels of the line above and h..n those of the line
 * below, both centred on the pixel being built. The straight vertical average
 * is the starting point, and each candidate direction is taken only if the
 * three differences across it are smaller than the best so far; the steeper
 * pair of directions is only considered when the shallower one was an
 * improvement, which is what keeps a busy picture from finding an edge that is
 * not there.
 */
vec3 spatialPredictor(vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, vec3 f, vec3 g,
                      vec3 h, vec3 i, vec3 j, vec3 k, vec3 l, vec3 m, vec3 n) {
  vec3 pred = (d + k) * 0.5;
  vec3 best = abs(c - j) + abs(d - k) + abs(e - l);

  vec3 score = abs(b - k) + abs(c - l) + abs(d - m);
  vec3 taken = vec3(lessThan(score, best));
  pred = mix(pred, (c + l) * 0.5, taken);
  best = mix(best, score, taken);

  score = abs(a - l) + abs(b - m) + abs(c - n);
  taken *= vec3(lessThan(score, best));
  pred = mix(pred, (b + m) * 0.5, taken);
  best = mix(best, score, taken);

  score = abs(d - i) + abs(e - j) + abs(f - k);
  taken = vec3(lessThan(score, best));
  pred = mix(pred, (e + j) * 0.5, taken);
  best = mix(best, score, taken);

  score = abs(e - h) + abs(f - i) + abs(g - j);
  taken *= vec3(lessThan(score, best));
  pred = mix(pred, (f + i) * 0.5, taken);

  return pred;
}

/**
 * Hold the spatial guess to what the moving picture allows.
 *
 * p2 is where the line would be if nothing moved -- the average of the same
 * line in the two frames that bracket this moment -- and the three temporal
 * differences say how much did move. The spatial guess is then clamped to that
 * distance from p2: still picture, and the answer is the line that is really
 * there; motion, and the interpolation is free to take over.
 */
vec3 temporalPredictor(vec3 A, vec3 B, vec3 C, vec3 D, vec3 E, vec3 F,
                       vec3 G, vec3 H, vec3 I, vec3 J, vec3 K, vec3 L,
                       vec3 spatialPred, bool skipCheck) {
  vec3 p0 = (C + H) * 0.5;
  vec3 p1 = F;
  vec3 p2 = (D + I) * 0.5;
  vec3 p3 = G;
  vec3 p4 = (E + J) * 0.5;

  vec3 tdiff0 = abs(D - I) * 0.5;
  vec3 tdiff1 = (abs(A - F) + abs(B - G)) * 0.5;
  vec3 tdiff2 = (abs(K - F) + abs(G - L)) * 0.5;

  vec3 diff = max(tdiff0, max(tdiff1, tdiff2));

  if (!skipCheck) {
    vec3 hi = max(p2 - p3, max(p2 - p1, min(p0 - p1, p4 - p3)));
    vec3 lo = min(p2 - p3, min(p2 - p1, max(p0 - p1, p4 - p3)));
    diff = max(diff, max(lo, -hi));
  }

  return clamp(spatialPred, p2 - diff, p2 + diff);
}

/**
 * Build one interpolated pixel.
 *
 * prev2 and next2 are the frames the missing line is bracketed by, which is
 * not the same pair as prev and next: the field being rebuilt is half a frame
 * from one of its neighbours and one and a half from the other, and it is the
 * near pair that says what the picture looked like around this moment. prev
 * and next themselves are still read, for the two motion measurements.
 */
vec3 filterPixel(sampler2D prev2, sampler2D next2, int x, int y) {
  vec3 a = fetch(uCur, x - 3, y - 1);
  vec3 b = fetch(uCur, x - 2, y - 1);
  vec3 c = fetch(uCur, x - 1, y - 1);
  vec3 d = fetch(uCur, x, y - 1);
  vec3 e = fetch(uCur, x + 1, y - 1);
  vec3 f = fetch(uCur, x + 2, y - 1);
  vec3 g = fetch(uCur, x + 3, y - 1);

  vec3 h = fetch(uCur, x - 3, y + 1);
  vec3 i = fetch(uCur, x - 2, y + 1);
  vec3 j = fetch(uCur, x - 1, y + 1);
  vec3 k = fetch(uCur, x, y + 1);
  vec3 l = fetch(uCur, x + 1, y + 1);
  vec3 m = fetch(uCur, x + 2, y + 1);
  vec3 n = fetch(uCur, x + 3, y + 1);

  // Within three texels of either side there is no room to look along an edge,
  // so the reference takes the vertical average there and so does this.
  bool interior = x >= 3 && x + 3 < uSize.x;
  vec3 spatialPred = interior ? spatialPredictor(a, b, c, d, e, f, g, h, i, j, k, l, m, n)
                              : (d + k) * 0.5;

  vec3 A = fetch(uPrev, x, y - 1);
  vec3 B = fetch(uPrev, x, y + 1);
  vec3 C = fetch(prev2, x, y - 2);
  vec3 D = fetch(prev2, x, y);
  vec3 E = fetch(prev2, x, y + 2);
  vec3 F = d;
  vec3 G = k;
  vec3 H = fetch(next2, x, y - 2);
  vec3 I = fetch(next2, x, y);
  vec3 J = fetch(next2, x, y + 2);
  vec3 K = fetch(uNext, x, y - 1);
  vec3 L = fetch(uNext, x, y + 1);

  // The first and last line the filter builds have only one line of picture
  // outside them, so the range the spatial check would be measured over is not
  // there. The reference drops the check on those two lines.
  bool skipCheck = !uSpatialCheck || y < 2 || y + 2 >= uSize.y;
  return temporalPredictor(A, B, C, D, E, F, G, H, I, J, K, L, spatialPred, skipCheck);
}

int firstParity() {
  return uTff != 0 ? 0 : 1;
}

bool same(int metric) {
  return texelFetch(uFieldMetrics, ivec2(metric, 0), 0)[1] <= ${ve}.0;
}

/** The pulldown phase the detection gave this frame, or 0. See film-shader.ts. */
int detectedPhase() {
  vec4 phase = texelFetch(uFieldMetrics, ivec2(${p.phase}, 0), 0);
  // Deinterlace each field normally until the cadence is confirmed.
  return phase[1] >= ${j}.0 ? int(phase[0]) : 0;
}

bool isMixedPhase(int phase) {
  return phase == ${z} || phase == ${Ue};
}

/** Detect new combing in phase 4, whose cadence is inferred from previous repeats. */
bool movingComb(vec3 pixel, int x, int y) {
  vec3 above = fetch(uCur, x, y - 1);
  vec3 below = fetch(uCur, x, y + 1);
  vec3 comb = max(min(above, below) - pixel, pixel - max(above, below));
  // Phase 3 is a complete film frame, so use its vertical detail as the reference.
  // Preserve existing horizontal lines and interpolate only pixels with new combing.
  vec3 previous = fetch(uPrev, x, y);
  vec3 previousAbove = fetch(uPrev, x, y - 1);
  vec3 previousBelow = fetch(uPrev, x, y + 1);
  vec3 previousComb = max(min(previousAbove, previousBelow) - previous,
                          previous - max(previousAbove, previousBelow));
  return any(greaterThan(comb, max(previousComb, vec3(0.0)) + vec3(8.0 / 255.0)));
}

/**
 * Take a missing line from the field it was captured with, if there is one.
 *
 * A cut made after pulldown restarts the film cycle, and the phase is unknown
 * until two cycles have passed. Each field still has a partner from the same
 * film frame, and the partner can be found without knowing the phase. It is
 * the other field of this frame, or the adjoining field of a neighbouring
 * frame: the second field of the previous frame for a first field, the first
 * field of the next frame for a second field. The block is woven from
 * whichever candidate leaves it less combed. If neither leaves it clean, the
 * block is left to the filter, as in the film branch.
 *
 * Video has no partner, but a block that barely moves can look as if it had
 * one. So the neighbouring frames are used only shortly after film
 * (neighbours). Where the frames are found to hold one instant each, the
 * partner is always the frame's own other field. Both fields of a frame then
 * come out as the same picture, except in blocks that are combed as the frame
 * stands, which are filtered.
 */
bool matched(int x, int y, bool neighbours, out vec3 rgb) {
  ivec2 block = ivec2(x / ${g}, y / ${g});
  float standing = texelFetch(uComb, block, 0)[0];
  if (!neighbours) {
    if (standing > ${X}.0) return false;
    rgb = texelFetch(uCur, ivec2(x, y), 0).rgb;
    return true;
  }
  float adjoining = uSecond ? texelFetch(uCombAhead, block, 0)[1]
                            : texelFetch(uComb, block, 0)[1];
  if (min(standing, adjoining) > ${X}.0) return false;
  if (standing <= adjoining) {
    rgb = texelFetch(uCur, ivec2(x, y), 0).rgb;
  } else if (uSecond) {
    rgb = texelFetch(uNext, ivec2(x, y), 0).rgb;
  } else {
    rgb = texelFetch(uPrev, ivec2(x, y), 0).rgb;
  }
  return true;
}

/** Whether the detection found the two fields of each frame to be one instant. */
bool oneInstant() {
  return texelFetch(uFieldMetrics, ivec2(${p.instant}, 0), 0)[3] > 0.5;
}

const int DEBUG_BAR_CELL = 32;
const int DEBUG_BAR_WIDTH = DEBUG_BAR_CELL * 7;
const int DEBUG_BAR_HEIGHT = 16;

vec3 debugBar(int x) {
  int cell = x / DEBUG_BAR_CELL;
  bool lit = x % DEBUG_BAR_CELL >= DEBUG_BAR_CELL - 4;
  if (cell == 6) return lit || uSecond ? vec3(1.0, 0.0, 0.0) : vec3(0.0);
  return lit || same(cell) ? vec3(1.0) : vec3(0.0);
}

const int DIGIT_WIDTH = 24;
const int DIGIT_HEIGHT = 60;

bool digitLit(int digit, int x, int y) {
  bool a = y < 20;
  bool b = x >= 20 && y < 40;
  bool c = x >= 20 && y >= 40;
  bool d = y >= 56;
  bool e = x < 4 && y >= 40;
  bool f = x < 4 && y < 40;
  bool g = y >= 36 && y < 40;
  switch (digit) {
    case 1: return b || c;
    case 2: return a || b || d || e || g;
    case 3: return a || b || c || d || g;
    case 4: return b || c || f || g;
    case 5: return a || c || d || f || g;
    default: return false;
  }
}

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  int x = at.x;
  // The framebuffer counts its rows from the bottom and a frame from the top.
  int y = uSize.y - 1 - at.y;

  vec3 rgb;
  if (uFilm && uDebug && y < DEBUG_BAR_HEIGHT && x < DEBUG_BAR_WIDTH) {
    rgb = debugBar(x);
  } else if (uFilm && uDebug && x < DIGIT_WIDTH && y < DIGIT_HEIGHT && uPhase > 0) {
    rgb = digitLit(uPhase, x, y) ? vec3(1.0, 0.0, 0.0) : vec3(0.0);
  } else if (uFilm && !uSecond && detectedPhase() != 0) {
    bool mixed = isMixedPhase(detectedPhase());
    rgb = mixed && (y & 1) != firstParity()
      ? texelFetch(uPrev, ivec2(x, y), 0).rgb
      : texelFetch(uCur, ivec2(x, y), 0).rgb;
    // A block the weave would leave combed -- a cut, a fade or a telop that
    // does not follow the cadence -- is filtered like video instead.
    vec4 comb = texelFetch(uComb, ivec2(x / ${g}, y / ${g}), 0);
    bool combedBlock = (mixed ? comb[1] : comb[0]) > ${X}.0;
    if ((y & 1) != uParity &&
        (combedBlock || (detectedPhase() == 4 && movingComb(rgb, x, y))))
      rgb = filterPixel(uPrev, uCur, x, y);
  } else if ((y & 1) == uParity) {
    rgb = texelFetch(uCur, ivec2(x, y), 0).rgb;
  } else if ((uMatch || (uInstant && oneInstant())) && matched(x, y, uMatch, rgb)) {
    // Woven from the field that fits.
  } else if ((uParity ^ uTff) != 0) {
    // The first field of the frame: the moment it holds sits between the
    // previous frame and the second field of this one.
    rgb = filterPixel(uPrev, uCur, x, y);
  } else {
    rgb = filterPixel(uCur, uNext, x, y);
  }
  fragColor = vec4(rgb, 1.0);
}
`, D = { phase: 0, run: 0 };
function B(n, e, t) {
  return Object.fromEntries(
    Object.entries(t).map(([i, s]) => [
      i,
      n.getUniformLocation(e, s)
    ])
  );
}
class J {
  #t;
  #i;
  #e;
  #u;
  #v;
  #y;
  #s;
  #n;
  #A;
  #h;
  #b;
  /** The block comparisons of both fields, and the same folded most of the way. */
  #T = null;
  #P = null;
  /** The combed pixels of the frame measured last, one field's lines; see COMB_FLAGS_FRAGMENT_SHADER. */
  #o = null;
  /** Combed pixels per block of the frame being filtered, both ways of weaving it. */
  #a = null;
  /** Combed pixels per block of the frame after the one being filtered. */
  #d = null;
  /** The field metrics (see FIELD_METRICS) of this frame and the one before. */
  #c = null;
  /** Which of the two holds the newest metrics. */
  #r = 0;
  /** The metrics being read back asynchronously. */
  #m = null;
  #x = null;
  #D = 0;
  #$ = 0;
  /** The last metrics read back, laid out as FIELD_METRICS says. */
  metrics = new Float32Array(P * 4);
  #N = 0;
  #f = 0;
  constructor(e) {
    this.#t = e, this.#i = R(
      e,
      Oe,
      S
    ), this.#e = B(
      e,
      this.#i,
      ke
    ), this.#u = R(
      e,
      Xe,
      S
    ), this.#v = B(
      e,
      this.#u,
      Ge
    ), this.#y = R(
      e,
      We,
      S
    ), this.#s = B(e, this.#y, ze), this.#n = R(
      e,
      $e,
      S
    ), this.#A = B(
      e,
      this.#n,
      He
    ), this.#h = R(
      e,
      Ye,
      S
    ), this.#b = B(e, this.#h, Ve), y(e, this.#i, e.RGBA32F, 2), y(e, this.#u, e.RGBA32F, 2), y(e, this.#y, e.RGBA32F), y(e, this.#n, e.RG8), y(e, this.#h, e.RGBA32F);
  }
  /** The newest measurements, or null before any frame has been measured. */
  get texture() {
    return this.#c?.[this.#r]?.textures[0] ?? null;
  }
  /**
   * Combed pixels per block of the frame last measured by `measureComb`, or
   * null before one has been. See COMB_FLAGS_FRAGMENT_SHADER.
   */
  get combTexture() {
    return this.#a?.textures[0] ?? null;
  }
  /**
   * Combed pixels per block of the frame last measured with `ahead`, or null
   * before one has been.
   */
  get combAheadTexture() {
    return this.#d?.textures[0] ?? null;
  }
  /** The size of the frames to be measured, which sizes the block grid. */
  resize(e, t) {
    e === this.#N && t === this.#f || (this.#N = e, this.#f = t, this.#M());
  }
  /**
   * Forget the measurements: the next frame starts a cycle from nothing.
   * `keepInstant` keeps the one-instant score, for a gap in the frames when
   * the content has not changed.
   */
  reset(e = !1) {
    const t = this.#t;
    t.deleteSync(this.#x), this.#x = null, this.#D = 0;
    const i = this.#c?.[this.#r];
    if (!i) return;
    const s = e ? p.instant : P, r = new Float32Array(s * 4);
    for (let h = 0; h < p.phase; h++)
      r[h * 4 + 1] = 1;
    t.bindTexture(t.TEXTURE_2D, i.textures[0] ?? null), t.texSubImage2D(
      t.TEXTURE_2D,
      0,
      0,
      0,
      s,
      1,
      t.RGBA,
      t.FLOAT,
      r
    );
  }
  /**
   * Detect the pulldown phase of `cur`, the frame being filtered, against
   * `next`, and start reading it back. Only the two comparisons against the
   * next frame are measured; the rest are earlier ones moved along a frame.
   * `first` is the parity of the field that was captured first.
   *
   * The same pass scores whether the two fields of a frame are one instant,
   * from the comb counts of the frame as it stands. `measureComb` for this
   * frame must have run before this.
   */
  detect(e, t, i) {
    const s = this.#t;
    if (this.#N === 0 || this.#f === 0) return;
    this.#l();
    const r = this.#T, h = this.#P, o = this.#c;
    if (r === null || h === null || o === null) return;
    const A = o[this.#r], u = o[1 - this.#r];
    if (s.bindFramebuffer(s.FRAMEBUFFER, r.framebuffer), s.useProgram(this.#i), this.#g(0, e, this.#e.a), this.#g(1, t, this.#e.b), this.#g(2, A.textures[0], this.#e.fieldMetrics), s.uniform1i(this.#e.first, i), s.uniform2i(this.#e.size, this.#N, this.#f), s.viewport(0, 0, r.width, r.height), s.drawArrays(s.TRIANGLES, 0, 3), s.bindFramebuffer(s.FRAMEBUFFER, h.framebuffer), s.useProgram(this.#u), this.#g(0, r.textures[0], this.#v.second), this.#g(1, r.textures[1], this.#v.first), s.uniform2i(this.#v.size, r.width, r.height), s.viewport(0, 0, h.width, h.height), s.drawArrays(s.TRIANGLES, 0, 3), s.bindFramebuffer(s.FRAMEBUFFER, u.framebuffer), s.useProgram(this.#y), this.#g(0, A.textures[0], this.#s.previous), this.#g(1, h.textures[0], this.#s.second), this.#g(2, h.textures[1], this.#s.first), this.#g(3, this.#a?.textures[0], this.#s.comb), s.uniform2i(this.#s.size, h.width, h.height), s.viewport(0, 0, P, 1), s.drawArrays(s.TRIANGLES, 0, 3), this.#r = 1 - this.#r, this.#D++, this.#x !== null) {
      s.bindFramebuffer(s.FRAMEBUFFER, null);
      return;
    }
    this.#$ = this.#D, s.bindBuffer(s.PIXEL_PACK_BUFFER, this.#m), s.readPixels(0, 0, P, 1, s.RGBA, s.FLOAT, 0), s.bindBuffer(s.PIXEL_PACK_BUFFER, null), s.bindFramebuffer(s.FRAMEBUFFER, null), this.#x = s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE, 0), s.flush();
  }
  /**
   * Count the combing each way of weaving `cur`, the frame being filtered,
   * would leave: as it stands, and with `prev`'s second field. `first` is the
   * parity of the field that was captured first. With `ahead`, `prev` is the
   * frame being filtered and `cur` is the one after it, and the counts are
   * those of `cur`.
   */
  measureComb(e, t, i, s = !1) {
    const r = this.#t;
    if (this.#N === 0 || this.#f === 0) return;
    this.#l();
    const h = s ? this.#d : this.#a, o = this.#o;
    h === null || o === null || (r.bindFramebuffer(r.FRAMEBUFFER, o.framebuffer), r.useProgram(this.#n), this.#g(0, e, this.#A.prev), this.#g(1, t, this.#A.cur), r.uniform1i(this.#A.first, i), r.uniform2i(this.#A.size, this.#N, this.#f), r.viewport(0, 0, o.width, o.height), r.drawArrays(r.TRIANGLES, 0, 3), r.bindFramebuffer(r.FRAMEBUFFER, h.framebuffer), r.useProgram(this.#h), this.#g(0, o.textures[0], this.#b.flags), r.uniform2i(this.#b.size, o.width, o.height), r.viewport(0, 0, h.width, h.height), r.drawArrays(r.TRIANGLES, 0, 3), r.bindFramebuffer(r.FRAMEBUFFER, null));
  }
  /**
   * The phase of the last frame measured, once the GPU has handed it back,
   * and null while it is still on its way. It is handed back once.
   * `instant` is the one-instant verdict as of that frame. The filter reads
   * the same verdict from `texture` without waiting for the readback.
   */
  poll() {
    const e = this.#t, t = this.#x;
    if (t === null || this.#m === null) return null;
    switch (e.clientWaitSync(t, 0, 0)) {
      case e.ALREADY_SIGNALED:
      case e.CONDITION_SATISFIED:
        return e.bindBuffer(e.PIXEL_PACK_BUFFER, this.#m), e.getBufferSubData(e.PIXEL_PACK_BUFFER, 0, this.metrics), e.bindBuffer(e.PIXEL_PACK_BUFFER, null), e.deleteSync(t), this.#x = null, {
          phase: this.metrics[p.phase * 4] ?? 0,
          run: this.metrics[p.phase * 4 + 1] ?? 0,
          instant: (this.metrics[p.instant * 4 + 3] ?? 0) > 0.5,
          age: this.#D - this.#$
        };
      default:
        return null;
    }
  }
  destroy() {
    const e = this.#t;
    if (this.#M(), this.#c !== null) {
      for (const t of this.#c) N(e, t);
      this.#c = null;
    }
    e.deleteSync(this.#x), this.#x = null, e.deleteBuffer(this.#m), this.#m = null, e.deleteProgram(this.#i), e.deleteProgram(this.#u), e.deleteProgram(this.#y), e.deleteProgram(this.#n), e.deleteProgram(this.#h);
  }
  #g(e, t, i) {
    const s = this.#t;
    s.activeTexture(s.TEXTURE0 + e), s.bindTexture(s.TEXTURE_2D, t ?? null), s.uniform1i(i, e);
  }
  #M() {
    const e = this.#t;
    this.#T !== null && N(e, this.#T), this.#P !== null && N(e, this.#P), this.#o !== null && N(e, this.#o), this.#a !== null && N(e, this.#a), this.#d !== null && N(e, this.#d), this.#T = null, this.#P = null, this.#o = null, this.#a = null, this.#d = null;
  }
  /** Everything detect needs that is not there yet. */
  #l() {
    const e = this.#t;
    if (this.#T === null || this.#P === null || this.#o === null || this.#a === null || this.#d === null) {
      this.#M();
      const t = Math.ceil(this.#N / be), i = Math.ceil(this.#f / (Te * 2));
      this.#T = _(e, t, i, 2), this.#P = _(
        e,
        Math.ceil(t / L),
        Math.ceil(i / L),
        2
      ), this.#o = _(
        e,
        this.#N,
        Math.ceil(this.#f / 2),
        1,
        "marks"
      ), this.#a = _(
        e,
        Math.ceil(this.#N / g),
        Math.ceil(this.#f / g),
        1
      ), this.#d = _(
        e,
        Math.ceil(this.#N / g),
        Math.ceil(this.#f / g),
        1
      );
    }
    this.#c === null && (this.#c = [
      _(e, P, 1, 1),
      _(e, P, 1, 1)
    ], this.#r = 0, this.reset()), this.#m === null && (this.#m = e.createBuffer(), e.bindBuffer(e.PIXEL_PACK_BUFFER, this.#m), e.bufferData(
      e.PIXEL_PACK_BUFFER,
      this.metrics.byteLength,
      e.STREAM_COPY
    ), e.bindBuffer(e.PIXEL_PACK_BUFFER, null));
  }
}
function _(n, e, t, i, s = "floats") {
  const r = s === "marks", h = n.createFramebuffer();
  n.bindFramebuffer(n.FRAMEBUFFER, h);
  const o = [];
  for (let a = 0; a < i; a++) {
    const f = n.createTexture();
    n.bindTexture(n.TEXTURE_2D, f), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MIN_FILTER, n.NEAREST), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MAG_FILTER, n.NEAREST), n.texImage2D(
      n.TEXTURE_2D,
      0,
      r ? n.RG8 : n.RGBA32F,
      e,
      t,
      0,
      r ? n.RG : n.RGBA,
      r ? n.UNSIGNED_BYTE : n.FLOAT,
      null
    ), n.framebufferTexture2D(
      n.FRAMEBUFFER,
      n.COLOR_ATTACHMENT0 + a,
      n.TEXTURE_2D,
      f,
      0
    ), o.push(f);
  }
  n.drawBuffers(o.map((a, f) => n.COLOR_ATTACHMENT0 + f));
  const A = n.checkFramebufferStatus(n.FRAMEBUFFER) === n.FRAMEBUFFER_COMPLETE;
  n.bindFramebuffer(n.FRAMEBUFFER, null);
  const u = { framebuffer: h, textures: o, width: e, height: t };
  if (!A)
    throw N(n, u), new Error("failed to allocate framebuffer");
  return u;
}
function N(n, { framebuffer: e, textures: t }) {
  n.deleteFramebuffer(e);
  for (const i of t) n.deleteTexture(i);
}
function ee(n) {
  return Number.isInteger(n) && n > 0;
}
function je(n) {
  const {
    timestamp: e,
    duration: t,
    width: i,
    height: s,
    displayWidth: r,
    displayHeight: h,
    data: o,
    planes: A,
    matrix: u
  } = n;
  if (!Number.isFinite(e) || !(t > 0) || !Number.isFinite(t))
    throw new TypeError(`invalid picture timing ${e}+${t}`);
  if (!ee(i) || !ee(s))
    throw new TypeError(`invalid picture size ${i}x${s}`);
  if (!(r > 0) || !(h > 0))
    throw new TypeError(
      `invalid display size ${r}x${h}`
    );
  if (u !== "bt709" && u !== "bt601")
    throw new TypeError(`unknown matrix ${String(u)}`);
  if (A.length !== 3) throw new TypeError("a picture has three planes");
  for (let a = 0; a < 3; a++) {
    const f = a === 0 ? i : Math.ceil(i / 2), d = a === 0 ? s : Math.ceil(s / 2), { offset: l, stride: c } = A[a];
    if (!Number.isInteger(l) || l < 0 || !Number.isInteger(c) || c < f || l + c * (d - 1) + f > o.byteLength)
      throw new TypeError(
        `plane ${a} at ${l} with stride ${c} does not fit ${f}x${d} samples in ${o.byteLength} bytes`
      );
  }
}
function te(n, e) {
  const t = 1 - n - e;
  return Float32Array.of(
    2 * (1 - n),
    2 * (1 - e) * e / t,
    2 * (1 - n) * n / t,
    2 * (1 - e)
  );
}
const qe = {
  bt709: te(0.2126, 0.0722),
  bt601: te(0.299, 0.114)
}, Ke = `#version 300 es
precision highp float;
precision highp int;

uniform highp sampler2D uLuma;
uniform highp sampler2D uCb;
uniform highp sampler2D uCr;
/** Whether chroma rows belong alternately to the two fields. */
uniform bool uInterlaced;
uniform vec4 uMatrix;

out vec4 fragColor;

/** Position of luma column x in chroma columns. */
float chromaColumn(int x) {
  return float(x) * 0.5;
}

/** Position of luma row y in chroma rows, progressive. */
float chromaRow(int y) {
  return float(y) * 0.5 - 0.25;
}

/** Position of luma row y among the chroma rows of its own field. */
float chromaFieldRow(int y) {
  return (float(y >> 1) - 0.25 - 0.5 * float(y & 1)) * 0.5;
}

vec2 tap(int x, int y) {
  return vec2(texelFetch(uCb, ivec2(x, y), 0).r, texelFetch(uCr, ivec2(x, y), 0).r);
}

vec2 chroma(int x, int y, int width, int height) {
  float u = clamp(chromaColumn(x), 0.0, float(width - 1));
  int x0 = int(u);
  int x1 = min(x0 + 1, width - 1);
  float wx = u - float(x0);
  int y0;
  int y1;
  float wy;
  if (uInterlaced) {
    int parity = y & 1;
    int rows = (height + 1 - parity) >> 1;
    float v = clamp(chromaFieldRow(y), 0.0, float(rows - 1));
    int row = int(v);
    y0 = 2 * row + parity;
    y1 = 2 * min(row + 1, rows - 1) + parity;
    wy = v - float(row);
  } else {
    float v = clamp(chromaRow(y), 0.0, float(height - 1));
    y0 = int(v);
    y1 = min(y0 + 1, height - 1);
    wy = v - float(y0);
  }
  return mix(mix(tap(x0, y0), tap(x1, y0), wx), mix(tap(x0, y1), tap(x1, y1), wx), wy);
}

/** Limited-range YCbCr, as texture values, to full-range RGB. */
vec3 rgb(float luma, vec2 c) {
  float l = (luma * 255.0 - 16.0) / 219.0;
  float b = (c.x * 255.0 - 128.0) / 224.0;
  float r = (c.y * 255.0 - 128.0) / 224.0;
  return clamp(vec3(l + uMatrix.x * r, l - uMatrix.y * b - uMatrix.z * r, l + uMatrix.w * b), 0.0, 1.0);
}

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  ivec2 size = textureSize(uCb, 0);
  fragColor = vec4(rgb(texelFetch(uLuma, at, 0).r, chroma(at.x, at.y, size.x, size.y)), 1.0);
}
`;
class Je {
  #t;
  #i;
  #e;
  #u;
  #v;
  #y;
  #s;
  #n;
  #A = [];
  #h = 0;
  #b = 0;
  /** Whether the target format was found renderable since the last resize. */
  #T = !1;
  constructor(e) {
    this.#t = e, this.#i = R(e, Ke, S), this.#e = e.getUniformLocation(this.#i, "uLuma"), this.#u = e.getUniformLocation(this.#i, "uCb"), this.#v = e.getUniformLocation(this.#i, "uCr"), this.#y = e.getUniformLocation(this.#i, "uInterlaced"), this.#s = e.getUniformLocation(this.#i, "uMatrix"), this.#n = e.createFramebuffer(), y(e, this.#i, e.RGBA8);
  }
  /** Allocate the plane textures for pictures of this luma size. */
  resize(e, t) {
    const i = this.#t;
    for (const s of this.#A) i.deleteTexture(s);
    this.#A = [];
    for (let s = 0; s < 3; s++) {
      const r = i.createTexture();
      i.bindTexture(i.TEXTURE_2D, r), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.NEAREST), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.NEAREST), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE), i.texStorage2D(
        i.TEXTURE_2D,
        1,
        i.R8,
        s === 0 ? e : Math.ceil(e / 2),
        s === 0 ? t : Math.ceil(t / 2)
      ), this.#A.push(r);
    }
    this.#h = e, this.#b = t, this.#T = !1;
  }
  /**
   * Upload the picture's planes and draw its RGB into `target`, a texture of
   * the size last given to resize(). Throws if `target` cannot be drawn into.
   */
  convert(e, t) {
    const i = this.#t, s = new Uint8Array(e.data);
    i.pixelStorei(i.UNPACK_ALIGNMENT, 1);
    for (let r = 0; r < 3; r++) {
      const { offset: h, stride: o } = e.planes[r];
      i.bindTexture(i.TEXTURE_2D, this.#A[r]), i.pixelStorei(i.UNPACK_ROW_LENGTH, o), i.texSubImage2D(
        i.TEXTURE_2D,
        0,
        0,
        0,
        r === 0 ? this.#h : Math.ceil(this.#h / 2),
        r === 0 ? this.#b : Math.ceil(this.#b / 2),
        i.RED,
        i.UNSIGNED_BYTE,
        s,
        h
      );
    }
    if (i.pixelStorei(i.UNPACK_ROW_LENGTH, 0), i.pixelStorei(i.UNPACK_ALIGNMENT, 4), i.bindFramebuffer(i.FRAMEBUFFER, this.#n), i.framebufferTexture2D(
      i.FRAMEBUFFER,
      i.COLOR_ATTACHMENT0,
      i.TEXTURE_2D,
      t,
      0
    ), !this.#T) {
      if (i.checkFramebufferStatus(i.FRAMEBUFFER) !== i.FRAMEBUFFER_COMPLETE)
        throw i.bindFramebuffer(i.FRAMEBUFFER, null), new Error("decoded pictures cannot be drawn into RGBA8");
      this.#T = !0;
    }
    i.useProgram(this.#i);
    for (let r = 0; r < 3; r++)
      i.activeTexture(i.TEXTURE0 + r), i.bindTexture(i.TEXTURE_2D, this.#A[r]);
    i.uniform1i(this.#e, 0), i.uniform1i(this.#u, 1), i.uniform1i(this.#v, 2), i.uniform1i(this.#y, e.interlaced ? 1 : 0), i.uniform4fv(this.#s, qe[e.matrix]), i.viewport(0, 0, this.#h, this.#b), i.drawArrays(i.TRIANGLES, 0, 3), i.activeTexture(i.TEXTURE0), i.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  destroy() {
    const e = this.#t;
    for (const t of this.#A) e.deleteTexture(t);
    this.#A = [], e.deleteFramebuffer(this.#n), e.deleteProgram(this.#i);
  }
}
const ie = 250, x = 4, et = 0.01, tt = 100, it = 250, se = 0.5, F = 2;
class st {
  /**
   * The position is #media + #rate * (wall - #wall) / 1000 seconds. It is
   * NaN between a hold and the reading after it, when it is not known.
   */
  #t = 0;
  #i = Number.NaN;
  /** The playback rate while running, 0 while held. */
  #e = 0;
  #u = 1;
  /** Whether the clock waits for the readings to show playing before it runs. */
  #v = !0;
  /** The last reading, and the wall time at which it was first seen. */
  #y = Number.NaN;
  #s = 0;
  /** While waiting: whether the last reading was a change, not where the clock was held. */
  #n = !1;
  /** Wall time between the last reading that changed and the reading before it. */
  #A = 0;
  /** Wall time of the last reading taken, changed or not. */
  #h = 0;
  #b = Number.NaN;
  /** Wall time of the last correction. */
  #T = 0;
  /** The highest error of a reading, in media seconds, per bucket; the last is the newest. */
  #P = new Float64Array(x);
  #o = 0;
  /** Whether the next reading holds the clock, as hold() asks. */
  #a = !0;
  /**
   * The longest the reading was seen unchanged before a change that moved it
   * as playing does, in media seconds, per BUCKET_MS of running; the last is
   * the newest. NaN for a bucket the clock has not run through.
   */
  #d = new Float64Array(x).fill(Number.NaN);
  /** Running time, in wall milliseconds, counted into the newest bucket of #stands. */
  #c = 0;
  /**
   * While running on a start that is still to be confirmed, which is any
   * start where the reading steps: the wall time by which the reading has to
   * change again for the start to hold. 0 otherwise.
   */
  #r = 0;
  /**
   * Whether a start still to be confirmed was taken back, so that the clock
   * does not run on a first change again before a start has held.
   */
  #m = !1;
  /** While waiting: whether the last change came at playing pace. */
  #x = !1;
  /** While waiting after a stop on a standstill, until the reading changes. */
  #D = !1;
  /**
   * How far ahead of the sound the reading's first change was, in wall
   * milliseconds, at the last starts whose reading moved at the first
   * reading after the element was stopped, oldest overwritten first. NaN
   * until there have been that many.
   */
  #$ = new Float64Array(3).fill(Number.NaN);
  #N = 0;
  /**
   * While waiting after the element was stopped: where it was held. NaN
   * otherwise, and after a change between two rates it plays at.
   */
  #f = Number.NaN;
  /** The reading's first change after that hold, and when it was seen. */
  #g = Number.NaN;
  #M = Number.NaN;
  /**
   * While waiting: the lead the sound is worked out with, or NaN where the
   * position is the reading.
   */
  #l = Number.NaN;
  /** Whether the reading has stood since its first change, while the lead is in use. */
  #X = !1;
  /** A reading that stood and then moved on at playing pace, while the lead is in use. */
  #he = Number.NEGATIVE_INFINITY;
  /** The position at `wall`, in media seconds, or NaN while not known. */
  at(e) {
    return this.#v && !Number.isNaN(this.#l) && !Number.isNaN(this.#i) ? this.#K(e) : this.#i + this.#e * (e - this.#t) / 1e3;
  }
  /**
   * Where the sound is at `wall` while the clock waits on a reading known to
   * lead it: where the reading's first change was, less the lead, playing on
   * from there. Not before where the element was held, from where the sound
   * starts. Not past the reading and the time since it was read, which is the
   * furthest the element can be. Not behind a reading that stood and moved
   * on at playing pace, which is where the sound was when it moved.
   */
  #K(e) {
    const t = this.#u, i = this.#g + t * (e - this.#M - this.#l) / 1e3, s = this.#y + t * (e - this.#h) / 1e3;
    return Math.max(
      this.#he,
      Math.min(s, Math.max(this.#f, i))
    );
  }
  /** The rate the clock advances at: the playback rate, or 0 while held. */
  get rate() {
    return this.#e;
  }
  /**
   * Where the clock was last put by a reading instead of running there: at a
   * hold, or on a reading too far from it. Playback has been continuous from
   * here, so nothing that ended at or before it has been due since. NaN
   * before the first reading.
   */
  get origin() {
    return this.#b;
  }
  /**
   * Stop at the next reading and wait for the readings to show playing: a
   * seek, a pause or a stall the element has reported. Readings taken across
   * the event say nothing about the position after it.
   */
  hold() {
    this.#a = !0, this.#i = Number.NaN, this.#e = 0;
  }
  /**
   * Take a reading of `currentTime` made at `wall`. `playing` is whether the
   * element is playing at all: not paused, seeking or ended. Returns whether
   * the clock started running again from this reading.
   */
  observe(e, t, i, s) {
    const r = e - this.#h;
    if (this.#h = e, !s || i === 0 || this.#a || i !== this.#u) {
      const v = i !== 0 && (!s || this.#u === 0 || i === this.#u);
      return this.#a = !1, this.#u = i, this.#ee(e, t), v && (this.#f = t), !1;
    }
    const h = this.#r !== 0;
    if (!this.#v && !h && this.#pe(r), t === this.#y) {
      if (this.#v)
        return Number.isNaN(this.#l) || (this.#X = !0), !1;
      if (h)
        return e > this.#r && (this.#m = !0, this.#O(e, t, !0)), !1;
      const v = this.#C(i), I = Number.isNaN(v) ? it : v + r + F;
      return e - this.#s > I && this.#O(e, t, !Number.isNaN(v)), !1;
    }
    const o = (t - this.#y) * 1e3 / i, A = e - this.#s, u = A - r, a = this.#A;
    this.#y = t, this.#s = e, this.#A = r;
    const f = o <= A + a + F, d = o >= A * se && f;
    if (this.#v) {
      const v = !this.#n;
      if (this.#n = !0, v && !Number.isNaN(this.#f) && u <= F) {
        this.#g = t, this.#M = e;
        const q = this.#Q();
        this.#l = q > r + F ? q : Number.NaN;
      } else this.#X && o >= r * se && o <= r + a + F && (this.#he = t);
      this.#D && !v && d && this.#k(u, i), this.#D = !1;
      const I = this.#se(i, r);
      if (!v && d) {
        if (I || this.#x)
          return this.#m = !1, this.#Y(
            e,
            t,
            i,
            r,
            I
          ), !0;
        this.#x = !0;
      } else if (this.#x = !1, v && !this.#m && I && o > 0 && f)
        return this.#Y(
          e,
          t,
          i,
          r,
          !0
        ), !0;
      return this.#t = e, this.#i = t, !1;
    }
    if (h) {
      if (!d)
        return this.#m = !0, this.#ee(e, t), !1;
      this.#r = 0, this.#m = !1;
    } else d && this.#k(u, i);
    const l = t - this.at(e);
    if (Math.abs(l) > tt / 1e3 * i)
      return this.#b = t, this.#I(e, t), !0;
    const c = this.#P;
    e - this.#o >= ie ? (c.copyWithin(0, 1), c[x - 1] = l, this.#o = e) : c[x - 1] = Math.max(c[x - 1], l);
    let m = c[0];
    for (let v = 1; v < x; v++)
      m = Math.max(m, c[v]);
    const E = et * i * (e - this.#T) / 1e3, b = Math.max(-E, Math.min(E, m));
    this.#T = e, this.#i += b;
    for (let v = 0; v < x; v++)
      c[v] = c[v] - b;
    return !1;
  }
  /**
   * Count running time towards the window of #stands. The window advances
   * only while the clock runs, so holds and seeks in quick succession keep
   * what the playing before them showed.
   */
  #pe(e) {
    this.#c += e, !(this.#c < ie) && (this.#d.copyWithin(0, 1), this.#d[x - 1] = 0, this.#c = 0);
  }
  /**
   * Run from a reading that has just changed. Where the reading steps, the
   * start holds only if the next change comes within the longest stand seen
   * and one reading more.
   */
  #Y(e, t, i, s, r) {
    Number.isNaN(this.#M) || (this.#$[this.#N++ % this.#$.length] = (this.#g - t) * 1e3 / i + (e - this.#M)), this.#I(e, t), r && (this.#r = e + this.#C(i) + s + F);
  }
  /**
   * Stop a running clock on a reading that has stood too long, keeping when
   * the reading was first seen where its updates are known: the change that
   * ends the standstill is then judged over the whole time the reading
   * stood. An update that was merely late moves as far as that time; where
   * the reading steps it starts the clock again at once, and where it follows
   * the element the next change at playing pace does. A standstill of the
   * element moves less, and the clock waits.
   */
  #O(e, t, i) {
    const s = this.#s;
    this.#ee(e, t), i && (this.#s = s, this.#n = !0, this.#D = !0);
  }
  /** Note that the reading stood `stood` wall milliseconds between two updates. */
  #k(e, t) {
    const i = this.#d[x - 1], s = e * t / 1e3;
    this.#d[x - 1] = Number.isNaN(i) ? s : Math.max(i, s);
  }
  /**
   * Whether the element updates its reading in steps: in each whole bucket
   * of the last second of running the reading stood, between two updates,
   * for longer than readings taken close together and at least as long as
   * the time between readings. One reading that happened to repeat does not
   * make it so.
   */
  #se(e, t) {
    let i = Number.POSITIVE_INFINITY;
    for (let r = 0; r < x - 1; r++) {
      const h = this.#d[r];
      if (Number.isNaN(h)) return !1;
      i = Math.min(i, h);
    }
    const s = i * 1e3 / e;
    return s > F && s + F >= t;
  }
  /**
   * The longest the reading was seen to stand between updates over the last
   * second of running, in wall milliseconds at `playbackRate`. NaN until the
   * clock has run through a whole bucket: the newest one is still filling.
   */
  #C(e) {
    let t = Number.NaN;
    for (let s = 0; s < x - 1; s++) {
      const r = this.#d[s];
      Number.isNaN(r) || (t = Number.isNaN(t) ? r : Math.max(t, r));
    }
    if (Number.isNaN(t)) return t;
    const i = this.#d[x - 1];
    return Number.isNaN(i) || (t = Math.max(t, i)), t * 1e3 / e;
  }
  /**
   * The lead of the last starts, the middle of them, so that one start the
   * element made differently does not move it. NaN until there have been
   * enough.
   */
  #Q() {
    const [e, t, i] = this.#$;
    return Number.isNaN(e) || Number.isNaN(t) || Number.isNaN(i) ? Number.NaN : Math.max(Math.min(e, t), Math.min(Math.max(e, t), i));
  }
  #ee(e, t) {
    this.#f = Number.NaN, this.#g = Number.NaN, this.#M = Number.NaN, this.#l = Number.NaN, this.#X = !1, this.#he = Number.NEGATIVE_INFINITY, this.#D = !1, this.#x = !1, this.#r = 0, this.#t = e, this.#i = t, this.#e = 0, this.#v = !0, this.#n = !1, this.#y = t, this.#s = e, this.#b = t;
  }
  #I(e, t) {
    this.#M = Number.NaN, this.#l = Number.NaN, this.#r = 0, this.#t = e, this.#i = t, this.#e = this.#u, this.#v = !1, this.#T = e, this.#o = e, this.#P.fill(Number.NEGATIVE_INFINITY), this.#P[x - 1] = 0;
  }
}
const U = 16, rt = 6, nt = `#version 300 es
precision highp float;
uniform sampler2D uTake;
uniform sampler2D uReference;
out vec4 fragColor;

void main() {
  // The caller compares sizes taken from the element. Those can briefly differ
  // from the uploaded picture when the stream changes resolution, so compare
  // the texture sizes here too. Different sizes count as changed.
  if (textureSize(uTake, 0) != textureSize(uReference, 0)) {
    fragColor = vec4(1.0);
    return;
  }
  // Each cell samples every texel it covers, so a change anywhere in the picture is detected.
  // Edge cells clamp and re-read their last row or column.
  ivec2 last = textureSize(uTake, 0) - 1;
  ivec2 origin = ivec2(gl_FragCoord.xy) * ${U};
  vec3 difference = vec3(0.0);
  for (int y = 0; y < ${U}; y++) {
    for (int x = 0; x < ${U}; x++) {
      ivec2 at = min(origin + ivec2(x, y), last);
      difference = max(
        difference,
        abs(texelFetch(uTake, at, 0).rgb - texelFetch(uReference, at, 0).rgb)
      );
    }
  }
  fragColor = vec4(difference, 1.0);
}
`;
class ht {
  #t;
  #i;
  #e = null;
  #u = null;
  /** Textures available for the next take. */
  #v = [];
  #y = 0;
  /** Readback buffers available for the next comparison. */
  #s = [];
  #n = new Uint8Array(0);
  /** Takes still held, oldest first. */
  #A = [];
  /** The newest take. The next take is compared with it. */
  #h = null;
  #b = 0;
  constructor(e, t) {
    this.#t = e, this.#i = t;
  }
  take() {
    const e = this.#t, t = this.#v.pop() ?? this.#a();
    if (t === null) return null;
    const i = this.#i.videoWidth, s = this.#i.videoHeight;
    e.bindTexture(e.TEXTURE_2D, t);
    try {
      e.texImage2D(
        e.TEXTURE_2D,
        0,
        e.RGBA,
        e.RGBA,
        e.UNSIGNED_BYTE,
        this.#i
      );
    } catch (o) {
      throw this.#v.push(t), o;
    }
    const r = {
      id: ++this.#b,
      texture: t,
      width: i,
      height: s,
      changed: null,
      fence: null,
      buffer: null,
      reported: !1
    }, h = this.#h;
    return h === null || h.width !== i || h.height !== s ? r.changed = !0 : this.#T(r, h), this.#h = r, this.#A.push(r), r.id;
  }
  settle() {
    const e = this.#t, t = this.#A.find((i) => !i.reported);
    if (t === void 0 || t === this.#h) return null;
    if (t.changed === null) {
      const { fence: i, buffer: s } = t;
      if (i === null || s === null) return null;
      const r = e.clientWaitSync(i, 0, 0);
      if (r !== e.ALREADY_SIGNALED && r !== e.CONDITION_SATISFIED)
        return null;
      this.#n.byteLength < s.bytes && (this.#n = new Uint8Array(s.bytes));
      const h = this.#n.subarray(0, s.bytes);
      e.bindBuffer(e.PIXEL_PACK_BUFFER, s.buffer), e.getBufferSubData(e.PIXEL_PACK_BUFFER, 0, h), e.bindBuffer(e.PIXEL_PACK_BUFFER, null), t.changed = ot(h), this.#P(t);
    }
    return t.reported = !0, { id: t.id, changed: t.changed };
  }
  /**
   * Give the texture of a reported take to the caller and accept a texture in
   * exchange. The replacement becomes available for later takes.
   */
  adopt(e, t) {
    const i = this.#A.findIndex((r) => r.id === e), s = this.#A[i];
    if (s === void 0 || !s.reported)
      throw new Error(`picture ${e} is not available to adopt`);
    return this.#A.splice(i, 1), this.#v.push(t), s.texture;
  }
  release(e) {
    const t = this.#A.findIndex((s) => s.id === e), i = this.#A[t];
    i !== void 0 && (this.#A.splice(t, 1), this.#o(i));
  }
  reset() {
    const e = this.#A;
    this.#A = [], this.#h = null;
    for (const t of e)
      this.#P(t), this.#o(t);
  }
  destroy() {
    const e = this.#t;
    this.reset();
    for (const t of this.#v) e.deleteTexture(t);
    this.#v = [], this.#y = 0;
    for (const { buffer: t } of this.#s) e.deleteBuffer(t);
    this.#s = [], this.#r(), this.#e !== null && e.deleteProgram(this.#e), this.#e = null;
  }
  /** Compare a take with the reference on the GPU and start reading back the result. */
  #T(e, t) {
    const i = this.#t, s = Math.ceil(e.width / U), r = Math.ceil(e.height / U), h = this.#c(s, r), o = this.#m(s * r * 4);
    this.#e ??= this.#d(), i.bindFramebuffer(i.FRAMEBUFFER, h.framebuffer), i.useProgram(this.#e), i.activeTexture(i.TEXTURE1), i.bindTexture(i.TEXTURE_2D, t.texture), i.activeTexture(i.TEXTURE0), i.bindTexture(i.TEXTURE_2D, e.texture), i.viewport(0, 0, s, r), i.drawArrays(i.TRIANGLES, 0, 3), i.bindBuffer(i.PIXEL_PACK_BUFFER, o.buffer), i.readPixels(0, 0, s, r, i.RGBA, i.UNSIGNED_BYTE, 0), i.bindBuffer(i.PIXEL_PACK_BUFFER, null), i.bindFramebuffer(i.FRAMEBUFFER, null), e.fence = i.fenceSync(i.SYNC_GPU_COMMANDS_COMPLETE, 0), e.buffer = o, i.flush();
  }
  /** Release the fence and readback buffer of a comparison, whether or not it was read. */
  #P(e) {
    const t = this.#t;
    e.fence !== null && t.deleteSync(e.fence), e.fence = null;
    const i = e.buffer;
    if (e.buffer = null, i === null) return;
    const s = this.#u;
    s !== null && i.bytes === s.width * s.height * 4 ? this.#s.push(i) : t.deleteBuffer(i.buffer);
  }
  /**
   * Return the texture of a removed take to the pool. This is safe because a
   * later take has replaced it as the reference and the comparison that read
   * it has been issued.
   */
  #o(e) {
    this.#v.push(e.texture);
  }
  #a() {
    if (this.#y === rt) return null;
    const e = this.#t, t = e.createTexture();
    return e.bindTexture(e.TEXTURE_2D, t), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.NEAREST), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, e.NEAREST), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE), this.#y++, t;
  }
  #d() {
    const e = this.#t, t = R(e, nt, S);
    return e.useProgram(t), e.uniform1i(e.getUniformLocation(t, "uTake"), 0), e.uniform1i(e.getUniformLocation(t, "uReference"), 1), t;
  }
  #c(e, t) {
    const i = this.#t, s = this.#u;
    if (s?.width === e && s.height === t) return s;
    this.#r();
    for (const { buffer: A } of this.#s) i.deleteBuffer(A);
    this.#s = [];
    const r = i.createTexture();
    i.bindTexture(i.TEXTURE_2D, r), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.NEAREST), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.NEAREST), i.texImage2D(
      i.TEXTURE_2D,
      0,
      i.RGBA8,
      e,
      t,
      0,
      i.RGBA,
      i.UNSIGNED_BYTE,
      null
    );
    const h = i.createFramebuffer();
    i.bindFramebuffer(i.FRAMEBUFFER, h), i.framebufferTexture2D(
      i.FRAMEBUFFER,
      i.COLOR_ATTACHMENT0,
      i.TEXTURE_2D,
      r,
      0
    ), i.bindFramebuffer(i.FRAMEBUFFER, null);
    const o = { framebuffer: h, texture: r, width: e, height: t };
    return this.#u = o, o;
  }
  #r() {
    const e = this.#t;
    this.#u !== null && (e.deleteFramebuffer(this.#u.framebuffer), e.deleteTexture(this.#u.texture), this.#u = null);
  }
  #m(e) {
    const t = this.#s.pop();
    if (t !== void 0) return t;
    const i = this.#t, s = i.createBuffer();
    return i.bindBuffer(i.PIXEL_PACK_BUFFER, s), i.bufferData(i.PIXEL_PACK_BUFFER, e, i.STREAM_COPY), i.bindBuffer(i.PIXEL_PACK_BUFFER, null), { buffer: s, bytes: e };
  }
}
function ot(n) {
  for (let e = 0; e < n.length; e += 4)
    if (n[e] !== 0 || n[e + 1] !== 0 || n[e + 2] !== 0)
      return !0;
  return !1;
}
const xe = [
  "mozParsedFrames",
  "mozDecodedFrames",
  "mozPresentedFrames",
  "mozPaintedFrames"
];
function ge(n) {
  return xe.every((e) => e in n);
}
function at(n) {
  return n.ownerDocument?.defaultView?.performance.timeOrigin ?? performance.timeOrigin;
}
function At() {
  return typeof HTMLVideoElement < "u" && (ge(HTMLVideoElement.prototype) || typeof HTMLVideoElement.prototype.requestVideoFrameCallback == "function");
}
const ut = 250, $ = 500, lt = 1.75, ct = 3, ft = 200;
class dt {
  #t;
  #i;
  #e;
  /** The watch that owns the takes in #taken. */
  #u = null;
  /** Takes whose results are pending, oldest first. */
  #v = [];
  /** Frame count on the picture-watching path, reported as `presentedFrames`. */
  #y = 0;
  #s = null;
  /** Consecutive unchanged results for takes made at rest. */
  #n = 0;
  /** When the last delivered take was made, and the painted count when it was delivered. */
  #A = null;
  #h = null;
  #b = null;
  #T = null;
  #P = null;
  #o = null;
  #a = !0;
  #d = null;
  #c = null;
  #r = 0;
  #m;
  #x;
  #D = null;
  #$ = null;
  #N = null;
  #f = null;
  #g = 0;
  #M = [];
  #l = [];
  constructor(e, t) {
    if (this.#t = e, this.#e = t, this.#i = ge(e) ? e : null, this.#m = this.#i === null && typeof VideoFrame < "u", this.#x = this.#m && e.playbackRate > 1, this.#i) {
      for (const i of ["emptied", "seeking", "seeked"])
        e.addEventListener(i, this.#k);
      for (const i of ["pause", "playing", "waiting", "ratechange"])
        e.addEventListener(i, this.#O);
    }
    if (this.#m)
      for (const i of [
        "loadeddata",
        "playing",
        "pause",
        "ended",
        "seeking",
        "seeked",
        "emptied",
        "ratechange"
      ])
        e.addEventListener(i, this.#he);
  }
  /** Whether acquisition uses the captured pictures' own timestamps. */
  get captureDriven() {
    return this.#x;
  }
  request(e) {
    if (this.#T === null) {
      if (this.#T = e, this.#x) {
        this.#K();
        return;
      }
      this.#b = this.#i ? requestAnimationFrame(this.#ee) : this.#t.requestVideoFrameCallback(this.#C);
    }
  }
  cancel() {
    this.#b !== null && (this.#i ? cancelAnimationFrame(this.#b) : this.#t.cancelVideoFrameCallback(this.#b)), this.#b = null, this.#T = null, this.#D?.(), this.#D = null, this.#N !== null && this.#t.cancelVideoFrameCallback(this.#N), this.#N = null, this.#X(), this.#f = null, this.#M = [], this.#x = this.#m && this.#t.playbackRate > 1, this.#k();
  }
  destroy() {
    this.cancel();
    for (const e of ["emptied", "seeking", "seeked"])
      this.#t.removeEventListener(e, this.#k);
    for (const e of ["pause", "playing", "waiting", "ratechange"])
      this.#t.removeEventListener(e, this.#O);
    for (const e of [
      "loadeddata",
      "playing",
      "pause",
      "ended",
      "seeking",
      "seeked",
      "emptied",
      "ratechange"
    ])
      this.#t.removeEventListener(e, this.#he);
  }
  /** Deliver pending input on the rendering window's refresh, before drawing. */
  flush(e) {
    if (this.#x)
      for (this.#t.ownerDocument !== this.#$ && (this.#D?.(), this.#D = null, this.#K()); this.#l.length > 0 && this.#T !== null; ) {
        const t = this.#l.shift(), i = t.frame;
        try {
          this.#Q(e, {
            width: i.visibleRect?.width ?? i.codedWidth,
            height: i.visibleRect?.height ?? i.codedHeight,
            mediaTime: i.timestamp / 1e6,
            presentedFrames: t.count,
            // A picture held until this refresh is scheduled no earlier than now.
            expectedDisplayTime: Math.max(t.at, e),
            timeOrigin: performance.timeOrigin,
            frame: i
          });
        } finally {
          i.close();
        }
      }
  }
  #X() {
    for (const e of this.#l) e.frame.close();
    this.#l = [];
  }
  #he = (e) => {
    const t = this.#m && this.#t.playbackRate > 1;
    if (t !== this.#x) {
      const i = this.#T;
      this.cancel(), this.#x = t, i !== null && this.request(i);
      return;
    }
    ["seeking", "seeked", "emptied", "ratechange"].includes(e.type) && (this.#f = null, this.#M = []), this.#x && ((e.type === "pause" || e.type === "ended") && this.flush(performance.now()), this.#X(), this.#D?.(), this.#D = null, this.#T !== null && this.#K());
  };
  #K() {
    if (!this.#x || this.#D !== null || this.#T === null || (this.#t.paused || this.#t.ended) && this.#f !== null)
      return;
    this.#N === null && typeof this.#t.requestVideoFrameCallback == "function" && (this.#N = this.#t.requestVideoFrameCallback(
      this.#pe
    ));
    const e = Math.max(4, 8 / Math.max(1, this.#t.playbackRate)), t = this.#t.ownerDocument?.defaultView;
    if (this.#$ = this.#t.ownerDocument, t) {
      const i = t.setTimeout(this.#Y, e);
      this.#D = () => t.clearTimeout(i);
    } else {
      const i = setTimeout(this.#Y, e);
      this.#D = () => clearTimeout(i);
    }
  }
  #pe = () => {
    this.#N = null, this.#D?.(), this.#D = null, this.#Y();
  };
  #Y = () => {
    this.#D = null;
    const e = this.#t;
    if (this.#T === null) return;
    if (e.readyState < 2 || e.seeking) {
      this.#K();
      return;
    }
    let t;
    try {
      t = new VideoFrame(e);
    } catch (i) {
      if (!(i instanceof DOMException) || i.name !== "InvalidStateError")
        throw i;
      this.#K();
      return;
    }
    if (t.timestamp === this.#f)
      t.close();
    else {
      let i = 1;
      if (this.#f !== null) {
        const s = t.timestamp - this.#f;
        if (s > 1e3 && s < 25e4 && (this.#M.push(s), this.#M.length > 7 && this.#M.shift()), s > 0 && this.#M.length > 0) {
          const r = [...this.#M].sort((o, A) => o - A), h = r[Math.floor(r.length / 2)];
          i = Math.max(1, Math.round(s / h));
        }
      }
      for (this.#f = t.timestamp, this.#g += i, this.#l.push({
        frame: t,
        at: performance.now(),
        count: this.#g
      }); this.#l.length > 4; ) this.#l.shift().frame.close();
    }
    this.#K();
  };
  #O = () => {
    this.#d = null, this.#c = null, this.#r = 0;
  };
  #k = () => {
    this.#P = null, this.#o = null, this.#a = !0, this.#se(), this.#O();
  };
  /** Discard all takes. The next take has no reference to compare with. */
  #se() {
    this.#u?.reset(), this.#v = [], this.#n = 0;
  }
  /** Native acquisition: pass the report on, with the clock it was made on. */
  #C = (e, t) => {
    this.#Q(e, {
      width: t.width,
      height: t.height,
      mediaTime: t.mediaTime,
      presentedFrames: t.presentedFrames,
      expectedDisplayTime: t.expectedDisplayTime,
      timeOrigin: at(this.#t)
    });
  };
  #Q = (e, t) => {
    const i = this.#T;
    this.#b = null, this.#T = null, i?.(e, t);
  };
  #ee = (e) => {
    const t = this.#i, i = xe.map((A) => t[A]);
    this.#P?.some((A, u) => i[u] < A) && this.#k(), this.#P = i;
    const s = this.#e?.() ?? null;
    s !== this.#u && (this.#k(), this.#u = s);
    const r = t.mozPaintedFrames, h = !t.seeking && t.readyState >= 2 && t.videoWidth > 0 && t.videoHeight > 0, o = this.#o === null && (r > 0 || t.paused && (t.mozPresentedFrames > 0 || t.mozDecodedFrames > 0));
    if (s !== null) {
      this.#Ee(e, t, s, h, o);
      return;
    }
    if (h && (o || this.#o !== null && r !== this.#o)) {
      this.#d !== null && e - this.#d > $ && (this.#O(), this.#a = !0), this.#I(e, t), this.#d = e, this.#o = r;
      const A = this.#a;
      this.#a = !1, this.#Q(e, {
        width: t.videoWidth,
        height: t.videoHeight,
        // Used only to select source scan/size metadata on the media timeline.
        // It is deliberately NOT used as the frame identity or field clock.
        mediaTime: t.currentTime,
        presentedFrames: r,
        // The counters report no display time. The poll that found the frame
        // is the best stand-in, and it was taken on this module's clock --
        // not the video node's window, which may be a different one.
        expectedDisplayTime: e,
        timeOrigin: performance.timeOrigin,
        mozTiming: { periodMs: this.#r, discontinuity: A }
      });
    } else
      this.#b = requestAnimationFrame(this.#ee);
  };
  /** Update the cadence estimate from the painted count. Called on a poll where the count advanced. */
  #I(e, t) {
    if (t.paused || t.ended) return;
    const i = t.mozPaintedFrames, s = this.#c;
    if (s && e - s.at >= ut) {
      const r = i - s.frames;
      if (r > 0) {
        const h = (e - s.at) / r;
        h >= 4 && h <= 200 && (this.#r = this.#r ? this.#r + (h - this.#r) * 0.25 : h);
      }
      this.#c = null;
    }
    this.#c ??= { at: e, frames: i };
  }
  /**
   * Poll that finds new frames by comparing pictures. Every refresh takes the
   * element's picture. A take is delivered once its result is known, one or
   * more refreshes after it was made.
   */
  #Ee(e, t, i, s, r) {
    const h = t.mozPaintedFrames, o = this.#o !== null && h !== this.#o;
    this.#s !== null && e - this.#s > $ && (this.#se(), this.#O(), this.#a = !0), this.#s = e, o && this.#I(e, t);
    const A = t.paused || t.ended;
    (!A || o) && (this.#n = 0), A && this.#A !== null && (this.#A = e);
    const u = A && this.#n >= ct;
    if (s && (r || this.#o !== null)) {
      this.#o = h;
      const l = u ? null : i.take();
      l !== null && this.#v.push({
        id: l,
        at: e,
        mediaTime: t.currentTime,
        width: t.videoWidth,
        height: t.videoHeight,
        resting: A
      });
    }
    let a = null;
    for (let l = i.settle(); l !== null; l = i.settle()) {
      const c = this.#v.shift();
      if (c?.id !== l.id)
        throw new Error("picture verdicts arrived out of order");
      let m = l.changed;
      if (m ? this.#n = 0 : (this.#n = c.resting ? this.#n + 1 : 0, m = a === null && !c.resting && this.#A !== null && (c.at - this.#A) * (t.playbackRate || 1) >= ft && h !== this.#h), !m) {
        i.release(c.id);
        continue;
      }
      a !== null && i.release(a.id), a = c;
    }
    if (a === null) {
      this.#b = requestAnimationFrame(this.#ee);
      return;
    }
    let f = 1;
    if (this.#d !== null) {
      const l = a.at - this.#d;
      l > $ ? (this.#O(), this.#a = !0) : this.#r > 0 && l > this.#r * lt && (f = Math.round(l / this.#r));
    }
    this.#y += f, this.#d = a.at, this.#A = a.at, this.#h = h;
    const d = this.#a;
    this.#a = !1;
    try {
      this.#Q(e, {
        width: a.width,
        height: a.height,
        // As on the counter path, this only places the frame on the media
        // timeline. It is the clock value when the picture was taken.
        mediaTime: a.mediaTime,
        presentedFrames: this.#y,
        // The picture is delivered now, not when it was taken, and the
        // schedule is anchored to the delivery time.
        expectedDisplayTime: e,
        timeOrigin: performance.timeOrigin,
        mozTiming: { periodMs: this.#r, discontinuity: d },
        picture: a.id
      });
    } finally {
      i.release(a.id);
    }
  }
}
let we = null;
function mt(n) {
  we = n;
}
const V = 0.5, T = 4, Q = 5, w = Q + 1, re = 1e3, ne = 4, k = 200, pt = 0.25, Et = 1e3 / 60, vt = `#version 300 es
void main() {
  // One triangle over the whole viewport, from the vertex index alone. There
  // is no geometry here worth a buffer: every pixel is the fragment shader's.
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`, bt = 0.75, Tt = 0.1, he = 1, xt = 60, gt = 0.02, wt = 0.1, O = 1, Ft = 0.02, Rt = 5e-3, yt = 250, oe = 1e3, ae = 16, Dt = 4, _t = 90, Mt = 1.5, Ae = 4, Nt = 24, M = 1e-3, G = 5, ue = 4, le = {
  2: 0,
  3: 0.25,
  4: 0.5,
  5: 0.75
};
function ce(n) {
  return Pt[(n.interlaced ? 2 : 0) + (n.topFieldFirst ? 1 : 0)];
}
const St = `#version 300 es
precision highp float;
uniform sampler2D uField;
uniform bool uFlip;
out vec4 fragColor;
void main() {
  ivec2 position = ivec2(gl_FragCoord.xy);
  if (uFlip) position.y = textureSize(uField, 0).y - 1 - position.y;
  fragColor = texelFetch(uField, position, 0);
}
`, Pt = [
  { interlaced: !1, topFieldFirst: !1 },
  { interlaced: !1, topFieldFirst: !0 },
  { interlaced: !0, topFieldFirst: !1 },
  { interlaced: !0, topFieldFirst: !0 }
];
function Wt() {
  return At() && typeof WebGL2RenderingContext < "u";
}
const Ct = {
  requestAnimationFrame: (n) => requestAnimationFrame(n),
  cancelAnimationFrame: (n) => cancelAnimationFrame(n)
}, It = {
  setTimeout: (n, e) => setTimeout(n, e),
  clearTimeout: (n) => clearTimeout(n)
};
class Ht extends EventTarget {
  /**
   * Receive decoded pictures with their presentation times. From the first
   * push on they are the only pictures shown, and the element is only the
   * clock they are shown by.
   */
  decodedVideo;
  #t;
  #i;
  #e;
  #u;
  /** Finds Firefox's new pictures for the main-thread renderer. */
  #v;
  /** The take holding the picture of the frame being ingested, if any. */
  #y = null;
  #s;
  /** The pulldown detection, built only while the `film` option needs it. */
  #n = null;
  #A;
  #h;
  /** The program that copies a filtered picture onto the canvas. */
  #b;
  #T;
  #P;
  #o = [];
  /** Somewhere to filter a field into, and to read it back out of. */
  #a = [];
  /** Which output slot was written last; the next one follows round the ring. */
  #d = w - 1;
  /** The draw path currently shown on the canvas, retained for snapshots. */
  #c = null;
  /** Filtered fields waiting for their moment, oldest first. */
  #r = [];
  /** The requestAnimationFrame() loop that puts them up, which is all that draws on the canvas. */
  #m = null;
  /** The reading of the element's clock a Worker renderer is to be sent before its next frame. */
  #x = null;
  /** When the last reading went to the Worker renderer. */
  #D = Number.NEGATIVE_INFINITY;
  #$ = 0;
  /** The time from the animation frame before the last one to the last. */
  #N = 0;
  /** Deliver captured pictures on the page's refresh during faster playback. */
  #f = null;
  /** The document the owner-change listener is on, if any. */
  #g = null;
  #M;
  /** The gap between animation frames: as near as the page gets to the screen. */
  #l = Et;
  /** Where the refresh grid fitted to the animation frames stands. (otya) */
  #X = 0;
  /** How far ahead of its animation frame the last picture shown stood. (otya) */
  #he = 0;
  #K = 0;
  #pe = 0;
  /** The last picture chained onto the schedule; a break restarts it. (otya) */
  #Y = null;
  /** The lateness the schedule holds on purpose, in refreshes. See #schedule. */
  #O = 0;
  /** Pictures in a row that arrived off the phase the lag stands for, all on one side of it. */
  #k = 0;
  /** Of those, the phase closest to the lag's phase, in refreshes. */
  #se = 0;
  /**
   * Drop the presentation queue and restart the schedule from the clock.
   * Every schedule restart goes through here (otya nulls #lastScheduled at
   * each queue clear): the old chain's clock no longer applies, so keeping
   * it would either count a phantom resync or pop freshly queued pictures
   * as late. Restart accounting for cadence changes lives in #schedule.
   */
  #C() {
    this.#r.length = 0, this.#le.length = 0, this.#Y = null, this.#O = 0, this.#k = 0, this.#pe = 0;
  }
  /** The `<div>` this put around the element, so it can be taken away again. */
  #Q = null;
  #ee;
  #I;
  #Ee;
  #Ce = 0;
  /** otya GPU pulldown path: enabled by the `film` option (see below). */
  #oe;
  #G;
  /** How long a frame lasts in wall time, from what the frames themselves say. */
  #L = 0;
  /** The size of a frame as it is coded, which is what a texture holds. */
  #z = 0;
  #J = 0;
  /** Where the newest frame is. The two before it follow round the ring. */
  #F = T - 1;
  /** How many of the held frames are consecutive, up to HISTORY. */
  #_ = 0;
  #et = 0;
  /** presentedFrames at the last ingested frame; pairs with #lastMediaTime. */
  #Wt = 0;
  /** A destination frame that arrived before the browser finished seeking. */
  #tt = !1;
  #B = !1;
  /** Cancels work suspended inside a synchronous owner callback. */
  #re = 0;
  #Ie = !1;
  #te = !1;
  #U = null;
  #Be = [];
  #ae = !1;
  /** Why the renderer stopped for good, or null; see `#rendererFailed`. */
  #Tt = null;
  #Ht;
  #$t;
  #S;
  #Le;
  #ve;
  #Vt;
  #p = null;
  #w;
  #it = !1;
  #Yt = 0;
  #Qt = !1;
  #vs = 0;
  #st = !1;
  #xt = !1;
  #Ue = null;
  #bs = 0;
  #rt = /* @__PURE__ */ new Map();
  /** Everything the next report is counted from. See DeinterlaceStats. */
  #R = {
    filtered: 0,
    missed: 0,
    degraded: 0,
    discontinuities: 0,
    resynced: 0,
    late: 0,
    queueResetted: 0,
    matched: 0
  };
  /** `presentedFrames` of the last frame the callback saw; 0 before any. */
  #nt = 0;
  /** When the last frame the filter took arrived, to see the gaps between. */
  #ht = 0;
  #gt = 0;
  #Ae = 0;
  #Re = 0;
  #ye = 0;
  #ke = 0;
  #be = 0;
  #Oe;
  #wt = [];
  #Ge = [];
  #ot = 0;
  #Xe = 0;
  #at = 0;
  #ze = 0;
  /** The last phase read back from the GPU, and how many frames ago it was for. */
  #At = D;
  #We = 0;
  /** The phase of the frame being filtered: #known advanced by #knownAge. */
  #W = D;
  #Z = !1;
  /** Frames left of the FILM_HOLD_FRAMES window that starts when the cadence is held. */
  #H = 0;
  /** Whether the comb counts were made for the frame being filtered and its neighbours. */
  #Ft = !1;
  /** Whether the frame being filtered may have its fields matched. See #render. */
  #De = !1;
  /** Whether the last detection read back found each frame to be one instant. */
  #Zt = !1;
  /** Whether comb counts were also made for the frame after it. */
  #jt = !1;
  /** Whether the frame behind the newest (the one being filtered) came after a gap in the frames seen. */
  #qt = !1;
  /** Whether the previous frame was progressive. */
  #ut = !1;
  #He = null;
  #_i = "";
  /** Debug only: frames given each phase (0 for none), and repeats dropped. */
  #Rt = [0, 0, 0, 0, 0, 0];
  #yt = 0;
  /**
   * Why requested film reconstruction is currently degraded, or null while
   * healthy. The `film` option stays as the caller set it;
   * only the engine stands down, so this is never a silent option change.
   */
  #_e = null;
  /** Last worker-reported filmError, to derive the page-side failure event. */
  #Kt = null;
  #Jt = 0;
  /** Whether pictures come from `decodedVideo`. Set by the first push and kept. */
  #E = !1;
  /** Pushed pictures not yet taken in, in timestamp order. */
  #Me = [];
  /** Whether finish() was called since the last reset. */
  #ei = !1;
  #j = new st();
  /**
   * Made with the rest of the GPU setup, so that the first decoded picture
   * does not draw with its program first; null once destroyed.
   */
  #lt;
  /** Whether the GPU has run this renderer's setup; see `#watchPrepared`. */
  #Mi = !1;
  /** The decoded picture in each history slot; the newest is at #head. */
  #ue = Array.from({ length: T }, () => ({
    timestamp: 0,
    duration: 0,
    interlaced: !0,
    topFieldFirst: !0,
    repeatFirstField: !1
  }));
  /** Whether a decoded picture has been taken in since the last reset. */
  #ti = !1;
  /** When the last picture pushed since the last reset starts. */
  #Dt = Number.NEGATIVE_INFINITY;
  /** Whether the newest picture is still to be filtered against its successor. */
  #Te = !1;
  /** Whether it has been filtered against itself meanwhile, its successor being late. */
  #$e = !1;
  /** Filtered decoded outputs waiting for their media time, in time order. */
  #le = [];
  /** The decoded output on the canvas. */
  #ii = null;
  /** The media time of the output on the canvas; nothing older goes up after it. */
  #ct = Number.NEGATIVE_INFINITY;
  /**
   * Decoded pictures are picked against a count of refreshes rather than the
   * clock read at each one; see `#countRefresh`. Whether the count runs, the
   * media time it has reached, and the refresh (wall ms) that time is for.
   */
  #ie = !1;
  #ce = 0;
  #Ve = 0;
  /** The playback speed the count last moved at. */
  #ft = 1;
  /** A start announced through `startsAt` and not yet reached, on this realm's clock. */
  #Ne = null;
  /**
   * The refresh (wall ms) the count began at from an announced start or
   * change of speed, while
   * no reading of the clock has confirmed it yet; NaN otherwise.
   */
  #ne = Number.NaN;
  /**
   * The step decoded pictures change on -- a field, or a frame of
   * progressive video -- in seconds, from the last picture taken; 0 before.
   */
  #Ni = 0;
  /** The sound less the shown output, averaged, and when it was last taken; see `avDifference`. */
  #fe = Number.NaN;
  #Si = 0;
  /** `avDifference` as the Worker renderer last reported it. */
  #si = Number.NaN;
  /** Field order of the decoded picture being filtered. */
  #ri = !0;
  /** The size the decoded pictures are shown at. */
  #dt = 0;
  #mt = 0;
  /** The element's own inline aspect ratio, from before decoded pictures gave it theirs. */
  #ni = null;
  /** Whether the element answers for the decoded pictures; see `#standInForElement`. */
  #_t = !1;
  /** Decoded pictures pushed since the counts were last reset. */
  #hi = 0;
  /** Pictures a Worker renderer dropped unshown, as of its last report. */
  #oi = 0;
  /**
   * Whether the page showing the canvas is hidden. Nothing is put up on it:
   * the animation frames it is then given, if any, come from a timer and are
   * no refreshes (Firefox 161 gives one after one, one, two, four seconds
   * and so on).
   */
  #Ye = !1;
  /**
   * Whether no refresh has been filled since the page was hidden: while it
   * is hidden, and after it shows again until the first refresh it is given,
   * which comes some time after the page says it is visible. Nothing that
   * went by meanwhile could be seen.
   */
  #Mt = !1;
  /**
   * The position of the first refresh filled after the page was last hidden,
   * and the clock's origin then. The position bounds what passed unseen only
   * for as long as playback has been continuous since, which the origin
   * tells. The clock that refresh is filled from has a reading from after
   * the page showed again: this renderer's own, or the one a Worker renderer
   * is told that the page shows with.
   */
  #Pi = Number.NaN;
  #Ci = Number.NaN;
  /**
   * Buffers transferred to the Worker and not yet back, by the id they went
   * with. A Worker that goes away takes them with it, and what is handed
   * back for them then is the detached original.
   */
  #Nt = /* @__PURE__ */ new Map();
  #Ts = 0;
  constructor(e, t = {}, i = null) {
    super(), this.#e = e, this.#I = t.doubleRate ?? !1, this.#Ee = t.spatialCheck ?? !0, this.#oe = t.debug ?? !1, this.#G = t.film ?? !1, this.#Ht = t.onStats, this.#$t = t.onFailure, this.#S = i, this.#ve = i ? "main" : t.rendering ?? "main", this.#Vt = t.workerUrl ?? we, this.#w = this.#ve === "main" ? "main" : "idle", this.#i = i ? i.canvas : document.createElement("canvas"), this.#t = i?.canvas ?? (this.#ve === "main" ? this.#i : document.createElement("canvas")), this.#Le = e, i || (this.#i.style.cssText = "position:absolute;pointer-events:none;visibility:hidden");
    const s = this.#t.getContext("webgl2", {
      // Keep the underlying video in Chromium's compositor to receive frame notifications at the source rate.
      alpha: !0,
      antialias: !1,
      depth: !1,
      stencil: !1,
      preserveDrawingBuffer: !1,
      powerPreference: "high-performance"
    });
    if (!(s instanceof WebGL2RenderingContext))
      throw new Error("this browser has no WebGL2");
    this.#s = s, this.#G && (this.#Li(), this.#n = new J(s)), this.#A = fe(s, Ze);
    const r = this.#A;
    this.#h = Object.fromEntries(
      Object.entries(Qe).map(([h, o]) => [
        h,
        s.getUniformLocation(r, o)
      ])
    ), this.#b = fe(s, St), this.#T = s.getUniformLocation(this.#b, "uField"), this.#P = s.getUniformLocation(this.#b, "uFlip"), y(s, this.#A, s.RGBA8), y(s, this.#b, s.RGBA8), this.#lt = new Je(s), this.#gs(), this.#Oe = s.getExtension(
      "EXT_disjoint_timer_query_webgl2"
    ), this.#t.addEventListener(
      "webglcontextlost",
      this.#Es
    ), this.#ee = i ? null : new ResizeObserver(() => this.#Je()), this.#M = i ? null : new MutationObserver(() => {
      this.#i.ownerDocument !== this.#g && this.#Je();
    }), this.decodedVideo = {
      push: (h) => this.#Is(h),
      reset: () => this.#zi(),
      finish: () => {
        this.#ei = !0, this.#p?.postMessage({
          type: "pictures",
          action: "finish"
        });
      },
      onrelease: null,
      avDifference: () => this.#p ? this.#si : this.#fe,
      startsAt: (h, o) => {
        if (!Number.isFinite(h) || !Number.isFinite(o))
          throw new RangeError(`start at ${h} s, ${o} ms`);
        if (this.#p) {
          this.#p.postMessage({
            type: "start",
            media: h,
            at: o,
            timeOrigin: performance.timeOrigin,
            video: this.#je()
          });
          return;
        }
        this.#Ne = { media: h, wall: o };
      },
      rendererStatus: () => this.#Tt !== null ? { state: "failed", reason: this.#Tt } : { state: (this.#w === "main" ? this.#Mi : this.#w === "active") ? "prepared" : "preparing" },
      onrendererstatus: null
    }, this.#v = i ? null : new ht(s, e), this.#u = new dt(
      e,
      () => this.#w === "main" ? this.#v : null
    ), e.addEventListener("emptied", this.#fs), e.addEventListener("resize", this.#cs), e.addEventListener("pause", this.#Fe), e.addEventListener("ended", this.#Fe), e.addEventListener("seeking", this.#ms), e.addEventListener("seeked", this.#Fe), e.addEventListener("ratechange", this.#Fe), e.addEventListener("waiting", this.#ps);
  }
  /**
   * Whether the canvas, rather than the element, is what shows the picture.
   * A page uses this to decide which of the two to capture or transform.
   * Filtering an element's own picture that is the same as filtering it at
   * all, since a progressive source is left to the element. Decoded pictures
   * are on the canvas filtered or not, because the element has none.
   */
  get running() {
    return this.#E ? this.#B : this.#B && (this.#U?.interlaced ?? !0);
  }
  /** The HTML canvas currently placed over the media element. */
  get canvas() {
    return this.#i;
  }
  /** Field order for the current scan state, defaulting to top-field-first. */
  get #St() {
    return this.#E ? this.#ri : this.#U?.topFieldFirst !== !1;
  }
  /** The same public filter options for either rendering target. */
  #Ii() {
    return {
      doubleRate: this.#I,
      spatialCheck: this.#Ee,
      film: this.#G,
      debug: this.#oe
    };
  }
  /** Whether the caller wants filtering, independently of the current source. */
  get enabled() {
    return this.#Ie;
  }
  set enabled(e) {
    this.#Ie = e, this.#Ct(), this.#p?.postMessage({
      type: "enabled",
      enabled: e
    });
  }
  /** Update whether the source needs filtering and which field comes first. */
  set scan(e) {
    if (this.#E) return;
    const t = this.#U?.interlaced !== e?.interlaced, i = t || this.#U?.topFieldFirst !== e?.topFieldFirst;
    this.#U = e, !(i && (!this.#Ze() || this.#U !== e)) && (this.#p?.postMessage({ type: "scan", scan: e }), i && (this.#_ = 0, this.#C(), this.#q(), t && (this.#L = 0), this.#c = null, this.#ge(!1)), this.#Ct(), i && ((e?.interlaced ?? !0) && (this.#S || this.#w === "main") ? this.#Se() : this.#pi()));
  }
  get scan() {
    return this.#E ? this.#ii?.scan ?? null : this.#U;
  }
  set videoTimeline(e) {
    this.#Be = e, this.#p?.postMessage({
      type: "timeline",
      videoTimeline: e
    }), e.length === 0 && (this.#U = null), this.#Ct();
  }
  get videoTimeline() {
    return this.#Be;
  }
  /**
   * What to put on the screen for fullscreen: the `<div>` holding both the
   * element and the canvas once there is one, and the element itself before
   * that. Fullscreening the element alone would leave the canvas behind in
   * the page, and with it the only deinterlaced picture there is.
   */
  get container() {
    return this.#Q ?? this.#e;
  }
  /** Whether a picture goes up for every field rather than every frame. */
  get doubleRate() {
    return this.#I;
  }
  set doubleRate(e) {
    e !== this.#I && (this.#I = e, this.#Qe(), !this.#E && (this.#C(), this.#Bi()));
  }
  get spatialCheck() {
    return this.#Ee;
  }
  set spatialCheck(e) {
    e !== this.#Ee && (this.#Ee = e, this.#Qe());
  }
  get film() {
    return this.#G;
  }
  set film(e) {
    const t = this.#p ? this.#Kt : this.#_e;
    if (!(e === this.#G && (e === !1 || t === null))) {
      if (this.#p) {
        this.#G = e, this.#Qe(e ? "film" : void 0);
        return;
      }
      if (e) {
        if (!this.#Ze()) return;
        try {
          this.#Ui();
        } catch (i) {
          this.#G = !0, this.#Qe(), this.#It(
            `film detector unavailable: ${i instanceof Error ? i.message : String(i)}`
          );
          return;
        }
      }
      if (this.#G = e, this.#Qe(), !e) {
        if (!this.#Ze()) return;
        this.#Z = !1, this.#H = 0, this.#De = !1, this.#W = D, this.#q(), this.#n?.destroy(), this.#n = null;
      }
      this.#Bi();
    }
  }
  get debug() {
    return this.#oe;
  }
  set debug(e) {
    e !== this.#oe && (this.#oe = e, this.#Qe());
  }
  /** Whether pictures are queued for presentation by the frame loop. */
  get #xs() {
    return this.#I || this.#G;
  }
  #Bi() {
    this.#te || this.#E || (this.#xs ? (this.#z > 0 && this.#ls(), (this.#U?.interlaced ?? !0) && (this.#S || this.#w === "main") && this.#Se()) : this.#G || (this.#c = null, this.#ge(!1), this.#bt()));
  }
  /** Apply mutable filter settings to the existing Worker and canvas. */
  #Qe(e) {
    this.#p?.postMessage({
      type: "settings",
      options: this.#Ii(),
      retryFilm: e
    });
  }
  #Li() {
    if (this.#s.getExtension("EXT_color_buffer_float") === null)
      throw new Error("film needs EXT_color_buffer_float");
  }
  /**
   * Note when the GPU has run the setup issued so far, every program's first
   * draw included (see `drawOnce`). The draws only queue the work, and how
   * long it takes shows nowhere but here; until then a picture can miss the
   * refresh it is due in, which is why a start waits for `rendererStatus()`
   * to say so.
   */
  #gs() {
    const e = this.#s, t = e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE, 0);
    e.flush();
    const i = this.#os(), s = () => {
      if (e.clientWaitSync(t, 0, 0) === e.TIMEOUT_EXPIRED) {
        i.setTimeout(s, ae);
        return;
      }
      e.deleteSync(t), this.#Mi = !0, this.#w === "main" && this.decodedVideo.onrendererstatus?.();
    };
    i.setTimeout(s, ae);
  }
  /**
   * Stop for good, for `reason`: the renderer cannot go on. The element's
   * own picture shows again, and decoded pictures, which have none to fall
   * back on, are left to their producer through `rendererStatus()`; nothing
   * starts this renderer again (see `start()`), and its owner makes a new
   * one if it wants another. A renderer in a Worker reports to the page
   * instead, which tries one new Worker before it gives up.
   */
  #Pt(e) {
    if (this.#Tt = e, this.#S) {
      this.#S.onFailure(e), this.stop();
      return;
    }
    this.#Oi(e), this.stop(), this.decodedVideo.onrendererstatus?.();
  }
  /** Build the GPU pulldown detector the `film` option needs, or throw. */
  #Ui() {
    this.#Li(), this.#n ??= new J(this.#s), this.#z > 0 && this.#n.resize(this.#z, this.#J);
  }
  #Ct() {
    this.#E || this.#Ie && (this.#Be.length > 0 || (this.#U?.interlaced ?? !0)) ? this.start() : this.stop();
  }
  /** Start the bundled Worker when the required transfer APIs are available. */
  #ws() {
    return this.#S || this.#ve === "main" ? !1 : this.#w === "starting" || this.#w === "active" ? !0 : typeof Worker < "u" && typeof VideoFrame < "u" && typeof OffscreenCanvas < "u" && this.#Vt !== null && "transferControlToOffscreen" in HTMLCanvasElement.prototype ? (this.#ki(), !0) : this.#ve === "auto" ? (this.#Bt(), !1) : (this.#w = "failed", this.#Pt(
      "rendering in a Worker needs Worker, VideoFrame, OffscreenCanvas transfer and a worker URL, and this page lacks one"
    ), !0);
  }
  /** Transfer the display canvas to a new Worker, replacing it if already transferred. */
  #ki() {
    this.#de(), this.#p?.terminate(), this.#p = null, this.#Ut(), this.#st = !1, this.#xt = !1, this.#Kt = null, this.#Jt = 0;
    let e = this.#i;
    if (this.#Qt) {
      e = document.createElement("canvas"), e.className = this.#i.className;
      const r = this.#i.getAttribute("style");
      r === null ? e.removeAttribute("style") : e.setAttribute("style", r), e.style.visibility = "hidden", this.#i.parentElement && this.#i.replaceWith(e), this.#i = e;
    }
    const t = ++this.#Yt;
    this.#w = "starting", this.decodedVideo.onrendererstatus?.();
    let i, s;
    try {
      s = e.transferControlToOffscreen(), this.#Qt = !0, i = new Worker(this.#Vt, { type: "module" });
    } catch (r) {
      this.#pt(
        r instanceof Error ? r.message : String(r)
      );
      return;
    }
    this.#p = i, i.onmessage = (r) => {
      t === this.#Yt && this.#Fs(r.data);
    }, i.onerror = (r) => {
      t === this.#Yt && (r.preventDefault(), this.#pt(r.message || "the deinterlacer worker failed"));
    }, i.postMessage(
      {
        type: "initialize",
        canvas: s,
        options: this.#Ii(),
        scan: this.#U,
        videoTimeline: this.#Be,
        enabled: this.#B,
        video: this.#je()
      },
      [s]
    ), this.#Ye && this.#$i();
  }
  /** Apply Worker notifications and release the wait for the next input frame. */
  #Fs(e) {
    switch (e.type) {
      case "ready":
        this.#w = "active", this.decodedVideo.onrendererstatus?.(), this.#B && (this.#Et(), this.#zt());
        break;
      case "failed":
        this.#pt(e.message);
        break;
      case "consumed": {
        this.#st = !1, this.#xt = !0;
        const t = this.#Ue;
        this.#Ue = null, t && this.#Xi(t);
        break;
      }
      case "visibility":
        this.#i.style.visibility = e.visible ? "visible" : "hidden";
        break;
      case "stats": {
        this.#E && (this.#oi = e.stats.missed + e.stats.queueResetted), this.#si = e.stats.avDifference;
        const t = {
          ...e.stats,
          dropped: this.#e.getVideoPlaybackQuality?.().droppedVideoFrames ?? 0
        }, i = t.filmError ?? null, s = this.#Jt;
        if (this.#Kt = i, this.#Jt = e.filmFailure, i !== null && e.filmFailure !== s) {
          this.dispatchEvent(
            new CustomEvent("failure", { detail: i })
          );
          try {
            this.#$t?.(i);
          } catch {
          }
        }
        this.dispatchEvent(new CustomEvent("stats", { detail: t })), this.#Ht?.(t);
        break;
      }
      case "capture": {
        const t = this.#rt.get(e.id);
        if (this.#rt.delete(e.id), !t) {
          e.image?.close();
          break;
        }
        e.image ? t.resolve(e.image) : this.#E ? t.reject(new Error("no rendered picture is available")) : createImageBitmap(this.#e).then(
          t.resolve,
          t.reject
        );
        break;
      }
      case "release":
        this.#Nt.delete(e.id) && this.#me(e.data);
        break;
    }
  }
  /**
   * Tell the owner that a rendering resource failed after construction.
   * In the worker domain the boundary counts episodes: the reason travels in
   * `stats.filmError` and the page derives the event from the episode count,
   * so a film degradation is never mistaken for worker death.
   */
  #Oi(e) {
    if (this.dispatchEvent(new CustomEvent("failure", { detail: e })), !this.#S)
      try {
        this.#$t?.(e);
      } catch {
      }
  }
  /**
   * Stand down film reconstruction without touching the caller's options.
   * Pictures keep flowing through plain YADIF; the reason is reported once
   * per episode through the failure event/option and `stats.filmError`.
   * Silently turning the `film` option off is not a fallback -- it would
   * rewrite the caller's 24fps intent -- so the option stays on and only
   * the engine stands down.
   */
  #It(e) {
    this.#_e !== e && (this.#_e = e, this.#Z = !1, this.#H = 0, this.#De = !1, this.#W = D, this.#q(), this.#n?.destroy(), this.#n = null, this.#Oi(e));
  }
  /**
   * Re-arm film reconstruction at a resource-reallocation point (start, scan
   * change, resize, or re-setting the option). The next frame retries; a
   * repeated failure degrades again and notifies as a new episode.
   */
  #Ze() {
    return this.#te ? !1 : (this.#p || (this.#_e = null), !0);
  }
  /** Retry a transient Worker failure once, then show the media element if it fails again. */
  #pt(e) {
    if (this.#w === "starting" && this.#ve === "auto" && !this.#it) {
      this.#Bt();
      return;
    }
    if (this.#Gi(e), !this.#it) {
      this.#it = !0, this.#ki();
      return;
    }
    console.error(`Deinterlacer Worker stopped: ${e}`), this.#w = "failed", this.#p?.terminate(), this.#p = null, this.#de(), this.#Ut(), this.#Pt(`deinterlacer worker stopped: ${e}`);
  }
  /** Restore the main-thread canvas when automatic Worker selection fails. */
  #Bt() {
    const e = this.#t;
    e.className = this.#i.className;
    const t = this.#i.getAttribute("style");
    t === null ? e.removeAttribute("style") : e.setAttribute("style", t), e.style.visibility = "hidden", this.#i.parentElement && this.#i.replaceWith(e), this.#i = e, this.#Qt = !1, this.#p?.terminate(), this.#p = null, this.#w = "main", this.#de(), this.#Ut(), this.decodedVideo.onrendererstatus?.(), this.#B && (this.#Et(), this.#zt(), (this.#U?.interlaced ?? !0) && this.#Se());
  }
  /** Close the queued frame still owned by the page when switching renderers. */
  #de() {
    this.#Ue?.frame.close(), this.#Ue = null;
  }
  /** Reject captures whose replies would be lost when the Worker is rebuilt. */
  #Gi(e) {
    for (const t of this.#rt.values())
      t.reject(new Error(e));
    this.#rt.clear();
  }
  start() {
    if (!(this.#B || this.#te || this.#Tt !== null) && (this.#re++, this.#B = !0, this.#ds(), !!this.#Ze())) {
      if (this.#or(), this.#zt(), this.#ws()) {
        if (this.#E) {
          this.#p?.postMessage({
            type: "running",
            running: !0
          }), this.#Se();
          return;
        }
        this.#p?.postMessage({
          type: "enabled",
          enabled: !0
        }), this.#w === "active" && this.#Et();
        return;
      }
      this.#Et(), (this.#E || (this.#U?.interlaced ?? !0)) && this.#Se();
    }
  }
  /**
   * Take the deinterlaced picture away, leaving the element's own showing.
   * Decoded pictures held are released, and those pushed until the next
   * start() are released at once.
   */
  stop() {
    this.#re++, this.#B && (this.#B = !1, this.#E && this.#zi(), this.#u.cancel(), this.#Ti(), this.#pi(), this.#_ = 0, this.#c = null, this.#ge(!1), this.#de(), this.#p?.postMessage(
      this.#E ? { type: "running", running: !1 } : { type: "enabled", enabled: !1 }
    ));
  }
  destroy() {
    if (!this.#te) {
      this.#te = !0, this.#Ie = !1, this.stop(), this.#p?.postMessage({ type: "destroy" }), this.#p?.terminate(), this.#p = null, this.#de(), this.#Ut(), this.#Gi("the deinterlacer was destroyed"), this.#g?.removeEventListener(
        "visibilitychange",
        this.#bi
      ), this.#g = null, this.#M?.disconnect(), this.#t.removeEventListener(
        "webglcontextlost",
        this.#Es
      ), this.#u.destroy(), this.#v?.destroy(), this.#e.removeEventListener("emptied", this.#fs), this.#e.removeEventListener("resize", this.#cs), this.#e.removeEventListener("pause", this.#Fe), this.#e.removeEventListener("ended", this.#Fe), this.#e.removeEventListener("seeking", this.#ms), this.#e.removeEventListener("seeked", this.#Fe), this.#e.removeEventListener("ratechange", this.#Fe), this.#e.removeEventListener("waiting", this.#ps), this.#ni !== null && (this.#e.style.aspectRatio = this.#ni), this.#Us(), this.#ar();
      for (const e of this.#o) this.#s.deleteTexture(e);
      this.#o = [], this.#bt();
      for (const e of [
        ...this.#wt,
        ...this.#Ge.map(({ q: t }) => t)
      ])
        this.#s.deleteQuery(e);
      this.#wt.length = 0, this.#Ge.length = 0, this.#n?.destroy(), this.#n = null, this.#lt?.destroy(), this.#lt = null, this.#He !== null && (Me(this.#He), this.#He = null), this.#s.deleteProgram(this.#A), this.#s.deleteProgram(this.#b), this.#s.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }
  /**
   * Copy the picture currently represented by the deinterlacer.
   *
   * The WebGL drawing buffer is deliberately not preserved between browser
   * composites. Repeating the exact draw path of the presented picture before
   * `createImageBitmap` makes a snapshot reliable without imposing the
   * permanent cost of `preserveDrawingBuffer` on ordinary playback.
   */
  capture() {
    if (this.#w === "active" && this.#i.style.visibility === "visible" && this.#p) {
      const s = ++this.#bs, r = new Promise((h, o) => {
        this.#rt.set(s, { resolve: h, reject: o });
      });
      return this.#p.postMessage({
        type: "capture",
        id: s,
        width: this.#e.videoWidth,
        height: this.#e.videoHeight
      }), r;
    }
    if (!this.#E && (this.#w === "starting" || this.#w === "failed"))
      return createImageBitmap(this.#e);
    const e = this.#c;
    if ((this.#S || this.#E) && (!this.#B || this.#ae || !e))
      return Promise.reject(new Error("no rendered picture is available"));
    if (!this.#B || this.#ae || !e)
      return createImageBitmap(this.#e);
    e.kind === "texture" ? this.#wi(e.texture, e.flip, !1) : this.#we(e.flush, e.second, null, !1);
    const t = this.#E ? this.#dt : this.#e.videoWidth, i = this.#E ? this.#mt : this.#e.videoHeight;
    return t > 0 && i > 0 && (t !== this.#t.width || i !== this.#t.height) ? createImageBitmap(this.#t, {
      resizeWidth: t,
      resizeHeight: i,
      resizeQuality: "high"
    }) : createImageBitmap(this.#t);
  }
  addEventListener(e, t, i) {
    super.addEventListener(e, t, i);
  }
  removeEventListener(e, t, i) {
    super.removeEventListener(e, t, i);
  }
  #Et() {
    this.#S || !this.#B || this.#E || this.#u.request(this.#Ps);
  }
  /** Copy the element's playback state for seek and presentation timing decisions. */
  #je() {
    const e = [];
    for (let t = 0; t < this.#e.buffered.length; t++)
      e.push({
        start: this.#e.buffered.start(t),
        end: this.#e.buffered.end(t)
      });
    return {
      currentTime: this.#e.currentTime,
      playbackRate: this.#e.playbackRate,
      seeking: this.#e.seeking,
      paused: this.#e.paused,
      ended: this.#e.ended,
      readyState: this.#e.readyState,
      videoWidth: this.#e.videoWidth,
      videoHeight: this.#e.videoHeight,
      buffered: e
    };
  }
  /** Keep one frame in flight and the newest one waiting, staying close to the audio clock. */
  #Rs(e, t, i) {
    let s;
    try {
      s = i?.clone() ?? new VideoFrame(this.#e, {
        timestamp: Math.max(0, Math.round(t.mediaTime * 1e6))
      });
    } catch (h) {
      const o = h instanceof Error ? h.message : String(h);
      this.#ve === "auto" && !this.#xt && !this.#it ? (this.#Bt(), this.#Ot(e, t)) : this.#pt(o);
      return;
    }
    const r = {
      id: ++this.#vs,
      frame: s,
      now: e,
      metadata: t,
      video: this.#je()
    };
    if (this.#st) {
      this.#Ue?.frame.close(), this.#Ue = r;
      return;
    }
    this.#Xi(r);
  }
  /** Transfer the selected frame once the Worker has released the previous input. */
  #Xi(e) {
    const t = this.#p;
    if (!t || this.#w !== "active") {
      e.frame.close();
      return;
    }
    this.#st = !0;
    const i = {
      type: "frame",
      id: e.id,
      frame: e.frame,
      metadata: e.metadata,
      video: e.video
    };
    try {
      t.postMessage(i, [e.frame]);
    } catch (s) {
      this.#st = !1, e.frame.close();
      const r = s instanceof Error ? s.message : String(s);
      this.#ve === "auto" && !this.#xt && !this.#it ? (this.#Bt(), this.#Ot(e.now, e.metadata)) : this.#pt(r);
    }
  }
  #ys(e, t, i) {
    this.#He == null && (this.#He = De(this.#s, "20px monospace")), Ne(this.#He, e, t, i, this.#z, this.#J, 20);
  }
  #Lt(e) {
    if (this.#Oe == null || this.#Ge.length > 30)
      return;
    const t = this.#wt.pop() ?? this.#s.createQuery();
    return this.#s.beginQuery(this.#Oe.TIME_ELAPSED_EXT, t), this.#Ge.push({ q: t, isField: e }), t;
  }
  #xe(e) {
    this.#Oe != null && (e != null && this.#s.endQuery(this.#Oe.TIME_ELAPSED_EXT), this.#Ge = this.#Ge.filter(
      ({ q: t, isField: i }) => {
        if (this.#s.getQueryParameter(t, this.#s.QUERY_RESULT_AVAILABLE)) {
          const s = this.#s.getQueryParameter(t, this.#s.QUERY_RESULT);
          return i ? (this.#at += s, this.#ze++) : (this.#ot += s, this.#Xe++), this.#wt.push(t), !1;
        }
        return !0;
      }
    ));
  }
  /**
   * Restart the detection. `gap` is for frames that went unseen in a stream
   * that carries on: the cadence must be found again, but the one-instant
   * verdict is kept because it has not changed.
   */
  #q(e = !1) {
    this.#W = D, this.#At = D, this.#We = 0, e || (this.#Zt = !1), this.#Z = !1, this.#n?.reset(e);
  }
  /** Detect the pulldown phase of the frame being filtered on the GPU. */
  #Ds() {
    const { prev: e, cur: t, next: i } = this.#yi(!1), s = this.#o[e], r = this.#o[t], h = this.#o[i];
    if (!s || !r || !h) return;
    const o = this.#St ? 0 : 1;
    this.#n?.measureComb(s, r, o), this.#n?.detect(r, h, o);
  }
  /**
   * Count the combing for the frame after the one being filtered. The count
   * says whether that frame's first field fits between this frame's
   * second-field lines. Returns whether the count was made.
   */
  #_s() {
    const { cur: e, next: t } = this.#yi(!1), i = this.#o[e], s = this.#o[t], r = this.#n;
    if (!i || !s || !r) return !1;
    const h = this.#St ? 0 : 1;
    try {
      r.measureComb(i, s, h, !0);
    } catch (o) {
      return this.#It(
        `film detection failed: ${o instanceof Error ? o.message : String(o)}`
      ), !1;
    }
    return !0;
  }
  /**
   * Read back the previous frame's phase if it has arrived, and advance it
   * to the frame being filtered. The run is not advanced: only the GPU
   * counts observed frames.
   */
  #Ms() {
    const e = this.#n?.poll() ?? null;
    e !== null && (this.#At = e, this.#We = e.age, this.#Zt = e.instant), this.#We++;
    const { phase: t, run: i } = this.#At;
    t === 0 || this.#We > Math.ceil(G * Math.max(1, this.#e.playbackRate)) ? this.#W = D : this.#W = {
      phase: (t - 1 + this.#We) % G + 1,
      run: i
    };
  }
  #Ns(e) {
    const t = [], i = this.#n?.metrics ?? new Float32Array(0);
    for (let r = 0; r < p.phase; r++) {
      const h = i[r * 4] ?? 0, o = i[r * 4 + 1] ?? 0, A = i[r * 4 + 2] ?? 0;
      t.push(
        `${h.toFixed(3)},${o.toString().padStart(4)},${A.toFixed(3)}`
      );
    }
    const s = this.#Rt.map((r, h) => `${h === 0 ? "-" : h}:${r}`).join(" ");
    return `frame=${e} phase=${this.#W.phase} run=${this.#W.run} known=${this.#At.phase}/${this.#At.run} age=${this.#We} ${this.#Z ? "film" : "video"} period=${this.#L.toFixed(3)}
${t.join(" ")}
${s} dropped:${this.#yt}`;
  }
  /**
   * A timestamp taken on `origin`'s clock, expressed on this realm's.
   *
   * `performance.timeOrigin` is defined against the same moment in every
   * realm, so the difference between two origins is the whole of the
   * conversion between their clocks (W3C HR-Time 1.2). The origins are
   * subtracted from one another before the timestamp is added: they are the
   * large numbers, their difference is not, and doing it the other way round
   * would spend the precision the schedule is measured in.
   */
  #qe(e, t) {
    const i = t - performance.timeOrigin;
    return Number.isFinite(i) && i !== 0 ? e + i : e;
  }
  /**
   * When this frame reaches the screen, on the clock this renderer draws by.
   *
   * requestVideoFrameCallback()'s display time is what holds the schedule on
   * the refresh grid, so it is preferred wherever it is usable -- including
   * across realms, since #localTime converts it exactly. It is not always
   * usable: 0 and NaN have both been reported, an origin may be missing, and
   * a time that cannot belong to this frame is worse than no time at all.
   * Those fall back to the moment the frame was taken in hand, which is this
   * renderer's own clock and always valid.
   */
  #Ss(e, t) {
    const i = e.expectedDisplayTime;
    if (!Number.isFinite(i) || i <= 0 || !Number.isFinite(e.timeOrigin)) return t;
    const s = this.#qe(i, e.timeOrigin), r = Dt * Math.max(this.#l, this.#L);
    return s < t - r || s > t + r ? t : s;
  }
  #Ps = (e, t) => {
    if (!this.#B || this.#ae) return;
    this.#vi();
    const i = this.#qe(e, t.timeOrigin), { frame: s, picture: r, ...h } = t;
    this.#Le = s ?? this.#e, this.#y = r ?? null;
    try {
      this.#Cs(i, h, s);
    } finally {
      this.#Le = this.#e, this.#y = null;
    }
    this.#Et();
  };
  /**
   * Take a frame from either acquisition path into the selected renderer.
   * `now` is the ingestion time on this realm's clock.
   */
  #Cs(e, t, i) {
    if (this.#w === "active") {
      this.#Rs(e, t, i);
      return;
    }
    this.#w !== "starting" && this.#Ot(e, t);
  }
  /**
   * @internal Feed Worker input through the same history and rendering decisions
   * as main-thread input. `now` is the ingestion time on the Worker's clock.
   * The metadata's display time stays on the page's clock and is converted
   * using the accompanying timeOrigin.
   */
  ingestExternalFrame(e, t, i) {
    this.#Le = i;
    try {
      this.#Ot(e, t);
    } finally {
      this.#Le = this.#e;
    }
  }
  /** Queue a pushed picture behind the ones before it. */
  #Is(e) {
    try {
      if (je(e), e.timestamp < this.#Dt + M)
        throw new RangeError(
          `a picture at ${e.timestamp} s came after one at ${this.#Dt} s; pictures come in presentation order`
        );
      this.#E || this.#Os();
    } catch (s) {
      throw this.#me(e.data), s;
    }
    if (this.#Dt = e.timestamp, this.#hi++, this.#Bs(e.displayWidth, e.displayHeight), !this.#B) {
      this.#me(e.data);
      return;
    }
    if (this.#w === "starting" || this.#w === "active") {
      this.#ks(e);
      return;
    }
    const t = this.#Me;
    t.push(e), this.#ai(this.#j.at(performance.now()));
    const i = Math.ceil(
      Nt * Math.max(1, this.#e.playbackRate)
    );
    for (; t.length > i; ) {
      const s = t.pop();
      this.#kt(s.timestamp + s.duration) && this.#R.queueResetted++, this.#me(s.data);
    }
    this.#be = Math.max(
      this.#be,
      t.length
    );
  }
  /**
   * Note the size decoded pictures are shown at. An element playing only
   * sound has no proportions of its own, and a page that sizes its player
   * from the element's would lay it out as 2:1, so the element is given the
   * picture's.
   */
  #Bs(e, t) {
    if (!(e === this.#dt && t === this.#mt)) {
      if (this.#dt = e, this.#mt = t, this.#S || this.#te) {
        this.#Je();
        return;
      }
      this.#ni ??= this.#e.style.aspectRatio, this.#e.style.aspectRatio = `${e} / ${t}`, this.#Ls(), this.#e.dispatchEvent(new Event("resize"));
    }
  }
  /**
   * Let the element answer for the pictures it does not carry. A page reads
   * a video's size and frame counts from the element -- to refuse a capture
   * of nothing, to shape a picture-in-picture placeholder, to show them --
   * and an element playing only the sound says 0 by 0 and no frames. So it
   * is given the decoded pictures' answers as properties of its own, which
   * hide the built-in ones until `destroy` takes them away again.
   */
  #Ls() {
    if (this.#_t) return;
    this.#_t = !0;
    const e = this.#e;
    Object.defineProperty(e, "videoWidth", {
      configurable: !0,
      get: () => this.#dt
    }), Object.defineProperty(e, "videoHeight", {
      configurable: !0,
      get: () => this.#mt
    }), Object.defineProperty(e, "getVideoPlaybackQuality", {
      configurable: !0,
      value: () => ({
        creationTime: performance.now(),
        totalVideoFrames: this.#hi,
        // Whole pictures that were never shown: too late to be taken in, or
        // more than are held. A Worker renderer keeps its own count.
        droppedVideoFrames: this.#R.missed + this.#R.queueResetted + this.#oi,
        corruptedVideoFrames: 0
      })
    });
  }
  /** Give the element's own size and frame counts back. */
  #Us() {
    if (!this.#_t) return;
    this.#_t = !1;
    const e = this.#e;
    delete e.videoWidth, delete e.videoHeight, delete e.getVideoPlaybackQuality;
  }
  /** Transfer a picture to the Worker, which sends its buffer back when done. */
  #ks(e) {
    const t = ++this.#Ts;
    try {
      this.#p.postMessage(
        { type: "picture", id: t, picture: e },
        [e.data]
      );
    } catch (i) {
      throw this.#me(e.data), i;
    }
    this.#Nt.set(t, e.data);
  }
  /** Hand back the buffers a Worker that is going away still holds. */
  #Ut() {
    const e = [...this.#Nt.values()];
    this.#Nt.clear();
    for (const t of e) this.#me(t);
  }
  /** Make pushed pictures the only pictures shown, from now on. */
  #Os() {
    this.#E = !0, this.#de(), this.#u.cancel(), this.#Ti(), this.#_ = 0, this.#C(), this.#q(), this.#c = null, this.#z = 0, this.#J = 0, this.#j.hold(), this.#Ct(), this.#Se();
  }
  /** Hand a picture's buffer back to the producer. */
  #me(e) {
    const t = this.decodedVideo.onrelease;
    if (t !== null)
      try {
        t(e);
      } catch (i) {
        queueMicrotask(() => {
          throw i;
        });
      }
  }
  /** Release everything pushed and forget the history, keeping the canvas as it is. */
  #zi() {
    if (!this.#E) return;
    this.#p?.postMessage({
      type: "pictures",
      action: "reset"
    });
    const e = this.#Me;
    this.#Me = [], this.#ei = !1, this.#ti = !1, this.#Dt = Number.NEGATIVE_INFINITY, this.#si = Number.NaN, this.#Te = !1, this.#$e = !1, this.#_ = 0, this.#C(), this.#ct = Number.NEGATIVE_INFINITY, this.#ie = !1, this.#Ne = null, this.#ne = Number.NaN, this.#fe = Number.NaN, this.#q(), this.#H = 0, this.#j.hold();
    for (const t of e) this.#me(t.data);
  }
  /** Release pictures that will neither be shown nor be the neighbour of one that is. */
  #ai(e) {
    const t = this.#Me;
    for (; t.length > 2 && t[2].timestamp <= e; ) {
      const i = t.shift();
      this.#Vi(i.timestamp + i.duration), this.#me(i.data);
    }
  }
  /**
   * Whether something that ended at `end` was there to be shown. What ended
   * at or before the place playback last started from was not: the pictures
   * a seek's target is given as the filter's neighbours, and whatever was
   * still queued when the position jumped past it. Before the first reading
   * of the clock nothing is known to have been skipped.
   */
  #Wi(e) {
    return !(e <= this.#j.origin + M);
  }
  /**
   * Whether something ending at `end` that goes unshown counts against the
   * renderer. Nothing goes up on a hidden page, from when it is hidden until
   * the first refresh after it shows again, and what ended by that refresh
   * passed unseen. Neither was dropped for being late,
   * and counting them would report a background tab as thousands of dropped
   * frames, and every return to it as one more.
   */
  #kt(e) {
    return this.#Mt || !this.#Wi(e) ? !1 : !(this.#j.origin === this.#Ci && e <= this.#Pi + M);
  }
  /** Note whether the page showing the canvas is hidden. */
  #Hi(e) {
    e !== this.#Ye && (this.#Ye = e, this.#$i(), e && (this.#Mt = !0));
  }
  /**
   * Tell the Worker renderer whether the page is hidden, with a reading of
   * the element's clock. The one that goes with the page showing again is a
   * reading like any other to those that follow, which keep their distance
   * from it.
   */
  #$i() {
    const e = this.#p;
    if (!e) return;
    const t = performance.now();
    e.postMessage({
      type: "pageVisibility",
      hidden: this.#Ye,
      video: this.#je(),
      at: t,
      timeOrigin: performance.timeOrigin
    }), this.#Ye || (this.#D = t);
  }
  /**
   * @internal Tell a Worker renderer whether the page showing its canvas is
   * hidden. It has no document of its own to ask. `at`, on the clock whose
   * origin is `timeOrigin`, is when the element state that has been applied
   * to the Worker's video was read.
   *
   * A reading goes out with each of the page's animation frames, and a
   * hidden page is given none, or one from a timer every few seconds (as
   * Firefox does, after one, one, two, four seconds and so on). Meanwhile the
   * clock ran on by itself at the playback rate, while the sound went at the
   * speed it is held to the display with and the output device's own. The
   * reading that comes with the page showing again puts the clock back on
   * the sound before the first refresh is filled from it: filled from the
   * clock as it ran on, that refresh would end the unseen stretch short of
   * where the sound is, and the count would then jump to the next reading
   * over pictures counted as dropped.
   */
  observePageVisibility(e, t, i) {
    !e && this.#E && this.#Ai(this.#qe(t, i)), this.#Hi(e);
  }
  /** Count a decoded picture ending at `end` that was dropped unshown. */
  #Vi(e) {
    this.#kt(e) && this.#R.missed++;
  }
  /** Read the element's clock, as it was at `wall` on this realm's clock. */
  #Ai(e) {
    const t = this.#e;
    this.#j.observe(
      e,
      t.currentTime,
      t.playbackRate,
      !t.paused && !t.seeking && !t.ended
    ) && (this.#R.resynced++, Number.isNaN(this.#ne) && (this.#ie = !1));
  }
  /**
   * @internal Give a Worker renderer a reading of the element's clock, taken
   * at `at` on the clock whose origin is `timeOrigin`. The element state it
   * belongs to has been applied to the Worker's video.
   */
  observeMediaClock(e, t) {
    this.#Ai(this.#qe(e, t));
  }
  /**
   * @internal Give a Worker renderer `DecodedVideoInput.startsAt`, `at`
   * taken on the clock whose origin is `timeOrigin`.
   */
  observeStart(e, t, i) {
    this.#Ne = { media: e, wall: this.#qe(t, i) };
  }
  /**
   * Send the Worker renderer a reading of the element's clock just before its
   * next animation frame.
   *
   * The Worker fills a refresh in its own frame, which comes at the same
   * refresh as the page's and runs within a millisecond or so of it, before a
   * message posted from the page's frame can arrive. A reading taken there is
   * a refresh old by the time it is used; when it is the one that starts the
   * clock, the pictures due in that refresh are not shown. Taken late in the
   * refresh instead, the reading is used in the frame it was taken for.
   *
   * One reading per refresh, as before, and never two closer together than
   * a refresh less the lead: the clock tells an element that plays from one
   * that merely moves by the pace of readings taken about a refresh apart,
   * and two taken together look like a jump. A reading still waiting when
   * this frame comes (the page was busy past its time) goes now, unless a
   * late timer has only just sent one; either way the next is set for the
   * coming refresh.
   */
  #Gs() {
    this.#x !== null && (this.#Qi(), this.#Yi());
    const e = this.#os(), t = this.#X + this.#l - Ae, i = e.setTimeout(
      () => {
        this.#x = null, this.#Yi();
      },
      Math.max(0, t - performance.now())
    );
    this.#x = { timers: e, handle: i };
  }
  /** Send a reading unless the last one went less than a refresh less the lead ago. */
  #Yi() {
    performance.now() - this.#D < this.#l - Ae || this.#Xs();
  }
  #Qi() {
    const e = this.#x;
    e !== null && (this.#x = null, e.timers.clearTimeout(e.handle));
  }
  /** Send the page's reading of the element's clock to the Worker renderer. */
  #Xs() {
    this.#D = performance.now(), this.#p?.postMessage({
      type: "clock",
      video: this.#je(),
      at: performance.now(),
      timeOrigin: performance.timeOrigin
    });
  }
  /** Take in what the coming refresh needs and put up what belongs on it. */
  #zs() {
    const e = this.#e;
    this.#S || this.#Ai(performance.now());
    const t = this.#X + this.#l;
    if (e.paused)
      this.#Ne = null, this.#ne = Number.NaN, this.#ie = !1;
    else if (this.#Ne !== null) {
      const h = this.#Ne;
      if (t < h.wall) {
        if (!this.#ie) return;
        const o = this.#ft;
        this.#Zi(this.#ci(t, o), o, !1);
        return;
      }
      this.#Ne = null, this.#ie = !0, this.#ce = h.media + (t - h.wall) * e.playbackRate / 1e3, this.#Ve = t, this.#ft = e.playbackRate, this.#ne = t, this.#fe = Number.NaN;
    }
    let i = this.#j.rate;
    const s = this.#j.at(t);
    let r;
    if (!Number.isNaN(this.#ne) && (Number.isNaN(s) || !(i > 0))) {
      if (t - this.#ne > yt) {
        this.#ne = Number.NaN, this.#ie = !1;
        return;
      }
      i = this.#ft, r = this.#Ve === t ? this.#ce : this.#ci(t, i);
    } else {
      if (this.#ne = Number.NaN, Number.isNaN(s)) return;
      r = e.paused ? s : this.#qs(s, i);
    }
    this.#Zi(r, i, e.paused);
  }
  /**
   * Fill the coming refresh, whose media time is `time`: take in what it
   * needs and put up what belongs on it.
   */
  #Zi(e, t, i) {
    if (this.#Ye) return;
    this.#Mt && (this.#Mt = !1, this.#Pi = e, this.#Ci = this.#j.origin);
    const s = this.#re;
    this.#es(e, t, i, this.#js()), this.#Ws(e, t), this.#V(s) && this.#Zs(e, t, i);
  }
  /**
   * Take in pictures until the history holds the successor of every picture
   * whose outputs are due within the lookahead of `time`, the media time of
   * the refresh being filled.
   */
  #Ws(e, t) {
    const i = this.#re, s = Mt * this.#l * Math.max(1, t) / 1e3;
    for (this.#ai(e); ; ) {
      const A = this.#Me[0];
      if (A === void 0 || (this.#Te ? this.#ue[this.#F].timestamp : A.timestamp - A.duration) > e + s || (A.width === this.#z && A.height === this.#J ? this.#Ki() : w) < this.#Hs(A))
        break;
      if (this.#Me.shift(), this.#$s(A, e, t), !this.#V(i)) return;
      this.#ai(e);
    }
    if (!this.#Te || this.#$e || this.#Ki() < this.#ji())
      return;
    const r = this.#ue[this.#F], h = this.#Me[0];
    if (h !== void 0 && h.timestamp - (r.timestamp + r.duration) <= M)
      return;
    const o = O * t / 1e3;
    (this.#ei || r.timestamp <= e + o) && (this.#ui(!0, e, t), this.#$e = !0);
  }
  /** Output slots a filtered picture takes. A repeated first field shares the first one's. */
  #ji() {
    return this.#I && !this.#Z ? 2 : 1;
  }
  /** Output slots taking `picture` in can fill. */
  #Hs(e) {
    const t = !e.interlaced || !this.#Ie;
    return (this.#Te ? this.#ji() : 0) + (t ? 1 : 0);
  }
  /** Whether an output slot holds nothing still wanted. */
  #qi(e) {
    const t = this.#a[e];
    if (t === void 0) return !1;
    const i = this.#c;
    if (i?.kind === "texture" && i.texture === t.texture)
      return !1;
    for (const s of this.#le)
      if (s.slot === e) return !1;
    return !0;
  }
  #Ki() {
    let e = 0;
    for (let t = 0; t < this.#a.length; t++)
      this.#qi(t) && e++;
    return e;
  }
  /** The next free output slot round the ring, or null. */
  #Ji() {
    for (let e = 1; e <= w; e++) {
      const t = (this.#d + e) % w;
      if (this.#qi(t)) return t;
    }
    return null;
  }
  /**
   * Take a decoded picture into the history and filter the picture before it,
   * which has its successor now.
   */
  #$s(e, t, i) {
    this.#Ni = e.duration / (e.interlaced ? e.repeatFirstField ? 3 : 2 : 1);
    const s = this.#ti ? this.#ue[this.#F] : null, r = s === null ? 0 : s.timestamp + s.duration, h = e.width !== this.#z || e.height !== this.#J, o = s === null || h || e.timestamp < r - M || e.timestamp - r > V, A = !o && e.timestamp - r > M, u = !e.interlaced || !this.#Ie, a = this.#Te, f = this.#$e;
    this.#Te = !1, this.#$e = !1, a && !f && (o || u) && !h && this.#ui(!0, t, i, e.timestamp), o ? (s !== null && this.#R.discontinuities++, this.#_ = 0, this.#q(), this.#H = 0) : s !== null && !u && s.interlaced && s.topFieldFirst !== e.topFieldFirst && this.#q(!0);
    const d = performance.now();
    this.#Fi(d), this.#ht = d;
    const l = this.#re, c = this.#Lt(!1);
    try {
      if (h && (this.#Di(e.width, e.height), this.#a.length !== w))
        throw new Error("decoded pictures have no output textures");
      this.#Vs(e);
    } catch (m) {
      this.#xe(c), this.#Pt(
        m instanceof Error ? m.message : String(m)
      );
      return;
    } finally {
      this.#me(e.data);
    }
    if (u)
      e.interlaced || (this.#H > 0 && this.#H--, this.#ut = !0), this.#Ys(), this.#_ = 0;
    else {
      if (a && !o && !(f && A)) {
        const m = this.#ue[(this.#F + T - 1) % T];
        this.#ri = m.topFieldFirst, this.#is(), this.#V(l) && this.#ss(
          A ? 1 : 0,
          Math.round(m.timestamp * 1e3),
          this.#I
        ), this.#V(l) && this.#ui(!1, t, i);
      } else
        this.#qt = A;
      this.#ut = !1, this.#Te = !0;
    }
    if (!this.#V(l)) {
      this.#te || this.#xe(c);
      return;
    }
    this.#xe(c), this.#Re += performance.now() - d, this.#Ae++, this.#Ri(d);
  }
  /** Convert a decoded picture into the next history slot. */
  #Vs(e) {
    this.#F = (this.#F + 1) % T, this.#lt.convert(e, this.#o[this.#F]);
    const t = this.#ue[this.#F];
    t.timestamp = e.timestamp, t.duration = e.duration, t.interlaced = e.interlaced, t.topFieldFirst = e.topFieldFirst, t.repeatFirstField = e.repeatFirstField, this.#_ = Math.min(this.#_ + 1, T), this.#ti = !0;
  }
  /** Queue the newest picture as it is, both fields woven. */
  #Ys() {
    const e = this.#ue[this.#F], t = this.#Ji();
    if (t === null) {
      this.#R.late++;
      return;
    }
    this.#d = t, this.#As(
      this.#o[this.#F],
      !0,
      this.#a[t].framebuffer
    ), this.#le.push({
      slot: t,
      time: e.timestamp,
      picture: e.timestamp,
      end: e.timestamp + e.duration,
      scan: ce(e)
    });
  }
  /**
   * Filter the waiting picture into its outputs: against its successor, or
   * against itself with `flush`, where `follower` is the time of the picture
   * that comes after it without being its neighbour, if there is one yet.
   * Each output is queued at its own media time: a field at its field's
   * time, a film frame at its place in the film cadence, one picture a frame
   * at the first field's time.
   */
  #ui(e, t, i, s = Number.POSITIVE_INFINITY) {
    const r = this.#ue[e ? this.#F : (this.#F + T - 1) % T], h = this.#le;
    for (; h.length > 0 && h.at(-1).picture === r.timestamp; )
      h.pop();
    this.#ri = r.topFieldFirst;
    const o = e ? s : this.#ue[this.#F].timestamp, A = ce(r), u = r.timestamp + r.duration;
    let a = !1;
    if (this.#Z && !e) {
      const f = this.#W.phase;
      if (f === z) {
        this.#yt++;
        return;
      }
      const d = r.timestamp + (le[f] ?? 0) * r.duration;
      a = this.#li(
        d,
        d + r.duration * G / ue,
        o,
        r.timestamp,
        u,
        !1,
        null,
        e,
        A,
        t,
        i
      ) !== null;
    } else if (!this.#I)
      a = this.#li(
        r.timestamp,
        o,
        o,
        r.timestamp,
        u,
        !1,
        null,
        e,
        A,
        t,
        i
      ) !== null;
    else {
      const f = r.repeatFirstField ? 3 : 2, d = r.duration / f;
      let l = null;
      for (let c = 0; c < f; c++) {
        const m = r.timestamp + c * d, E = this.#li(
          m,
          c + 1 < f ? m + d : o,
          o,
          r.timestamp,
          u,
          c === 1,
          c === 2 ? l : null,
          e,
          A,
          t,
          i
        );
        c === 0 && (l = E), E !== null && (a = !0);
      }
    }
    !a && o <= t && r.timestamp > this.#ct && this.#Vi(u);
  }
  /**
   * Filter one output into a slot and queue it for `at`, unless it can never
   * be shown. `until` is when the output after it is due and `pictureUntil`
   * when the next picture is; `picture` and `pictureEnd` are the picture's
   * own time and end. `slot` is a slot already holding the same field.
   * Returns the slot, or null.
   */
  #li(e, t, i, s, r, h, o, A, u, a, f) {
    if (!this.#Qs(e, t, i, a, f))
      return e > this.#ct && this.#kt(t) && this.#R.late++, null;
    if (o === null) {
      if (o = this.#Ji(), o === null)
        return this.#R.late++, null;
      this.#d = o, this.#we(A, h, this.#a[o].framebuffer);
    }
    return this.#le.push({
      slot: o,
      time: e,
      picture: s,
      // A film frame is due past the time of the picture after it.
      end: Number.isFinite(i) ? Math.max(t, i) : r,
      scan: u
    }), o;
  }
  /**
   * Whether an output due from `at` until `until` can be shown. A refresh
   * shows the newest output due by then, so one whose successor is due before
   * the next refresh after `at` is never seen: at rates the display cannot
   * keep up with, or after it was due. Refreshes are predicted from `time`,
   * the media time of the coming one, with a margin for the hysteresis.
   * While the clock stands still every output of a current picture is kept,
   * since the one due at a paused position can be any of them.
   */
  #Qs(e, t, i, s, r) {
    if (r === 0) return i > s;
    const h = 2 * O * r / 1e3;
    if (t <= s - h) return !1;
    const o = this.#l * r / 1e3;
    if (t - e + 2 * h >= o) return !0;
    const A = Math.max(0, Math.ceil((e - h - s) / o));
    return s + A * o < t + h;
  }
  /**
   * Put up the output the coming refresh should show.
   *
   * Playing, that is the newest output due by `time`. Where an output's time
   * is within the hysteresis of `time`, the refresh advances by as many
   * outputs as the last one did if it can, so that the one slip a field rate
   * the refresh does not divide into must make happens once rather than
   * flapping.
   *
   * Paused, it is the same: the output due at the paused position, which is
   * where play resumes from, so that the outputs after it follow on. (The
   * first output of the picture the position falls in instead would step
   * the picture back a field at a pause in the second, and pass that field
   * over when play resumes.) Where nothing newer than the output up is due,
   * that output stays, and outputs passed over are no lateness: a seek
   * while paused jumps over them.
   */
  #Zs(e, t, i) {
    this.#es(e, t, i, this.#le.length) && this.#Js(this.#le.shift());
  }
  /**
   * Take out of the queue what the refresh at `time` does not show, as far
   * as the output at `end`: the outputs a jump of the position left behind,
   * those shown already in an earlier version, and those before the newest
   * one due, which stays at the head. Returns whether one is due.
   */
  #es(e, t, i, s) {
    const r = this.#le;
    let h = 0;
    for (; h < s && !this.#Wi(r[h].end); ) h++;
    let o = h;
    for (; o < s && r[o].time <= this.#ct; )
      o++;
    const A = M * (i ? 1 : t);
    let u = -1;
    for (let a = o; a < s && r[a].time <= e + A; a++)
      u = a;
    if (!i)
      for (let a = o; a < u; a++) {
        const f = r[a + 1].time;
        f <= e && this.#kt(f) && this.#R.late++;
      }
    return r.splice(0, Math.max(o, u)), u >= 0;
  }
  /**
   * Where the outputs of the waiting picture begin in the queue, if it was
   * filtered against itself: it gets them again when its successor comes,
   * and counts for itself then what of them the canvas has gone past.
   */
  #js() {
    const e = this.#le;
    let t = e.length;
    if (!this.#Te || !this.#$e) return t;
    const i = this.#ue[this.#F].timestamp;
    for (; t > 0 && e[t - 1].picture === i; ) t--;
    return t;
  }
  /**
   * The media time of the refresh being filled while playing, from `reading`,
   * the clock's.
   *
   * Decoded pictures are shown against a count of refreshes, as mpv's display
   * sync shows frames, rather than against the clock read at each refresh,
   * which near the boundary of two outputs would show one twice and skip the
   * other at the smallest wobble. The count moves the media time on by a
   * fixed step each refresh. Where the screen runs within
   * `MAX_DISPLAY_DEVIATION` of a whole number of picture steps a refresh (or
   * of refreshes a step), the step is exactly that, so that every refresh
   * moves by whole steps and none is ever shown twice or passed over; the
   * sound is then played that much faster or slower to stay with the
   * pictures (`avDifference`, which the player steers the sound's speed by).
   * Elsewhere it is the refresh at this speed.
   *
   * The clock starts the count, so that the output due at the refresh being
   * filled goes up first, and moves it by whole steps where it has come
   * further from the count than `AV_CORRECTION_SECONDS` and a step: that
   * much is no wobble or rounding but a stall, which the sound's speed would
   * take too long over. While the clock stands -- a seek, a wait for data --
   * there is nothing to count, and the time is the reading.
   */
  #qs(e, t) {
    const i = this.#X + this.#l, s = this.#ts(t);
    if (!(t > 0))
      return this.#ie = !1, e;
    if (!this.#ie)
      this.#ie = !0, this.#ce = e, this.#ft = t, this.#fe = Number.NaN;
    else {
      this.#ci(i, t);
      const r = e - this.#ce;
      Math.abs(r) >= Math.max(Ft * t, s) && (this.#ce += Math.trunc(r / s) * s);
    }
    return this.#Ve = i, this.#Ks(e - this.#ce), this.#ce;
  }
  /** Move the count on to the refresh at `target`: by the refreshes since its last. */
  #ci(e, t) {
    const i = Math.max(
      1,
      Math.round((e - this.#Ve) / this.#l)
    );
    return this.#ce += i * this.#ts(t), this.#Ve = e, this.#ft = t, this.#ce;
  }
  /**
   * Media seconds the count of `#countRefresh` moves by a refresh at speed
   * `rate`: whole picture steps where the screen is close enough to them,
   * else the refresh itself.
   */
  #ts(e) {
    const t = this.#l * e / 1e3, i = this.#Ni;
    if (!(i > 0)) return t;
    const s = t / i, r = s >= 1 ? Math.round(s) : 1 / Math.round(1 / s);
    return Math.abs(s / r - 1) <= Rt ? r * i : t;
  }
  /** Average the sound's lead over the output just shown, for `avDifference`. */
  #Ks(e) {
    const t = performance.now(), i = t - this.#Si;
    this.#Si = t, Number.isNaN(this.#fe) || i > oe ? this.#fe = e : this.#fe += (e - this.#fe) * i / oe;
  }
  #Js(e) {
    const t = performance.now(), i = this.#Lt(!0);
    this.#gi(e.slot), this.#xe(i), this.#ke += performance.now() - t, this.#ye++, this.#ii = e, this.#ct = e.time;
  }
  /** Take one input into the shared history and decide its YADIF or IVTC presentation. */
  #Ot(e, t) {
    const i = this.#re;
    if (this.#V(i) && (this.#er(t.mediaTime), !!this.#V(i) && t.width > 0 && t.height > 0)) {
      let s = !1;
      if (!this.#tt && this.#e.seeking) {
        const c = this.#e.buffered, m = this.#L >= ne ? this.#L / 1e3 : k / 1e3;
        for (let E = 0; E < c.length; E++)
          if (t.mediaTime >= c.start(E) && t.mediaTime < c.end(E) && Math.abs(t.mediaTime - this.#e.currentTime) <= m) {
            s = !0;
            break;
          }
      }
      if (s && (this.#tt = !0), (this.#z === 0 || this.#J === 0) && this.#Di(t.width, t.height), !this.#V(i)) return;
      if (this.#U && !this.#U.interlaced) {
        const c = performance.now();
        this.#Fi(c), this.#ht = c, this.#H > 0 && this.#H--, this.#ut = !0, this.#nr(), this.#Re += performance.now() - c, this.#Ae++, this.#ye++, this.#Ri(c);
        return;
      }
      const r = t.mediaTime - this.#et, h = t.mozTiming, o = s || (h ? h.discontinuity || r < 0 || r > V : r < 0 || r > V);
      o && (this.#_ = 0, this.#L = 0, this.#R.discontinuities++, this.#C(), this.#q(), (s || !this.#ut) && (this.#H = 0)), this.#ut = !1;
      const A = this.#hr(t.presentedFrames, o);
      if (this.#_ > 0 && t.mediaTime === this.#et && (!h || t.presentedFrames === this.#Wt))
        return;
      if (!o) {
        const c = h?.periodMs ?? 0;
        c > 0 ? this.#rs(
          c * (this.#e.playbackRate || 1) / 1e3,
          1
        ) : this.#_ > 0 && r > 0 && this.#rs(r, A + 1);
      }
      this.#et = t.mediaTime, this.#Wt = t.presentedFrames;
      const u = performance.now();
      this.#Fi(u), this.#ht = u;
      const a = performance.now(), f = this.#Lt(!1);
      if (this.#us(), this.#is(), !this.#V(i)) {
        this.#te || this.#xe(f);
        return;
      }
      if (this.#ss(
        A,
        t.presentedFrames,
        this.#I && this.#vt()
      ), !this.#V(i)) {
        this.#te || this.#xe(f);
        return;
      }
      const l = this.#Ss(t, e) + this.#l;
      if (this.#Z)
        if (this.#vt()) {
          const c = this.#W.phase;
          if (c === z)
            this.#yt++, this.#pe++;
          else {
            const m = this.#L * G / ue, E = this.#mi(1, e, m), b = le[c] ?? 0, v = E || this.#Y === null ? l + m : l + b * this.#L;
            this.#Gt(
              "film",
              !1,
              this.#fi("film", v, m),
              m
            );
          }
        } else
          this.#we(!1, !1, null);
      else if (this.#I && this.#vt()) {
        const c = this.#L / 2, E = this.#mi(2, e, c) || this.#Y === null ? l + c * 2 : l, b = this.#fi("field", E, c);
        this.#Gt("field", !1, b, c), this.#Gt("field", !0, b + c, c);
      } else if (this.#vt()) {
        const c = this.#L, E = this.#mi(1, e, c) || this.#Y === null ? l + c : l;
        this.#Gt(
          "frame",
          !1,
          this.#fi("frame", E, c),
          c
        ) || (this.#R.late++, this.#we(!1, !1, null));
      } else
        this.#R.late += this.#r.length, this.#C(), this.#we(!1, !1, null);
      this.#be = Math.max(
        this.#be,
        this.#r.length
      ), this.#xe(f), this.#Re += performance.now() - a, this.#Ae++, this.#Ri(u);
    }
  }
  /** Rebuild the detector a retry point stood the engine back up for. */
  #is() {
    if (this.#G && !this.#_e && !this.#n)
      try {
        this.#Ui();
      } catch (e) {
        this.#It(
          `film detector unavailable: ${e instanceof Error ? e.message : String(e)}`
        );
      }
  }
  /**
   * Run the pulldown detection for the frame behind the newest, which is the
   * one about to be filtered. `missed` is how many frames went unseen before
   * the newest, `frame` labels the debug overlay, and `secondFields` is
   * whether the frame's second field is drawn too.
   */
  #ss(e, t, i) {
    if (this.#Ft = !1, this.#De = !1, this.#jt = !1, this.#G && !this.#_e) {
      let s = !1;
      if (this.#_ === T && e === 0)
        try {
          this.#Ms(), this.#Ds(), s = !0;
        } catch (r) {
          this.#It(
            `film detection failed: ${r instanceof Error ? r.message : String(r)}`
          );
        }
      else
        this.#q(!0);
      this.#Rt[this.#W.phase] = (this.#Rt[this.#W.phase] ?? 0) + 1, this.#Z = this.#W.phase !== 0 && this.#W.run >= j, this.#Z ? this.#H = _t : this.#H > 0 && this.#H--, this.#Ft = s && !this.#qt, this.#De = this.#Ft && this.#H > 0, this.#jt = this.#De && !this.#Z && i && this.#_s(), this.#De && !this.#Z && this.#R.matched++, this.#oe && (this.#_i = this.#Ns(t));
    }
    this.#qt = e > 0;
  }
  #V(e) {
    return !this.#te && this.#B && e === this.#re;
  }
  #er(e) {
    const t = this.#re;
    let i;
    for (let h = this.#Be.length - 1; h >= 0; h--) {
      const o = this.#Be[h];
      if (o.start <= e + 1e-6) {
        i = o;
        break;
      }
    }
    if (i?.codedSize && (i.codedSize.width !== this.#z || i.codedSize.height !== this.#J) && this.#Di(i.codedSize.width, i.codedSize.height), !this.#V(t)) return;
    const s = i?.scan;
    if (!s || this.#U?.interlaced === s.interlaced && this.#U.topFieldFirst === s.topFieldFirst)
      return;
    const r = this.#U?.interlaced;
    this.#U = s, this.#_ = 0, this.#C(), this.#Ze() && (r !== s.interlaced && (this.#L = 0), s.interlaced && (this.#S || this.#w === "main") ? this.#Se() : this.#pi(), this.#q());
  }
  /**
   * Whether pictures are being filtered ahead of time and queued, rather than
   * drawn as their frame arrives.
   *
   * A picture for every frame has nothing to schedule -- there is one of them
   * and it goes up now -- and neither has a filter that has yet to see two
   * frames go by, since until then there is no idea how long a frame lasts.
   */
  #vt() {
    return (this.#I || this.#G) && this.#L > 0 && this.#a.length === w;
  }
  /**
   * How long a frame lasts in wall time, kept as a smoothed estimate.
   *
   * Taken from the frames themselves rather than from a frame rate nobody
   * reports, and in wall time, so a rate other than 1 moves the fields with
   * it. A frame the callback never saw makes the step between two of them a
   * whole multiple of the period, and dividing that back out matters: taken
   * at face value, one missed frame would put every field of the next one
   * half a frame late and hold the picture through a refresh it should have
   * moved in.
   */
  #rs(e, t) {
    const s = e * 1e3 / (this.#e.playbackRate || 1) / t;
    s < ne || s > k || (this.#L = this.#L > 0 && s > this.#L * bt ? this.#L + (s - this.#L) * pt : s);
  }
  /**
   * Filter one field into an output texture and put it in the queue.
   *
   * The three frames the filter reads are only the right three between one
   * frame arriving and the next, so both fields of a frame are built here and
   * held as pictures. What is queued after that is a copy waiting for a
   * moment, which no later frame can take away.
   */
  #Gt(e, t, i, s) {
    const r = this.#ns();
    if (r === null) return !1;
    const h = this.#a[r];
    if (!h) return !1;
    for (this.#d = r; this.#r.length > 0 && this.#r[0]?.slot === r; )
      this.#r.shift(), this.#R.late++;
    this.#we(!1, t, h.framebuffer);
    const o = {
      slot: r,
      at: i,
      duration: s,
      cadence: e,
      phase: e === "film" ? this.#W.phase : e === "field" ? t ? 2 : 1 : 0,
      droppedBefore: this.#pe
    };
    return this.#pe = 0, this.#r.push(o), this.#Y = o, !0;
  }
  /**
   * When a picture goes up: one duration after the last one of its cadence,
   * nudged towards the clock by a fraction of the gap so that the schedule
   * follows it without a picture ever moving across a refresh. (otya)
   *
   * `ideal` is when this frame would go up if it were the only one. Frames
   * do not arrive evenly. Where the frame period and the refresh nearly
   * divide, a frame arrives a refresh early or late now and then, and for
   * seconds at a time while the two drift past each other. An early frame is
   * harmless because its pictures wait. A late frame has missed its moment,
   * so the chain restarts from where the frame is. That costs a refresh with
   * nothing new to show, which cannot be avoided. The cost should be paid
   * only once. The frames after it arrive on time, which now counts as a
   * refresh early, and pulling the chain back to them would skip a picture to
   * undo a delay nobody sees. So the chain keeps the lateness it was pushed
   * to (`#scheduleLag`), treats frames that arrive at that phase as on time,
   * and puts frames that are late by no more than the lag covers on the chain.
   *
   * Frames arrive on refreshes. At whatever phase a frame arrives, the
   * remainder of its distance from the chain after removing whole refreshes
   * is the chain's own drift against the refresh grid, and each frame
   * corrects part of it. The lag is kept in whole refreshes for the same
   * reason. A chain held half a refresh off the grid makes each pair of
   * fields come due together, and one of each pair is dropped.
   *
   * The lag follows what frames actually do. If no frame arrives at the
   * lag's phase within SCHEDULE_WINDOW pictures, the lag moves to the nearest
   * phase they did arrive at. If that phase is earlier than the chain allows
   * for, the chain moves up to it, which skips one picture. A frame more than
   * a refresh off on either side is not jitter, and the chain restarts from
   * the clock.
   */
  #fi(e, t, i) {
    if (!(i > 0)) return t;
    const s = this.#Y, r = this.#l;
    if (s !== null && s.cadence === e) {
      const h = s.at + s.duration, o = h - t, A = Math.round(o / r), u = A - this.#O, a = o - A * r;
      if (A >= 0 && u <= 1) {
        const f = h + Math.max(
          -he,
          Math.min(he, -a * Tt)
        );
        if (u === 0)
          return this.#k = 0, f;
        if (this.#k === 0 || u > 0 != this.#se > 0 ? (this.#k = 0, this.#se = u) : Math.abs(u) < Math.abs(this.#se) && (this.#se = u), ++this.#k < xt) return f;
        const d = this.#se;
        return this.#k = 0, d < 0 ? (this.#O += d, f) : (this.#R.resynced++, this.#di(f - d * r));
      }
      if (A < 0 && this.#O - A <= 1)
        return this.#O -= A, this.#k = 0, this.#R.resynced++, this.#di(t);
    }
    return this.#O = 0, this.#k = 0, s !== null && this.#R.resynced++, this.#di(t);
  }
  /** Start the chain again at `at`, which is where the caller's picture goes. */
  #di(e) {
    for (let t = this.#r.at(-1); t && t.at >= e; )
      this.#r.pop(), this.#R.late++, t = this.#r.at(-1);
    return e;
  }
  /** Make room without treating ordinary capacity pressure as clock divergence. */
  #mi(e, t, i) {
    const s = this.#r.at(-1), r = (Q + 1) * Math.max(this.#l, i);
    if (s && s.at - t > r)
      return this.#C(), this.#R.queueResetted++, !0;
    const h = Math.max(
      0,
      this.#r.length + e - Q
    );
    let o = 0, A = 0;
    for (; A < h; ) {
      const u = this.#r.shift();
      if (!u) break;
      o += u.duration, A++;
    }
    for (const u of this.#r) u.at -= o;
    return this.#R.late += A, !1;
  }
  /** Select an output whose pixels are not still represented by the canvas or queue. */
  #ns() {
    const e = this.#c?.kind === "texture" ? this.#c.texture : null, t = new Set(this.#r.map(({ slot: s }) => s));
    for (let s = 1; s <= w; s++) {
      const r = (this.#d + s) % w, h = this.#a[r];
      if (h && h.texture !== e && !t.has(r))
        return r;
    }
    const i = this.#r[0];
    if (i) {
      const s = this.#a[i.slot];
      if (s && s.texture !== e) return i.slot;
    }
    return null;
  }
  /** The loop that puts filtered fields up, and the only thing that draws. */
  #Se() {
    this.#m === null && (!this.#B || this.#ae || (this.#$ = 0, this.#m = this.#Ke(this.#Ei)));
  }
  #pi() {
    this.#Xt(this.#m), this.#m = null, this.#Qi(), this.#C();
  }
  #Ei = (e) => {
    if (this.#m = null, !this.#B || this.#ae) return;
    this.#tr(e);
    const t = this.#re;
    if (this.#E)
      this.#S || this.#w === "main" ? this.#zs() : this.#Gs();
    else {
      if (this.#u.flush(e), !this.#V(t)) return;
      this.#w === "main" && this.#sr(this.#X, e);
    }
    this.#V(t) && (this.#m = this.#Ke(this.#Ei));
  };
  /**
   * Fit a grid of refreshes (period and phase) to the animation frames. rAF
   * timestamps wander by a millisecond or so, which is more than the
   * nearest-refresh decision in #present can take; the grid is what it
   * compares against. A frame far off the grid restarts it. (otya)
   *
   * The restart takes the frame's time for the grid's phase, and the step to
   * it for the period only where the step before was as long: a screen that
   * changed its rate gives one step after another of the new length, and a
   * single frame off the grid gives one step of any length. A page that shows
   * again after being hidden is given its first frame at once, at no
   * refresh's time, and the next at the refresh, a few milliseconds later
   * (Firefox 161: 2 to 17 ms); taken for the period, that step had the
   * refreshes after it counted by the millisecond until the grid was
   * restarted again, and a field passed over at the return.
   */
  #tr(e) {
    const t = e - this.#$, i = this.#N;
    this.#$ = e, this.#N = t;
    const s = Math.max(1, Math.round(t / this.#l)), r = this.#X + s * this.#l, h = e - r;
    if (this.#X === 0 || t <= 0 || t > k || Math.abs(h) > this.#l / 4) {
      t >= 1 && t <= k && Math.abs(t - i) <= t / 4 && (this.#l = t), this.#X = e, Number.isNaN(this.#ne) && (this.#ie = !1);
      return;
    }
    this.#l += h / s * gt, this.#X = r + h * wt;
  }
  /**
   * Where animation frames come from, and the clock their timestamps carry.
   *
   * For Worker rendering it is the host the Worker entry supplied, whose
   * frames are already this realm's. Otherwise it is the window of the
   * document the canvas is in, which is the window that composites it -- and
   * which a document picture-in-picture window becomes by adopting the
   * element. The element is consulted as well, because the two move together
   * and either may be read first while a move is in progress.
   */
  #hs() {
    const e = this.#S;
    if (e)
      return { frames: e, origin: performance.timeOrigin };
    const t = this.#as();
    return t === null ? { frames: Ct, origin: performance.timeOrigin } : { frames: t, origin: t.performance.timeOrigin };
  }
  /**
   * Ask the current source for one frame, on this module's clock.
   *
   * An animation frame is timestamped against the clock of the window that
   * served it, and after an adoption that is not the clock the presentation
   * deadlines are on. The conversion belongs to the request rather than to
   * the callback: the source that was asked is the source that answers, so
   * the origin captured here is the right one however often the owner moves.
   */
  #Ke(e) {
    const { frames: t, origin: i } = this.#hs(), s = t.requestAnimationFrame(
      (r) => e(this.#qe(r, i))
    );
    return { frames: t, handle: s };
  }
  /** Timers of the window the loop's animation frames come from. */
  #os() {
    return this.#as() ?? It;
  }
  /** The window that composites the canvas, or null in none. */
  #as() {
    return this.#i.ownerDocument?.defaultView ?? this.#e.ownerDocument?.defaultView ?? null;
  }
  /** Cancel a pending animation frame through the source that issued it. */
  #Xt(e) {
    e?.frames.cancelAnimationFrame(e.handle);
  }
  /**
   * Follow the window that composites the canvas.
   *
   * A request already outstanding on the previous window is not merely late.
   * A window that has gone hidden serves no animation frames at all, so
   * waiting for that callback to notice the move waits for something that
   * will not happen; and cancelling it anywhere but on that same window
   * leaves it outstanding. Every other thing still being observed -- a frame
   * arriving, a layout, the old window saying it is going away -- re-points
   * both requests instead.
   *
   * Nothing queued moves: presentation deadlines are on this module's clock,
   * which no adoption changes. Only the refresh grid starts again, because a
   * grid describes one compositor and this is a different one.
   */
  #vi() {
    if (this.#S) return;
    this.#ir(), this.#g && this.#Hi(this.#g.hidden);
    const { frames: e } = this.#hs(), t = this.#m !== null && this.#m.frames !== e, i = this.#f !== null && this.#f.frames !== e;
    !t && !i || (this.#$ = 0, t && (this.#Xt(this.#m), this.#m = this.#Ke(this.#Ei)), i && (this.#Xt(this.#f), this.#f = this.#Ke(this.#xi)));
  }
  /** Watch the current document for visibility changes and DOM adoption. */
  #ir() {
    const e = this.#S ? null : this.#i.ownerDocument ?? null;
    e !== this.#g && (this.#g?.removeEventListener(
      "visibilitychange",
      this.#bi
    ), this.#g = e, e?.addEventListener("visibilitychange", this.#bi), this.#M?.disconnect(), e && this.#M?.observe(e, { childList: !0, subtree: !0 }));
  }
  #bi = () => {
    this.#te || this.#vi();
  };
  /** Deliver faster-playback captures even when a Worker owns the drawing loop. */
  #zt() {
    this.#S || this.#E || this.#f !== null || !this.#u.captureDriven || !this.#B || this.#ae || (this.#f = this.#Ke(this.#xi));
  }
  /** Cancel the page's pending capture delivery. */
  #Ti() {
    this.#Xt(this.#f), this.#f = null;
  }
  /** Flush captured pictures on the refresh that will present them. */
  #xi = (e) => {
    if (this.#f = null, !this.#B || this.#ae) return;
    const t = this.#re;
    this.#u.flush(e), this.#V(t) && this.#u.captureDriven && (this.#f = this.#Ke(this.#xi));
  };
  /**
   * Put up whichever filtered field belongs on the screen next.
   *
   * What is drawn during an animation frame reaches the screen at the composite
   * after it, so that is the moment being filled, and a field goes up at
   * whichever composite falls nearest the moment it stands for -- half a
   * refresh either side of it. Where two of them have come due since the last
   * one, only the newer is shown: a screen has one picture per refresh, and
   * the older of the two is a moment the viewer should already be past.
   *
   * Near the half-refresh boundary a picture goes the way the last one went,
   * so that the slip a cadence the refresh does not divide into must make
   * every so often happens once rather than flapping.
   */
  #sr(e, t) {
    const i = this.#l / 2, s = (A) => {
      const u = A.at - e;
      return u <= i - O ? !0 : u > i + O ? !1 : this.#he > 0;
    };
    for (; this.#r[1] && s(this.#r[1]); )
      this.#R.late++, this.#r.shift();
    const r = this.#r[0];
    if (!r || !s(r)) return;
    this.#r.shift(), this.#he = r.at - e;
    const h = performance.now(), o = this.#Lt(!0);
    this.#gi(r.slot), this.#xe(o), this.#ke += performance.now() - h, this.#ye++, this.#oe && this.#rr(r, t), this.#K = t;
  }
  /** Preserve upstream's opt-in presentation timing log in either renderer. */
  #rr(e, t) {
    const i = this.#K === 0 ? 0 : t - this.#K, s = i / this.#l, r = e.cadence === "film" ? `phase ${e.phase}` : e.cadence === "field" ? `field ${e.phase}` : "frame", h = e.phase === 0 ? "duplicate" : `phase ${z}`, o = e.droppedBefore > 0 ? `, ${h} dropped before it` + (e.droppedBefore > 1 ? ` (${e.droppedBefore})` : "") : "";
    console.log(
      `yadif: +${i.toFixed(2)} ms (${s.toFixed(2)} refreshes) ${e.cadence} ${r}, due ${(e.at - t).toFixed(2)} ms${o}`
    );
  }
  /** Copy one of the filtered pictures onto the canvas. */
  #gi(e) {
    const t = this.#a[e];
    t && this.#wi(t.texture);
  }
  /** Put a progressive frame through unchanged, keeping one display surface. */
  #nr() {
    this.#us();
    const e = this.#o[this.#F];
    e && this.#wi(e, !0), this.#_ = 0;
  }
  /** Apply visibility on the page; a Worker reports only the desired state. */
  #ge(e) {
    if (this.#S) {
      this.#S.onVisibility(e);
      return;
    }
    this.#i.style.visibility = e ? "visible" : "hidden";
  }
  #wi(e, t = !1, i = !0) {
    this.#As(e, t, null), this.#c = { kind: "texture", texture: e, flip: t }, this.#ge(!0), i && this.#Ce++;
  }
  /** Copy a texture onto the canvas or into an output. */
  #As(e, t, i) {
    const s = this.#s;
    s.bindFramebuffer(s.FRAMEBUFFER, i), s.useProgram(this.#b), s.activeTexture(s.TEXTURE0), s.bindTexture(s.TEXTURE_2D, e), s.uniform1i(this.#T, 0), s.uniform1i(this.#P, t ? 1 : 0), s.viewport(0, 0, this.#z, this.#J), s.drawArrays(s.TRIANGLES, 0, 3);
  }
  /**
   * Account for the frames between this one and the last one seen.
   *
   * There is no event for a frame the callback was not run for; the only sign
   * of one is that the count of frames went up by more than one. That count
   * comes from the compositor where it provides one, and otherwise from
   * VideoFrames. Frames thrown away either side of a discontinuity are not
   * counted: the held frames were being dropped anyway, and a seek presents
   * what it passes over.
   *
   * Returns how many frames were missed between the last one and this one.
   */
  #hr(e, t) {
    let i = 0;
    return this.#nt !== 0 && !t && (i = Math.max(0, e - this.#nt - 1), this.#R.missed += i), this.#nt = e, i;
  }
  /**
   * Frames stopped arriving for a while -- a pause, a stall, a tab in the
   * background -- and a rate averaged over time nothing was asked of the
   * filter says nothing about it. Begin the interval at this frame.
   */
  #Fi(e) {
    e - this.#ht <= re || (this.#gt = e, this.#Ae = 0, this.#Re = 0, this.#ye = 0, this.#ke = 0, this.#be = 0, this.#Ce = 0, this.#ot = 0, this.#Xe = 0, this.#at = 0, this.#ze = 0);
  }
  #Ri(e) {
    const t = e - this.#gt;
    if (t < re) return;
    const i = !this.#E && this.#vt() && (this.#I || this.#Z) ? this.#ye : this.#Ae, s = this.#Ae ? (this.#Re + this.#ke) / this.#Ae : 0;
    let r;
    this.#Oe != null && (r = 0, this.#Xe !== 0 && (r += this.#ot / 1e6 / this.#Xe), this.#ze !== 0 && (r += this.#at / 1e6 / this.#ze / 2));
    const h = {
      ...this.#R,
      avDifference: this.#fe,
      // The element's own count of what its decoder could not keep up with,
      // which is the machine being behind rather than this filter.
      dropped: this.#e.getVideoPlaybackQuality?.().droppedVideoFrames ?? 0,
      fps: i * 1e3 / t,
      frameMs: s,
      maxQueuedFields: this.#be,
      outputFps: this.#Ce * 1e3 / t,
      gpuMs: r,
      film: this.#Z,
      oneInstant: this.#Zt,
      filmError: this.#_e
    };
    this.dispatchEvent(new CustomEvent("stats", { detail: h })), this.#Ht?.(h), this.#gt = e, this.#Ae = 0, this.#Re = 0, this.#ye = 0, this.#ke = 0, this.#be = 0, this.#Ce = 0, this.#ot = 0, this.#Xe = 0, this.#at = 0, this.#ze = 0;
  }
  /** Take the newest frame into the ring. */
  #us() {
    const e = this.#s;
    this.#F = (this.#F + 1) % T;
    const t = this.#y, i = this.#o[this.#F];
    t !== null && this.#v !== null && i !== void 0 ? (this.#o[this.#F] = this.#v.adopt(t, i), this.#y = null) : (e.bindTexture(e.TEXTURE_2D, i ?? null), e.texImage2D(
      e.TEXTURE_2D,
      0,
      e.RGBA,
      e.RGBA,
      e.UNSIGNED_BYTE,
      this.#Le
    )), this.#_ = Math.min(this.#_ + 1, T);
  }
  /**
   * Filter one frame, onto the canvas or into an output texture.
   *
   * A null `target` is the canvas itself, which is where the picture goes when
   * there is one per frame and nothing to schedule. An output framebuffer is a
   * field being kept for its moment.
   *
   * `second` asks for the frame's other field: the same three frames filtered
   * the other way round, keeping the field that came second and rebuilding
   * the first. The shader takes the pair of frames the missing line sits
   * between from the parity, so this is the whole of it.
   *
   * With `film` on, the shader is also given the field metrics, and puts a
   * film frame back together rather than filtering it.
   */
  #we(e, t, i, s = !0) {
    if (this.#_ === 0 || this.#ae) return;
    s && (this.#_ === T && !e ? this.#R.filtered++ : this.#R.degraded++);
    const r = this.#s, { prev: h, cur: o, next: A } = this.#yi(e);
    r.bindFramebuffer(r.FRAMEBUFFER, i), r.useProgram(this.#A);
    for (const [m, E] of [h, o, A].entries())
      r.activeTexture(r.TEXTURE0 + m), r.bindTexture(r.TEXTURE_2D, this.#o[E] ?? null);
    r.uniform1i(this.#h.prev, 0), r.uniform1i(this.#h.cur, 1), r.uniform1i(this.#h.next, 2);
    const u = this.#G ? this.#n?.texture ?? null : null, a = this.#G ? this.#n?.combTexture ?? null : null, f = u !== null && a !== null;
    u !== null && a !== null && (r.activeTexture(r.TEXTURE0 + 3), r.bindTexture(r.TEXTURE_2D, u), r.uniform1i(this.#h.fieldMetrics, 3), r.activeTexture(r.TEXTURE0 + 4), r.bindTexture(r.TEXTURE_2D, a), r.uniform1i(this.#h.comb, 4));
    const d = this.#jt ? this.#n?.combAheadTexture ?? null : null, l = f && !e;
    r.activeTexture(r.TEXTURE0 + 5), r.bindTexture(r.TEXTURE_2D, d), r.uniform1i(this.#h.combAhead, 5), r.activeTexture(r.TEXTURE0), r.uniform2i(this.#h.size, this.#z, this.#J);
    const c = this.#St ? 0 : 1;
    r.uniform1i(this.#h.parity, t ? 1 - c : c), r.uniform1i(this.#h.tff, this.#St ? 1 : 0), r.uniform1i(this.#h.second, t ? 1 : 0), r.uniform1i(this.#h.spatialCheck, this.#Ee ? 1 : 0), r.uniform1i(this.#h.debug, this.#oe ? 1 : 0), r.uniform1i(this.#h.film, f ? 1 : 0), r.uniform1i(
      this.#h.match,
      l && this.#De && (!t || d !== null) ? 1 : 0
    ), r.uniform1i(this.#h.instant, l && this.#Ft ? 1 : 0), r.uniform1i(this.#h.phase, this.#W.phase), r.viewport(0, 0, this.#z, this.#J), r.drawArrays(r.TRIANGLES, 0, 3), this.#oe && f && this.#ys(this.#_i, 0, 90), i === null && (this.#c = { kind: "yadif", flush: e, second: t }, this.#ge(!0), s && this.#Ce++);
  }
  #yi(e) {
    const t = (i) => (this.#F + T - i) % T;
    return this.#_ === 1 ? { prev: this.#F, cur: this.#F, next: this.#F } : e ? { prev: t(1), cur: this.#F, next: this.#F } : this.#_ === 2 ? { prev: t(1), cur: t(1), next: this.#F } : { prev: t(2), cur: t(1), next: this.#F };
  }
  /**
   * Put the canvas exactly where the element's picture is.
   *
   * The buffer holds coded pixels and is stretched across a box of the shape
   * the picture is meant to be seen in, which is what applies the sample
   * aspect ratio -- the same stretch the element does with its own picture.
   * The box itself is the picture's, not the element's: a media element fits
   * its picture inside its box and this has to land on top of that, so the fit
   * is worked out again here. It assumes the element's `object-fit` is the
   * `contain` it is by default.
   */
  #Je() {
    if (this.#vi(), !this.#Q) return;
    const e = this.#e, t = this.#E ? this.#dt : e.videoWidth, i = this.#E ? this.#mt : e.videoHeight;
    if (t === 0 || i === 0) return;
    const s = Math.min(
      e.offsetWidth / t,
      e.offsetHeight / i
    ), r = t * s, h = i * s;
    this.#i.style.left = `${e.offsetLeft + (e.offsetWidth - r) / 2}px`, this.#i.style.top = `${e.offsetTop + (e.offsetHeight - h) / 2}px`, this.#i.style.width = `${r}px`, this.#i.style.height = `${h}px`;
  }
  #Di(e, t) {
    const i = this.#s;
    this.#t.width = e, this.#t.height = t, this.#z = e, this.#J = t, this.#_ = 0, this.#H = 0, this.#c = null, this.#C(), this.#Je();
    for (const s of this.#o) i.deleteTexture(s);
    this.#o = [];
    for (let s = 0; s < T; s++) {
      const r = i.createTexture();
      i.bindTexture(i.TEXTURE_2D, r), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.NEAREST), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.NEAREST), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE), i.texImage2D(
        i.TEXTURE_2D,
        0,
        i.RGBA,
        e,
        t,
        0,
        i.RGBA,
        i.UNSIGNED_BYTE,
        null
      ), this.#o.push(r);
    }
    this.#bt(), (this.#I || this.#G || this.#E) && this.#ls(), this.#lt?.resize(e, t), this.#n?.resize(e, t), this.#Ze();
  }
  /**
   * Somewhere to keep a filtered field until its moment comes.
   *
   * A frame's worth of texture each, so they exist only while a picture is
   * being shown for every field. Where a framebuffer will not take one -- an
   * implementation that will not render to RGBA8, or memory it will not find
   * -- the whole lot goes and the fields are drawn as their frames arrive,
   * which is the timing this replaces but is still a picture.
   */
  #ls() {
    const e = this.#s;
    if (!(this.#a.length === w || this.#z === 0)) {
      this.#bt();
      for (let t = 0; t < w; t++) {
        const i = e.createTexture();
        e.bindTexture(e.TEXTURE_2D, i), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.NEAREST), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, e.NEAREST), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE), e.texImage2D(
          e.TEXTURE_2D,
          0,
          e.RGBA,
          this.#z,
          this.#J,
          0,
          e.RGBA,
          e.UNSIGNED_BYTE,
          null
        );
        const s = e.createFramebuffer();
        e.bindFramebuffer(e.FRAMEBUFFER, s), e.framebufferTexture2D(
          e.FRAMEBUFFER,
          e.COLOR_ATTACHMENT0,
          e.TEXTURE_2D,
          i,
          0
        );
        const r = e.checkFramebufferStatus(e.FRAMEBUFFER) === e.FRAMEBUFFER_COMPLETE;
        if (e.bindFramebuffer(e.FRAMEBUFFER, null), !r) {
          e.deleteFramebuffer(s), e.deleteTexture(i), this.#bt();
          return;
        }
        this.#a.push({ texture: i, framebuffer: s });
      }
      this.#d = w - 1;
    }
  }
  #bt() {
    const e = this.#s, t = this.#c?.kind === "texture" ? this.#c.texture : null;
    this.#a.some((i) => i.texture === t) && (this.#c = null), this.#ii = null;
    for (const { texture: i, framebuffer: s } of this.#a)
      e.deleteFramebuffer(s), e.deleteTexture(i);
    this.#a = [], this.#C();
  }
  /**
   * Wrap the element in a `<div>` of this one's own and put the canvas over
   * it. The wrapper is what the canvas is positioned against; moving the
   * element out of the tree and back within the one task leaves playback
   * alone, which is what makes turning this on mid-stream free.
   */
  #or() {
    if (this.#Q) return;
    const e = this.#e.parentElement;
    if (!e) return;
    const t = document.createElement("div");
    t.style.cssText = "position:relative;display:inline-block;line-height:0;max-width:100%", e.insertBefore(t, this.#e), t.appendChild(this.#e), t.appendChild(this.#i), this.#Q = t, this.#ee?.observe(this.#e), this.#Je();
  }
  #ar() {
    if (this.#S) return;
    const e = this.#Q;
    this.#Q = null, this.#ee?.disconnect(), this.#i.remove(), e?.parentElement && (e.parentElement.insertBefore(this.#e, e), e.remove());
  }
  #cs = () => this.#Je();
  /** Forward a media event with the page's playback state that gives it meaning. */
  #Pe(e) {
    return !this.#p || this.#w === "main" ? !1 : (this.#p.postMessage({
      type: "event",
      name: e,
      video: this.#je()
    }), !0);
  }
  #fs = () => {
    if (this.#E) {
      this.#j.hold(), this.#Pe("emptied");
      return;
    }
    if (this.#Pe("emptied")) {
      this.#de(), this.#ge(!1);
      return;
    }
    this.#_ = 0, this.#et = 0, this.#Wt = 0, this.#C(), this.#q(), this.#H = 0, this.#L = 0, this.#ds(), this.#c = null, this.#ge(!1);
  };
  #ds() {
    this.#R = {
      filtered: 0,
      missed: 0,
      degraded: 0,
      discontinuities: 0,
      resynced: 0,
      late: 0,
      queueResetted: 0,
      matched: 0
    }, this.#hi = 0, this.#oi = 0, this.#Rt.fill(0), this.#yt = 0, this.#nt = 0, this.#gt = 0, this.#ht = 0, this.#Ae = 0, this.#Re = 0, this.#ye = 0, this.#ke = 0, this.#be = 0, this.#Ce = 0, this.#C(), this.#ot = 0, this.#Xe = 0, this.#at = 0, this.#ze = 0;
  }
  /**
   * A new seek invalidates any destination frame remembered for the last one.
   */
  #ms = () => {
    if (this.#E) {
      this.#j.hold(), this.#Pe("seeking");
      return;
    }
    if (this.#Pe("seeking")) {
      this.#de();
      return;
    }
    this.#tt = !1;
  };
  /**
   * Playback stopped, so the frame being held back goes up now. One picture,
   * whatever the rate: a still frame stands for a moment, and the moment is
   * the one the first field was taken at.
   */
  #Fe = (e) => {
    if (this.#E) {
      this.#j.hold(), e.type === "ratechange" && this.#ie && this.#e.playbackRate > 0 && (this.#ne = this.#Ve), this.#Pe(
        e.type
      );
      return;
    }
    if (e.type === "ratechange" && (this.#u.captureDriven ? this.#zt() : this.#Ti()), (e.type === "pause" || e.type === "ended" || e.type === "seeked" || e.type === "ratechange") && this.#Pe(e.type)) {
      this.#de();
      return;
    }
    if (e.type === "seeked") {
      const i = this.#tt;
      if (this.#tt = !1, i) return;
      this.#_ = 0, this.#C(), this.#q(), this.#c = null, this.#ge(!1);
      return;
    }
    const t = e.type === "ratechange";
    if (t && (this.#L = 0, this.#et = this.#e.currentTime), this.#C(), this.#B && this.#_ > 0) {
      const i = this.#ns(), s = i === null ? void 0 : this.#a[i];
      i !== null && s ? (this.#d = i, this.#we(!0, !1, s.framebuffer), this.#gi(i)) : this.#we(!0, !1, null);
    }
    t && (this.#_ = 0, this.#nt = 0, this.#q());
  };
  /**
   * The element ran out of data. Its readings go on for what of it is still
   * to be heard -- a player that answers for the element reports the position
   * heard, which is behind what it had rendered when it ran out by the output
   * latency -- and then stand until it has more. Held, the clock follows the
   * readings through both: it runs while they move at playing pace and stops
   * where they stand.
   */
  #ps = () => {
    this.#E && (this.#j.hold(), this.#Pe("waiting"));
  };
  /**
   * A lost context takes the textures and the program with it. Rebuilding
   * them is possible, but a page that has lost its context has bigger
   * problems; getting out of the way leaves the element's own picture showing.
   */
  #Es = (e) => {
    e.preventDefault(), !(!this.#S && this.#w === "active") && (this.#ae = !0, this.#Pt("the deinterlacer WebGL context was lost"));
  };
}
function fe(n, e) {
  const t = n.createProgram(), i = de(n, n.VERTEX_SHADER, vt), s = de(n, n.FRAGMENT_SHADER, e);
  if (n.attachShader(t, i), n.attachShader(t, s), n.linkProgram(t), n.deleteShader(i), n.deleteShader(s), !n.getProgramParameter(t, n.LINK_STATUS)) {
    const r = n.getProgramInfoLog(t);
    throw n.deleteProgram(t), new Error(
      `the deinterlacer failed to link: ${r ?? "no reason given"}`
    );
  }
  return t;
}
function de(n, e, t) {
  const i = n.createShader(e);
  if (!i) throw new Error("the deinterlacer could not create a shader");
  if (n.shaderSource(i, t), n.compileShader(i), !n.getShaderParameter(i, n.COMPILE_STATUS)) {
    const s = n.getShaderInfoLog(i);
    throw n.deleteShader(i), new Error(
      `the deinterlacer failed to compile: ${s ?? "no reason given"}`
    );
  }
  return i;
}
const me = "data:video/mp4;base64,AAAAHGZ0eXBpc281AAACAGlzbzVpc282bXA0MQAAAu9tb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAAPoAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAB8nRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAFoAAABDgAAAAAAY5tZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAAHUwAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAE5bWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAAA+XN0YmwAAACtc3RzZAAAAAAAAAABAAAAnWF2YzEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAFoAQ4AEgAAABIAAAAAAAAAAEVTGF2YzYxLjE5LjEwMSBsaWJ4MjY0AAAAAAAAAAAAAAAY//8AAAA3YXZjQwFkACn/4QAZZ2QAKazZQFoET94CIAAAfSAAHUwD4sWywAEAB2j5KBLLIsD9+PgAAAAAEHBhc3AAAAABAAAAAQAAABBzdHRzAAAAAAAAAAAAAAAQc3RzYwAAAAAAAAAAAAAAFHN0c3oAAAAAAAAAAAAAAAAAAAAQc3RjbwAAAAAAAAAAAAAAKG12ZXgAAAAgdHJleAAAAAAAAAABAAAAAQAAAAAAAAAAAAAAAAAAAGF1ZHRhAAAAWW1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALGlsc3QAAAAkqXRvbwAAABxkYXRhAAAAAQAAAABMYXZmNjEuNy4xMDAAAACYbW9vZgAAABBtZmhkAAAAAAAAAAEAAACAdHJhZgAAABx0ZmhkAAIAOAAAAAEAAAPpAAAEJwEBAAAAAAAUdGZkdAEAAAAAAAAAAAAAAAAAAEh0cnVuAAAKBQAAAAYAAACgAgAAAAAABCcAAAfSAAAAQgAAE40AAAA/AAAH0gAAAgAAAAAAAAAARAAAA+kAAAG7AAAH0gAACK9tZGF0AAACrwYF//+r3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTQgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDEzMyBtZT11bWggc3VibWU9MTAgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0yNCBjaHJvbWFfbWU9MSB0cmVsbGlzPTIgOHg4ZGN0PTEgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0xNSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9dGZmIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiBiX2FkYXB0PTIgYl9iaWFzPTAgZGlyZWN0PTMgd2VpZ2h0Yj0xIG9wZW5fZ29wPTAgd2VpZ2h0cD0wIGtleWludD0zMCBrZXlpbnRfbWluPTMgc2NlbmVjdXQ9NDAgaW50cmFfcmVmcmVzaD0wIHJjX2xvb2thaGVhZD0zMCByYz1jcmYgbWJ0cmVlPTEgY3JmPTguMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAAAUGAQEygAAAAWdliIICAj/+/76ivgU3edyfbbnP6kzu1BfFPXa9rMu/FCi/GMk76JT20AAAAwAAAwAAAwAAAwAAAwAAAwEJmrWZnq7KhXxVTgAAAwAAAwAAAwAABJ9gAAADAAAKtgAAAwAAAwCi4AAAAwAAHQgAAAMAAAiqAAADAAADA7EAAAMAAAMCCgAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAL+QAAAAUGAQEygAAAADVBmiIWQj/51kP//f3t2AAPsAAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAS8AAAAAUGAQEygAAAADJBnkETiEf/hv/80gAJcAAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAkIQAAAAUGAQEygAAAAfMBnmCTRCP/9ZJR/1zH/6vL5qeSOTmASFdQlObW+4YAAAMAAAMAAAMAAAMAAAMAAAMAAAMAAAxvEAAAAwAAAwAAAwAAE4wAAAMAAAMAAAMAAFuAAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAAADAMuAAAAABQYBATKAAAAANwGeYZakI//1bXH/Een/+rAALngAAAMAAAMAAAMAAAMAAAMAAAMAAAMAAAMAAAMAAAMAAAMAN+EAAAAFBgEBMoAAAAGuQZpileloiEf/2XyP/Fn/6mXyw21/v4X7ly3FFO60AAADAAADAAADAAADAAADAAADAAADADKWVJAQiFeS9HQZhFSJuVc/HAAAAwAAAwAAAwAAAwAAAwAAAwAAj8AAAAMAAAMABTIAAAMAAAMAAD+QAAADAAADAAQkAAADAAADAABJgAAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAAAwAXUQAAAENtZnJhAAAAK3RmcmEBAAAAAAAAAQAAAAAAAAABAAAAAAAAB9IAAAAAAAADCwEBAQAAABBtZnJvAAAAAAAAAEM=", Bt = 0.5, Lt = 3e3, pe = 0.1, C = 16, Ee = 'video/mp4; codecs="avc1.640029"';
let Z = null;
function Ut(n = {}) {
  return Z ??= kt(n), Z;
}
async function $t(n = {}) {
  return (await Ut(n)).deinterlaces;
}
function Vt() {
  Z = null;
}
async function kt(n) {
  const e = n.tolerance ?? Bt, t = n.timeoutMs ?? Lt, i = performance.now(), s = (o) => ({
    deinterlaces: !1,
    survives: null,
    tookMs: performance.now() - i,
    error: o instanceof Error ? o.message : String(o)
  });
  if (typeof document > "u")
    return s(new Error("there is no document to decode in"));
  const r = document.createElement("video");
  r.muted = !0, r.defaultMuted = !0, r.playsInline = !0, r.preload = "auto";
  let h = null;
  try {
    h = Gt(r, t);
    const o = H(W(r, "loadeddata"), t), A = r.play().then(
      () => !0,
      () => !1
    );
    if (await h.ready, await o, await Xt(r, t, await A), r.videoWidth === 0 || r.videoHeight === 0)
      return s(new Error("the probe clip decoded to nothing"));
    const u = zt(r);
    return {
      deinterlaces: u < 1 - e,
      survives: u,
      tookMs: performance.now() - i
    };
  } catch (o) {
    return s(o);
  } finally {
    r.pause(), r.removeAttribute("src"), r.replaceChildren(), r.load(), h && URL.revokeObjectURL(h.url);
  }
}
const Y = typeof MediaSource > "u" ? globalThis.ManagedMediaSource : MediaSource, Ot = typeof MediaSource > "u";
function Gt(n, e) {
  if (!Y || !Y.isTypeSupported(Ee))
    throw new Error("the probe clip needs Media Source Extensions");
  const t = me.indexOf(","), i = atob(me.slice(t + 1)), s = new Uint8Array(i.length);
  for (let A = 0; A < i.length; A++) s[A] = i.charCodeAt(A);
  const r = new Y(), h = URL.createObjectURL(r);
  if (Ot) {
    n.disableRemotePlayback = !0;
    const A = document.createElement("source");
    A.type = "video/mp4", A.src = h, n.append(A), n.load();
  } else
    n.src = h;
  const o = (async () => {
    await H(W(r, "sourceopen"), e);
    const A = r.addSourceBuffer(Ee), u = H(W(A, "updateend"), e);
    A.appendBuffer(s), await u, r.endOfStream();
  })();
  return { url: h, ready: o };
}
async function Xt(n, e, t) {
  if (t) {
    const i = performance.now();
    for (; n.currentTime < pe && performance.now() - i < e; )
      await new Promise((s) => requestAnimationFrame(s));
    n.pause();
  } else
    n.currentTime = pe, await H(W(n, "seeked"), e);
}
function zt(n) {
  const e = n.videoHeight, t = document.createElement("canvas");
  t.width = C, t.height = e;
  const i = t.getContext("2d", { willReadFrequently: !0 });
  if (!i) throw new Error("there is no 2d context to read the clip with");
  i.imageSmoothingEnabled = !1, i.drawImage(n, 0, 0, C, e);
  const s = i.getImageData(0, 0, C, e).data, r = (a) => {
    let f = 0;
    for (let d = 0; d < C; d++)
      f += s[(a * C + d) * 4 + 1] ?? 0;
    return f / C;
  };
  let h = 0;
  const o = 2, A = e - 3;
  let u = r(o);
  for (let a = o + 1; a <= A; a++) {
    const f = r(a);
    h += Math.abs(f - u), u = f;
  }
  return h / (A - o) / 255;
}
function W(n, e) {
  return new Promise((t, i) => {
    n.addEventListener(e, () => t(), { once: !0 }), n.addEventListener(
      "error",
      () => {
        const s = n instanceof HTMLMediaElement ? n.error : null, r = s ? ` (MediaError ${s.code}${s.message ? `: ${s.message}` : ""})` : "";
        i(new Error(`the probe clip ${e} failed${r}`));
      },
      { once: !0 }
    );
  });
}
function H(n, e) {
  return Promise.race([
    n,
    new Promise(
      (t, i) => setTimeout(
        () => i(new Error("the probe clip took too long")),
        e
      )
    )
  ]);
}
mt(Fe);
export {
  Ht as Deinterlacer,
  Ze as YADIF_FRAGMENT_SHADER,
  Qe as YADIF_UNIFORMS,
  $t as decoderDeinterlaces,
  Vt as forgetDecoderProbe,
  Ut as probeDecoder,
  Wt as supportsDeinterlace
};
//# sourceMappingURL=index.js.map
