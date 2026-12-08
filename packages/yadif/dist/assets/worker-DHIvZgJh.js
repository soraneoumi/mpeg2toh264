(function(){"use strict";const M=`#version 300 es
void main() {
  // From the vertex index alone. There is no geometry here worth a buffer.
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;function N(n,e,t){const i=n.createProgram(),s=J(n,n.VERTEX_SHADER,t),r=J(n,n.FRAGMENT_SHADER,e);if(n.attachShader(i,s),n.attachShader(i,r),n.linkProgram(i),n.deleteShader(s),n.deleteShader(r),!n.getProgramParameter(i,n.LINK_STATUS)){const h=n.getProgramInfoLog(i);throw n.deleteProgram(i),new Error(`the deinterlacer failed to link: ${h??"no reason given"}`)}return i}function S(n,e,t,i=1){const s=n.createTexture();n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,s),n.texStorage2D(n.TEXTURE_2D,1,n.RGBA8,1,1),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST);const r=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,r);const h=[];for(let o=0;o<i;o++){const u=n.createTexture();n.bindTexture(n.TEXTURE_2D,u),n.texStorage2D(n.TEXTURE_2D,1,t,1,1),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+o,n.TEXTURE_2D,u,0),h.push(u)}n.drawBuffers(h.map((o,u)=>n.COLOR_ATTACHMENT0+u)),n.bindTexture(n.TEXTURE_2D,s),n.useProgram(e),n.viewport(0,0,1,1),n.drawArrays(n.TRIANGLES,0,3),n.bindFramebuffer(n.FRAMEBUFFER,null),n.deleteFramebuffer(r);for(const o of h)n.deleteTexture(o);n.deleteTexture(s)}function J(n,e,t){const i=n.createShader(e);if(!i)throw new Error("the deinterlacer could not create a shader");if(n.shaderSource(i,t),n.compileShader(i),!n.getShaderParameter(i,n.COMPILE_STATUS)){const s=n.getShaderInfoLog(i);throw n.deleteShader(i),new Error(`the deinterlacer failed to compile: ${s??"no reason given"}`)}return i}const Te=`#version 300 es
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
`,ge=`#version 300 es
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
`;function Fe(n,e){const t=N(n,Te,ge),i=n.getAttribLocation(t,"aVertexPosition"),s=n.getAttribLocation(t,"aTextureCoord"),r=n.getUniformLocation(t,"uTexture"),h=n.getUniformLocation(t,"uMatrix"),o=n.getUniformLocation(t,"uUvMatrix"),u=n.getUniformLocation(t,"uTextColor"),f=n.getUniformLocation(t,"uBackColor");if(r==null||h==null||o==null||u==null||f==null)throw new Error("failed to initialize DEBUG_FRAGMENT_SHADER, DEBUG_VERTEX_SHADER");const a=n.createBuffer(),d=n.createBuffer();return{gl:n,...Re(n,e),program:t,programUniforms:{vertex:i,textureCoord:s,texture:r,matrix:h,uvMatrix:o,textColor:u,backColor:f},positionBuffer:a,textureBuffer:d}}function Re(n,e){const t=new OffscreenCanvas(0,0),i=t.getContext("2d"),s=new Map;let r=0;const h=0;let o=1;i.font=e,i.fillStyle="white";for(let f=32;f<128;f++){const a=String.fromCharCode(f),d=i.measureText(a),m=Math.ceil(d.actualBoundingBoxDescent+d.actualBoundingBoxAscent+1),l=Math.ceil(d.actualBoundingBoxLeft+d.actualBoundingBoxRight+1);s.set(a,{x:r,y:h,width:l,height:m,metrics:d}),o=Math.max(o,m),r+=l}t.width=r,t.height=o,i.font=e,i.fillStyle="white";for(const[f,a]of s)i.fillText(f,Math.floor(a.x+a.metrics.actualBoundingBoxLeft+1),Math.floor(a.metrics.actualBoundingBoxAscent+1));const u=n.createTexture();return n.bindTexture(n.TEXTURE_2D,u),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,t),{fontTexture:u,chars:s,textureSize:{width:r,height:o}}}function ye(n){const e=n.gl;e.deleteBuffer(n.positionBuffer),e.deleteBuffer(n.textureBuffer),e.deleteTexture(n.fontTexture),e.deleteProgram(n.program)}function _e(n,e,t,i,s,r,h){const o=[],u=[],f=t;for(const m of e){if(m===`
`){t=f,i+=h;continue}const l=n.chars.get(m);if(l==null)continue;if(l.width===1){t+=l.metrics.width;continue}const c=Math.floor(t-l.metrics.actualBoundingBoxLeft),p=Math.floor(i-l.metrics.actualBoundingBoxAscent),v=c+l.width,T=p+l.height;o.push(c,p),u.push(l.x,l.y),o.push(c,T),u.push(l.x,l.y+l.height),o.push(c+l.width,T),u.push(l.x+l.width,l.y+l.height),o.push(v,T),u.push(l.x+l.width,l.y+l.height),o.push(c,p),u.push(l.x,l.y),o.push(v,p),u.push(l.x+l.width,l.y),t+=l.metrics.width}const a=n.gl;a.useProgram(n.program),a.bindBuffer(a.ARRAY_BUFFER,n.positionBuffer),a.bufferData(a.ARRAY_BUFFER,new Float32Array(o),a.STATIC_DRAW),a.vertexAttribPointer(n.programUniforms.vertex,2,a.FLOAT,!1,0,0),a.enableVertexAttribArray(n.programUniforms.vertex),a.bindBuffer(a.ARRAY_BUFFER,n.textureBuffer),a.bufferData(a.ARRAY_BUFFER,new Float32Array(u),a.STATIC_DRAW),a.vertexAttribPointer(n.programUniforms.textureCoord,2,a.FLOAT,!1,0,0),a.enableVertexAttribArray(n.programUniforms.textureCoord),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,n.fontTexture),a.uniform1i(n.programUniforms.texture,0),a.uniform3fv(n.programUniforms.textColor,[1,1,1]),a.uniform3fv(n.programUniforms.backColor,[0,0,0]);function d(m,l,c){const p=[];for(let v=0;v<l;v++)for(let T=0;T<m;T++)p.push(c[T*m+v]);return p}a.uniformMatrix4fv(n.programUniforms.matrix,!1,d(4,4,[1/(s/2),0,0,-1,0,-2/r,0,1,0,0,1,0,0,0,0,1])),a.uniformMatrix3fv(n.programUniforms.uvMatrix,!1,d(3,3,[1/n.textureSize.width,0,0,0,1/n.textureSize.height,0,0,0,1])),a.viewport(0,0,s,r),a.enable(a.BLEND),a.blendFunc(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA),a.drawArrays(a.TRIANGLES,0,o.length/2),a.disable(a.BLEND)}const E={firstRepeatsPrevious:0,secondRepeatsNext:1,secondRepeatsPrevious:2,previousSecondRepeated:3,firstRepeatsNext:4,previousFirstRepeated:5,phase:6,instant:7},k=8,y=16,X=8,Ae=15,Ne=6,Se=8,we=30,Me=.01,Pe=.002,Z=2,$=1,De=2,q=10,Ce={a:"uA",b:"uB",fieldMetrics:"uFieldMetrics",first:"uFirst",size:"uSize"},ee=16,te=8,Ie=`#version 300 es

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
  const int BLOCK_W = ${ee};
  const int BLOCK_H = ${te};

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

  float run = texelFetch(uFieldMetrics, ivec2(${E.phase}, 0), 0)[1];
  float threshold = run == 0.0 ? 0.025 : (run <= 10.0 ? 0.11 : 0.15);

  vec4 even = measure(diffEven, float(totalEven), threshold);
  vec4 odd = measure(diffOdd, float(totalOdd), threshold);
  outFirst = uFirst == 0 ? even : odd;
  outSecond = uFirst == 0 ? odd : even;
}
`,ke={second:"uSecond",first:"uFirst",size:"uSize"},U=8,Le=`#version 300 es
precision highp float;

uniform sampler2D uSecond;
uniform sampler2D uFirst;

uniform ivec2 uSize;

layout(location = 0) out vec4 outSecond;
layout(location = 1) out vec4 outFirst;

void main()
{
  ivec2 dst = ivec2(gl_FragCoord.xy);
  ivec2 base = dst * ${U};

  vec4 second = vec4(0.0);
  vec4 first = vec4(0.0);

  for (int y = 0; y < ${U}; ++y) {
    for (int x = 0; x < ${U}; ++x) {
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
`,Ue={previous:"uPrevious",second:"uSecond",first:"uFirst",comb:"uComb",size:"uSize"},Be=`#version 300 es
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
  return differing <= ${Z}.0;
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
  bool believed = run >= ${q}.0;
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
  if (max(dSecondPrevious[2], dFirstPrevious[2]) <= ${Pe}) return vec4(score, 0.0, 0.0, last[3]);
  ivec2 blocks = textureSize(uComb, 0);
  float combed = 0.0;
  for (int y = 0; y < blocks.y; ++y) {
    for (int x = 0; x < blocks.x; ++x) {
      if (texelFetch(uComb, ivec2(x, y), 0)[0] > ${X}.0) combed += 1.0;
    }
  }
  bool clean = combed <= ${Me} * float(blocks.x * blocks.y);
  score = clean ? min(score + 1.0, ${we}.0) : max(score - ${Se}.0, 0.0);
  bool on = last[3] > 0.5 ? score >= ${Ne}.0 : score >= ${Ae}.0;
  return vec4(score, clean ? 1.0 : 0.0, combed, on ? 1.0 : 0.0);
}

void main()
{
  int metric = int(gl_FragCoord.x);
  // The comparisons against the next frame become, a frame later, the ones
  // against the previous frame, and those the ones before.
  if (metric == ${E.firstRepeatsPrevious}) {
    outValue = previous(${E.firstRepeatsNext});
  } else if (metric == ${E.secondRepeatsNext}) {
    outValue = fold(uSecond);
  } else if (metric == ${E.secondRepeatsPrevious}) {
    outValue = previous(${E.secondRepeatsNext});
  } else if (metric == ${E.previousSecondRepeated}) {
    outValue = previous(${E.secondRepeatsPrevious});
  } else if (metric == ${E.firstRepeatsNext}) {
    outValue = fold(uFirst);
  } else if (metric == ${E.previousFirstRepeated}) {
    outValue = previous(${E.firstRepeatsPrevious});
  } else if (metric == ${E.instant}) {
    outValue = instant(
      previous(${E.instant}),
      previous(${E.secondRepeatsNext}),
      previous(${E.firstRepeatsNext})
    );
  } else {
    outValue = decide(
      previous(${E.phase}),
      previous(${E.firstRepeatsNext}),
      fold(uSecond),
      previous(${E.secondRepeatsNext}),
      previous(${E.secondRepeatsPrevious}),
      fold(uFirst),
      previous(${E.firstRepeatsPrevious})
    );
  }
}
`,Oe={prev:"uPrev",cur:"uCur",first:"uFirst",size:"uSize"},Ge=`#version 300 es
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
`,Xe={flags:"uFlags",size:"uSize"},$e=`#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFlags;
/** The size of the marks. */
uniform ivec2 uSize;

out vec4 outValue;

void main() {
  ivec2 block = ivec2(gl_FragCoord.xy);
  ivec2 base = block * ivec2(${y}, ${y/2});
  ivec2 end = min(base + ivec2(${y}, ${y/2}), uSize);
  vec2 count = vec2(0.0);
  for (int y = base.y; y < end.y; ++y)
    for (int x = base.x; x < end.x; ++x)
      count += texelFetch(uFlags, ivec2(x, y), 0).rg;
  outValue = vec4(count, 0.0, 0.0);
}
`,ze={prev:"uPrev",cur:"uCur",next:"uNext",size:"uSize",parity:"uParity",tff:"uTff",spatialCheck:"uSpatialCheck",debug:"uDebug",film:"uFilm",second:"uSecond",phase:"uPhase",fieldMetrics:"uFieldMetrics",comb:"uComb",combAhead:"uCombAhead",match:"uMatch",instant:"uInstant"},Ve=`#version 300 es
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
  return texelFetch(uFieldMetrics, ivec2(metric, 0), 0)[1] <= ${Z}.0;
}

/** The pulldown phase the detection gave this frame, or 0. See film-shader.ts. */
int detectedPhase() {
  vec4 phase = texelFetch(uFieldMetrics, ivec2(${E.phase}, 0), 0);
  // Deinterlace each field normally until the cadence is confirmed.
  return phase[1] >= ${q}.0 ? int(phase[0]) : 0;
}

bool isMixedPhase(int phase) {
  return phase == ${$} || phase == ${De};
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
  ivec2 block = ivec2(x / ${y}, y / ${y});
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
  return texelFetch(uFieldMetrics, ivec2(${E.instant}, 0), 0)[3] > 0.5;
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
    vec4 comb = texelFetch(uComb, ivec2(x / ${y}, y / ${y}), 0);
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
`,P={phase:0,run:0};function B(n,e,t){return Object.fromEntries(Object.entries(t).map(([i,s])=>[i,n.getUniformLocation(e,s)]))}class ie{#t;#i;#e;#l;#b;#A;#s;#n;#u;#h;#x;#T=null;#D=null;#o=null;#a=null;#m=null;#f=null;#r=0;#p=null;#g=null;#N=0;#W=0;metrics=new Float32Array(k*4);#M=0;#d=0;constructor(e){this.#t=e,this.#i=N(e,Ie,M),this.#e=B(e,this.#i,Ce),this.#l=N(e,Le,M),this.#b=B(e,this.#l,ke),this.#A=N(e,Be,M),this.#s=B(e,this.#A,Ue),this.#n=N(e,Ge,M),this.#u=B(e,this.#n,Oe),this.#h=N(e,$e,M),this.#x=B(e,this.#h,Xe),S(e,this.#i,e.RGBA32F,2),S(e,this.#l,e.RGBA32F,2),S(e,this.#A,e.RGBA32F),S(e,this.#n,e.RG8),S(e,this.#h,e.RGBA32F)}get texture(){return this.#f?.[this.#r]?.textures[0]??null}get combTexture(){return this.#a?.textures[0]??null}get combAheadTexture(){return this.#m?.textures[0]??null}resize(e,t){e===this.#M&&t===this.#d||(this.#M=e,this.#d=t,this.#w())}reset(e=!1){const t=this.#t;t.deleteSync(this.#g),this.#g=null,this.#N=0;const i=this.#f?.[this.#r];if(!i)return;const s=e?E.instant:k,r=new Float32Array(s*4);for(let h=0;h<E.phase;h++)r[h*4+1]=1;t.bindTexture(t.TEXTURE_2D,i.textures[0]??null),t.texSubImage2D(t.TEXTURE_2D,0,0,0,s,1,t.RGBA,t.FLOAT,r)}detect(e,t,i){const s=this.#t;if(this.#M===0||this.#d===0)return;this.#c();const r=this.#T,h=this.#D,o=this.#f;if(r===null||h===null||o===null)return;const u=o[this.#r],f=o[1-this.#r];if(s.bindFramebuffer(s.FRAMEBUFFER,r.framebuffer),s.useProgram(this.#i),this.#F(0,e,this.#e.a),this.#F(1,t,this.#e.b),this.#F(2,u.textures[0],this.#e.fieldMetrics),s.uniform1i(this.#e.first,i),s.uniform2i(this.#e.size,this.#M,this.#d),s.viewport(0,0,r.width,r.height),s.drawArrays(s.TRIANGLES,0,3),s.bindFramebuffer(s.FRAMEBUFFER,h.framebuffer),s.useProgram(this.#l),this.#F(0,r.textures[0],this.#b.second),this.#F(1,r.textures[1],this.#b.first),s.uniform2i(this.#b.size,r.width,r.height),s.viewport(0,0,h.width,h.height),s.drawArrays(s.TRIANGLES,0,3),s.bindFramebuffer(s.FRAMEBUFFER,f.framebuffer),s.useProgram(this.#A),this.#F(0,u.textures[0],this.#s.previous),this.#F(1,h.textures[0],this.#s.second),this.#F(2,h.textures[1],this.#s.first),this.#F(3,this.#a?.textures[0],this.#s.comb),s.uniform2i(this.#s.size,h.width,h.height),s.viewport(0,0,k,1),s.drawArrays(s.TRIANGLES,0,3),this.#r=1-this.#r,this.#N++,this.#g!==null){s.bindFramebuffer(s.FRAMEBUFFER,null);return}this.#W=this.#N,s.bindBuffer(s.PIXEL_PACK_BUFFER,this.#p),s.readPixels(0,0,k,1,s.RGBA,s.FLOAT,0),s.bindBuffer(s.PIXEL_PACK_BUFFER,null),s.bindFramebuffer(s.FRAMEBUFFER,null),this.#g=s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0),s.flush()}measureComb(e,t,i,s=!1){const r=this.#t;if(this.#M===0||this.#d===0)return;this.#c();const h=s?this.#m:this.#a,o=this.#o;h===null||o===null||(r.bindFramebuffer(r.FRAMEBUFFER,o.framebuffer),r.useProgram(this.#n),this.#F(0,e,this.#u.prev),this.#F(1,t,this.#u.cur),r.uniform1i(this.#u.first,i),r.uniform2i(this.#u.size,this.#M,this.#d),r.viewport(0,0,o.width,o.height),r.drawArrays(r.TRIANGLES,0,3),r.bindFramebuffer(r.FRAMEBUFFER,h.framebuffer),r.useProgram(this.#h),this.#F(0,o.textures[0],this.#x.flags),r.uniform2i(this.#x.size,o.width,o.height),r.viewport(0,0,h.width,h.height),r.drawArrays(r.TRIANGLES,0,3),r.bindFramebuffer(r.FRAMEBUFFER,null))}poll(){const e=this.#t,t=this.#g;if(t===null||this.#p===null)return null;switch(e.clientWaitSync(t,0,0)){case e.ALREADY_SIGNALED:case e.CONDITION_SATISFIED:return e.bindBuffer(e.PIXEL_PACK_BUFFER,this.#p),e.getBufferSubData(e.PIXEL_PACK_BUFFER,0,this.metrics),e.bindBuffer(e.PIXEL_PACK_BUFFER,null),e.deleteSync(t),this.#g=null,{phase:this.metrics[E.phase*4]??0,run:this.metrics[E.phase*4+1]??0,instant:(this.metrics[E.instant*4+3]??0)>.5,age:this.#N-this.#W};default:return null}}destroy(){const e=this.#t;if(this.#w(),this.#f!==null){for(const t of this.#f)C(e,t);this.#f=null}e.deleteSync(this.#g),this.#g=null,e.deleteBuffer(this.#p),this.#p=null,e.deleteProgram(this.#i),e.deleteProgram(this.#l),e.deleteProgram(this.#A),e.deleteProgram(this.#n),e.deleteProgram(this.#h)}#F(e,t,i){const s=this.#t;s.activeTexture(s.TEXTURE0+e),s.bindTexture(s.TEXTURE_2D,t??null),s.uniform1i(i,e)}#w(){const e=this.#t;this.#T!==null&&C(e,this.#T),this.#D!==null&&C(e,this.#D),this.#o!==null&&C(e,this.#o),this.#a!==null&&C(e,this.#a),this.#m!==null&&C(e,this.#m),this.#T=null,this.#D=null,this.#o=null,this.#a=null,this.#m=null}#c(){const e=this.#t;if(this.#T===null||this.#D===null||this.#o===null||this.#a===null||this.#m===null){this.#w();const t=Math.ceil(this.#M/ee),i=Math.ceil(this.#d/(te*2));this.#T=D(e,t,i,2),this.#D=D(e,Math.ceil(t/U),Math.ceil(i/U),2),this.#o=D(e,this.#M,Math.ceil(this.#d/2),1,"marks"),this.#a=D(e,Math.ceil(this.#M/y),Math.ceil(this.#d/y),1),this.#m=D(e,Math.ceil(this.#M/y),Math.ceil(this.#d/y),1)}this.#f===null&&(this.#f=[D(e,k,1,1),D(e,k,1,1)],this.#r=0,this.reset()),this.#p===null&&(this.#p=e.createBuffer(),e.bindBuffer(e.PIXEL_PACK_BUFFER,this.#p),e.bufferData(e.PIXEL_PACK_BUFFER,this.metrics.byteLength,e.STREAM_COPY),e.bindBuffer(e.PIXEL_PACK_BUFFER,null))}}function D(n,e,t,i,s="floats"){const r=s==="marks",h=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,h);const o=[];for(let a=0;a<i;a++){const d=n.createTexture();n.bindTexture(n.TEXTURE_2D,d),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texImage2D(n.TEXTURE_2D,0,r?n.RG8:n.RGBA32F,e,t,0,r?n.RG:n.RGBA,r?n.UNSIGNED_BYTE:n.FLOAT,null),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+a,n.TEXTURE_2D,d,0),o.push(d)}n.drawBuffers(o.map((a,d)=>n.COLOR_ATTACHMENT0+d));const u=n.checkFramebufferStatus(n.FRAMEBUFFER)===n.FRAMEBUFFER_COMPLETE;n.bindFramebuffer(n.FRAMEBUFFER,null);const f={framebuffer:h,textures:o,width:e,height:t};if(!u)throw C(n,f),new Error("failed to allocate framebuffer");return f}function C(n,{framebuffer:e,textures:t}){n.deleteFramebuffer(e);for(const i of t)n.deleteTexture(i)}function se(n){return Number.isInteger(n)&&n>0}function We(n){const{timestamp:e,duration:t,width:i,height:s,displayWidth:r,displayHeight:h,data:o,planes:u,matrix:f}=n;if(!Number.isFinite(e)||!(t>0)||!Number.isFinite(t))throw new TypeError(`invalid picture timing ${e}+${t}`);if(!se(i)||!se(s))throw new TypeError(`invalid picture size ${i}x${s}`);if(!(r>0)||!(h>0))throw new TypeError(`invalid display size ${r}x${h}`);if(f!=="bt709"&&f!=="bt601")throw new TypeError(`unknown matrix ${String(f)}`);if(u.length!==3)throw new TypeError("a picture has three planes");for(let a=0;a<3;a++){const d=a===0?i:Math.ceil(i/2),m=a===0?s:Math.ceil(s/2),{offset:l,stride:c}=u[a];if(!Number.isInteger(l)||l<0||!Number.isInteger(c)||c<d||l+c*(m-1)+d>o.byteLength)throw new TypeError(`plane ${a} at ${l} with stride ${c} does not fit ${d}x${m} samples in ${o.byteLength} bytes`)}}function re(n,e){const t=1-n-e;return Float32Array.of(2*(1-n),2*(1-e)*e/t,2*(1-n)*n/t,2*(1-e))}const He={bt709:re(.2126,.0722),bt601:re(.299,.114)},qe=`#version 300 es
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
`;class Ke{#t;#i;#e;#l;#b;#A;#s;#n;#u=[];#h=0;#x=0;#T=!1;constructor(e){this.#t=e,this.#i=N(e,qe,M),this.#e=e.getUniformLocation(this.#i,"uLuma"),this.#l=e.getUniformLocation(this.#i,"uCb"),this.#b=e.getUniformLocation(this.#i,"uCr"),this.#A=e.getUniformLocation(this.#i,"uInterlaced"),this.#s=e.getUniformLocation(this.#i,"uMatrix"),this.#n=e.createFramebuffer(),S(e,this.#i,e.RGBA8)}resize(e,t){const i=this.#t;for(const s of this.#u)i.deleteTexture(s);this.#u=[];for(let s=0;s<3;s++){const r=i.createTexture();i.bindTexture(i.TEXTURE_2D,r),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texStorage2D(i.TEXTURE_2D,1,i.R8,s===0?e:Math.ceil(e/2),s===0?t:Math.ceil(t/2)),this.#u.push(r)}this.#h=e,this.#x=t,this.#T=!1}convert(e,t){const i=this.#t,s=new Uint8Array(e.data);i.pixelStorei(i.UNPACK_ALIGNMENT,1);for(let r=0;r<3;r++){const{offset:h,stride:o}=e.planes[r];i.bindTexture(i.TEXTURE_2D,this.#u[r]),i.pixelStorei(i.UNPACK_ROW_LENGTH,o),i.texSubImage2D(i.TEXTURE_2D,0,0,0,r===0?this.#h:Math.ceil(this.#h/2),r===0?this.#x:Math.ceil(this.#x/2),i.RED,i.UNSIGNED_BYTE,s,h)}if(i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.bindFramebuffer(i.FRAMEBUFFER,this.#n),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,t,0),!this.#T){if(i.checkFramebufferStatus(i.FRAMEBUFFER)!==i.FRAMEBUFFER_COMPLETE)throw i.bindFramebuffer(i.FRAMEBUFFER,null),new Error("decoded pictures cannot be drawn into RGBA8");this.#T=!0}i.useProgram(this.#i);for(let r=0;r<3;r++)i.activeTexture(i.TEXTURE0+r),i.bindTexture(i.TEXTURE_2D,this.#u[r]);i.uniform1i(this.#e,0),i.uniform1i(this.#l,1),i.uniform1i(this.#b,2),i.uniform1i(this.#A,e.interlaced?1:0),i.uniform4fv(this.#s,He[e.matrix]),i.viewport(0,0,this.#h,this.#x),i.drawArrays(i.TRIANGLES,0,3),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null)}destroy(){const e=this.#t;for(const t of this.#u)e.deleteTexture(t);this.#u=[],e.deleteFramebuffer(this.#n),e.deleteProgram(this.#i)}}const ne=250,F=4,Ye=.01,je=100,Qe=250,he=.5,w=2;class Je{#t=0;#i=Number.NaN;#e=0;#l=1;#b=!0;#A=Number.NaN;#s=0;#n=!1;#u=0;#h=0;#x=Number.NaN;#T=0;#D=new Float64Array(F);#o=0;#a=!0;#m=new Float64Array(F).fill(Number.NaN);#f=0;#r=0;#p=!1;#g=!1;#N=!1;#W=new Float64Array(3).fill(Number.NaN);#M=0;#d=Number.NaN;#F=Number.NaN;#w=Number.NaN;#c=Number.NaN;#X=!1;#he=Number.NEGATIVE_INFINITY;at(e){return this.#b&&!Number.isNaN(this.#c)&&!Number.isNaN(this.#i)?this.#J(e):this.#i+this.#e*(e-this.#t)/1e3}#J(e){const t=this.#l,i=this.#F+t*(e-this.#w-this.#c)/1e3,s=this.#A+t*(e-this.#h)/1e3;return Math.max(this.#he,Math.min(s,Math.max(this.#d,i)))}get rate(){return this.#e}get origin(){return this.#x}hold(){this.#a=!0,this.#i=Number.NaN,this.#e=0}observe(e,t,i,s){const r=e-this.#h;if(this.#h=e,!s||i===0||this.#a||i!==this.#l){const x=i!==0&&(!s||this.#l===0||i===this.#l);return this.#a=!1,this.#l=i,this.#ee(e,t),x&&(this.#d=t),!1}const h=this.#r!==0;if(!this.#b&&!h&&this.#Ee(r),t===this.#A){if(this.#b)return Number.isNaN(this.#c)||(this.#X=!0),!1;if(h)return e>this.#r&&(this.#p=!0,this.#O(e,t,!0)),!1;const x=this.#C(i),G=Number.isNaN(x)?Qe:x+r+w;return e-this.#s>G&&this.#O(e,t,!Number.isNaN(x)),!1}const o=(t-this.#A)*1e3/i,u=e-this.#s,f=u-r,a=this.#u;this.#A=t,this.#s=e,this.#u=r;const d=o<=u+a+w,m=o>=u*he&&d;if(this.#b){const x=!this.#n;if(this.#n=!0,x&&!Number.isNaN(this.#d)&&f<=w){this.#F=t,this.#w=e;const xe=this.#K();this.#c=xe>r+w?xe:Number.NaN}else this.#X&&o>=r*he&&o<=r+a+w&&(this.#he=t);this.#N&&!x&&m&&this.#B(f,i),this.#N=!1;const G=this.#se(i,r);if(!x&&m){if(G||this.#g)return this.#p=!1,this.#q(e,t,i,r,G),!0;this.#g=!0}else if(this.#g=!1,x&&!this.#p&&G&&o>0&&d)return this.#q(e,t,i,r,!0),!0;return this.#t=e,this.#i=t,!1}if(h){if(!m)return this.#p=!0,this.#ee(e,t),!1;this.#r=0,this.#p=!1}else m&&this.#B(f,i);const l=t-this.at(e);if(Math.abs(l)>je/1e3*i)return this.#x=t,this.#I(e,t),!0;const c=this.#D;e-this.#o>=ne?(c.copyWithin(0,1),c[F-1]=l,this.#o=e):c[F-1]=Math.max(c[F-1],l);let p=c[0];for(let x=1;x<F;x++)p=Math.max(p,c[x]);const v=Ye*i*(e-this.#T)/1e3,T=Math.max(-v,Math.min(v,p));this.#T=e,this.#i+=T;for(let x=0;x<F;x++)c[x]=c[x]-T;return!1}#Ee(e){this.#f+=e,!(this.#f<ne)&&(this.#m.copyWithin(0,1),this.#m[F-1]=0,this.#f=0)}#q(e,t,i,s,r){Number.isNaN(this.#w)||(this.#W[this.#M++%this.#W.length]=(this.#F-t)*1e3/i+(e-this.#w)),this.#I(e,t),r&&(this.#r=e+this.#C(i)+s+w)}#O(e,t,i){const s=this.#s;this.#ee(e,t),i&&(this.#s=s,this.#n=!0,this.#N=!0)}#B(e,t){const i=this.#m[F-1],s=e*t/1e3;this.#m[F-1]=Number.isNaN(i)?s:Math.max(i,s)}#se(e,t){let i=Number.POSITIVE_INFINITY;for(let r=0;r<F-1;r++){const h=this.#m[r];if(Number.isNaN(h))return!1;i=Math.min(i,h)}const s=i*1e3/e;return s>w&&s+w>=t}#C(e){let t=Number.NaN;for(let s=0;s<F-1;s++){const r=this.#m[s];Number.isNaN(r)||(t=Number.isNaN(t)?r:Math.max(t,r))}if(Number.isNaN(t))return t;const i=this.#m[F-1];return Number.isNaN(i)||(t=Math.max(t,i)),t*1e3/e}#K(){const[e,t,i]=this.#W;return Number.isNaN(e)||Number.isNaN(t)||Number.isNaN(i)?Number.NaN:Math.max(Math.min(e,t),Math.min(Math.max(e,t),i))}#ee(e,t){this.#d=Number.NaN,this.#F=Number.NaN,this.#w=Number.NaN,this.#c=Number.NaN,this.#X=!1,this.#he=Number.NEGATIVE_INFINITY,this.#N=!1,this.#g=!1,this.#r=0,this.#t=e,this.#i=t,this.#e=0,this.#b=!0,this.#n=!1,this.#A=t,this.#s=e,this.#x=t}#I(e,t){this.#w=Number.NaN,this.#c=Number.NaN,this.#r=0,this.#t=e,this.#i=t,this.#e=this.#l,this.#b=!1,this.#T=e,this.#o=e,this.#D.fill(Number.NEGATIVE_INFINITY),this.#D[F-1]=0}}const O=16,Ze=6,et=`#version 300 es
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
  ivec2 origin = ivec2(gl_FragCoord.xy) * ${O};
  vec3 difference = vec3(0.0);
  for (int y = 0; y < ${O}; y++) {
    for (int x = 0; x < ${O}; x++) {
      ivec2 at = min(origin + ivec2(x, y), last);
      difference = max(
        difference,
        abs(texelFetch(uTake, at, 0).rgb - texelFetch(uReference, at, 0).rgb)
      );
    }
  }
  fragColor = vec4(difference, 1.0);
}
`;class tt{#t;#i;#e=null;#l=null;#b=[];#A=0;#s=[];#n=new Uint8Array(0);#u=[];#h=null;#x=0;constructor(e,t){this.#t=e,this.#i=t}take(){const e=this.#t,t=this.#b.pop()??this.#a();if(t===null)return null;const i=this.#i.videoWidth,s=this.#i.videoHeight;e.bindTexture(e.TEXTURE_2D,t);try{e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.#i)}catch(o){throw this.#b.push(t),o}const r={id:++this.#x,texture:t,width:i,height:s,changed:null,fence:null,buffer:null,reported:!1},h=this.#h;return h===null||h.width!==i||h.height!==s?r.changed=!0:this.#T(r,h),this.#h=r,this.#u.push(r),r.id}settle(){const e=this.#t,t=this.#u.find(i=>!i.reported);if(t===void 0||t===this.#h)return null;if(t.changed===null){const{fence:i,buffer:s}=t;if(i===null||s===null)return null;const r=e.clientWaitSync(i,0,0);if(r!==e.ALREADY_SIGNALED&&r!==e.CONDITION_SATISFIED)return null;this.#n.byteLength<s.bytes&&(this.#n=new Uint8Array(s.bytes));const h=this.#n.subarray(0,s.bytes);e.bindBuffer(e.PIXEL_PACK_BUFFER,s.buffer),e.getBufferSubData(e.PIXEL_PACK_BUFFER,0,h),e.bindBuffer(e.PIXEL_PACK_BUFFER,null),t.changed=it(h),this.#D(t)}return t.reported=!0,{id:t.id,changed:t.changed}}adopt(e,t){const i=this.#u.findIndex(r=>r.id===e),s=this.#u[i];if(s===void 0||!s.reported)throw new Error(`picture ${e} is not available to adopt`);return this.#u.splice(i,1),this.#b.push(t),s.texture}release(e){const t=this.#u.findIndex(s=>s.id===e),i=this.#u[t];i!==void 0&&(this.#u.splice(t,1),this.#o(i))}reset(){const e=this.#u;this.#u=[],this.#h=null;for(const t of e)this.#D(t),this.#o(t)}destroy(){const e=this.#t;this.reset();for(const t of this.#b)e.deleteTexture(t);this.#b=[],this.#A=0;for(const{buffer:t}of this.#s)e.deleteBuffer(t);this.#s=[],this.#r(),this.#e!==null&&e.deleteProgram(this.#e),this.#e=null}#T(e,t){const i=this.#t,s=Math.ceil(e.width/O),r=Math.ceil(e.height/O),h=this.#f(s,r),o=this.#p(s*r*4);this.#e??=this.#m(),i.bindFramebuffer(i.FRAMEBUFFER,h.framebuffer),i.useProgram(this.#e),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,t.texture),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,e.texture),i.viewport(0,0,s,r),i.drawArrays(i.TRIANGLES,0,3),i.bindBuffer(i.PIXEL_PACK_BUFFER,o.buffer),i.readPixels(0,0,s,r,i.RGBA,i.UNSIGNED_BYTE,0),i.bindBuffer(i.PIXEL_PACK_BUFFER,null),i.bindFramebuffer(i.FRAMEBUFFER,null),e.fence=i.fenceSync(i.SYNC_GPU_COMMANDS_COMPLETE,0),e.buffer=o,i.flush()}#D(e){const t=this.#t;e.fence!==null&&t.deleteSync(e.fence),e.fence=null;const i=e.buffer;if(e.buffer=null,i===null)return;const s=this.#l;s!==null&&i.bytes===s.width*s.height*4?this.#s.push(i):t.deleteBuffer(i.buffer)}#o(e){this.#b.push(e.texture)}#a(){if(this.#A===Ze)return null;const e=this.#t,t=e.createTexture();return e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),this.#A++,t}#m(){const e=this.#t,t=N(e,et,M);return e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"uTake"),0),e.uniform1i(e.getUniformLocation(t,"uReference"),1),t}#f(e,t){const i=this.#t,s=this.#l;if(s?.width===e&&s.height===t)return s;this.#r();for(const{buffer:u}of this.#s)i.deleteBuffer(u);this.#s=[];const r=i.createTexture();i.bindTexture(i.TEXTURE_2D,r),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST),i.texImage2D(i.TEXTURE_2D,0,i.RGBA8,e,t,0,i.RGBA,i.UNSIGNED_BYTE,null);const h=i.createFramebuffer();i.bindFramebuffer(i.FRAMEBUFFER,h),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,r,0),i.bindFramebuffer(i.FRAMEBUFFER,null);const o={framebuffer:h,texture:r,width:e,height:t};return this.#l=o,o}#r(){const e=this.#t;this.#l!==null&&(e.deleteFramebuffer(this.#l.framebuffer),e.deleteTexture(this.#l.texture),this.#l=null)}#p(e){const t=this.#s.pop();if(t!==void 0)return t;const i=this.#t,s=i.createBuffer();return i.bindBuffer(i.PIXEL_PACK_BUFFER,s),i.bufferData(i.PIXEL_PACK_BUFFER,e,i.STREAM_COPY),i.bindBuffer(i.PIXEL_PACK_BUFFER,null),{buffer:s,bytes:e}}}function it(n){for(let e=0;e<n.length;e+=4)if(n[e]!==0||n[e+1]!==0||n[e+2]!==0)return!0;return!1}const oe=["mozParsedFrames","mozDecodedFrames","mozPresentedFrames","mozPaintedFrames"];function st(n){return oe.every(e=>e in n)}function rt(n){return n.ownerDocument?.defaultView?.performance.timeOrigin??performance.timeOrigin}const nt=250,K=500,ht=1.75,ot=3,at=200;class ut{#t;#i;#e;#l=null;#b=[];#A=0;#s=null;#n=0;#u=null;#h=null;#x=null;#T=null;#D=null;#o=null;#a=!0;#m=null;#f=null;#r=0;#p;#g;#N=null;#W=null;#M=null;#d=null;#F=0;#w=[];#c=[];constructor(e,t){if(this.#t=e,this.#e=t,this.#i=st(e)?e:null,this.#p=this.#i===null&&typeof VideoFrame<"u",this.#g=this.#p&&e.playbackRate>1,this.#i){for(const i of["emptied","seeking","seeked"])e.addEventListener(i,this.#B);for(const i of["pause","playing","waiting","ratechange"])e.addEventListener(i,this.#O)}if(this.#p)for(const i of["loadeddata","playing","pause","ended","seeking","seeked","emptied","ratechange"])e.addEventListener(i,this.#he)}get captureDriven(){return this.#g}request(e){if(this.#T===null){if(this.#T=e,this.#g){this.#J();return}this.#x=this.#i?requestAnimationFrame(this.#ee):this.#t.requestVideoFrameCallback(this.#C)}}cancel(){this.#x!==null&&(this.#i?cancelAnimationFrame(this.#x):this.#t.cancelVideoFrameCallback(this.#x)),this.#x=null,this.#T=null,this.#N?.(),this.#N=null,this.#M!==null&&this.#t.cancelVideoFrameCallback(this.#M),this.#M=null,this.#X(),this.#d=null,this.#w=[],this.#g=this.#p&&this.#t.playbackRate>1,this.#B()}destroy(){this.cancel();for(const e of["emptied","seeking","seeked"])this.#t.removeEventListener(e,this.#B);for(const e of["pause","playing","waiting","ratechange"])this.#t.removeEventListener(e,this.#O);for(const e of["loadeddata","playing","pause","ended","seeking","seeked","emptied","ratechange"])this.#t.removeEventListener(e,this.#he)}flush(e){if(this.#g)for(this.#t.ownerDocument!==this.#W&&(this.#N?.(),this.#N=null,this.#J());this.#c.length>0&&this.#T!==null;){const t=this.#c.shift(),i=t.frame;try{this.#K(e,{width:i.visibleRect?.width??i.codedWidth,height:i.visibleRect?.height??i.codedHeight,mediaTime:i.timestamp/1e6,presentedFrames:t.count,expectedDisplayTime:Math.max(t.at,e),timeOrigin:performance.timeOrigin,frame:i})}finally{i.close()}}}#X(){for(const e of this.#c)e.frame.close();this.#c=[]}#he=e=>{const t=this.#p&&this.#t.playbackRate>1;if(t!==this.#g){const i=this.#T;this.cancel(),this.#g=t,i!==null&&this.request(i);return}["seeking","seeked","emptied","ratechange"].includes(e.type)&&(this.#d=null,this.#w=[]),this.#g&&((e.type==="pause"||e.type==="ended")&&this.flush(performance.now()),this.#X(),this.#N?.(),this.#N=null,this.#T!==null&&this.#J())};#J(){if(!this.#g||this.#N!==null||this.#T===null||(this.#t.paused||this.#t.ended)&&this.#d!==null)return;this.#M===null&&typeof this.#t.requestVideoFrameCallback=="function"&&(this.#M=this.#t.requestVideoFrameCallback(this.#Ee));const e=Math.max(4,8/Math.max(1,this.#t.playbackRate)),t=this.#t.ownerDocument?.defaultView;if(this.#W=this.#t.ownerDocument,t){const i=t.setTimeout(this.#q,e);this.#N=()=>t.clearTimeout(i)}else{const i=setTimeout(this.#q,e);this.#N=()=>clearTimeout(i)}}#Ee=()=>{this.#M=null,this.#N?.(),this.#N=null,this.#q()};#q=()=>{this.#N=null;const e=this.#t;if(this.#T===null)return;if(e.readyState<2||e.seeking){this.#J();return}let t;try{t=new VideoFrame(e)}catch(i){if(!(i instanceof DOMException)||i.name!=="InvalidStateError")throw i;this.#J();return}if(t.timestamp===this.#d)t.close();else{let i=1;if(this.#d!==null){const s=t.timestamp-this.#d;if(s>1e3&&s<25e4&&(this.#w.push(s),this.#w.length>7&&this.#w.shift()),s>0&&this.#w.length>0){const r=[...this.#w].sort((o,u)=>o-u),h=r[Math.floor(r.length/2)];i=Math.max(1,Math.round(s/h))}}for(this.#d=t.timestamp,this.#F+=i,this.#c.push({frame:t,at:performance.now(),count:this.#F});this.#c.length>4;)this.#c.shift().frame.close()}this.#J()};#O=()=>{this.#m=null,this.#f=null,this.#r=0};#B=()=>{this.#D=null,this.#o=null,this.#a=!0,this.#se(),this.#O()};#se(){this.#l?.reset(),this.#b=[],this.#n=0}#C=(e,t)=>{this.#K(e,{width:t.width,height:t.height,mediaTime:t.mediaTime,presentedFrames:t.presentedFrames,expectedDisplayTime:t.expectedDisplayTime,timeOrigin:rt(this.#t)})};#K=(e,t)=>{const i=this.#T;this.#x=null,this.#T=null,i?.(e,t)};#ee=e=>{const t=this.#i,i=oe.map(u=>t[u]);this.#D?.some((u,f)=>i[f]<u)&&this.#B(),this.#D=i;const s=this.#e?.()??null;s!==this.#l&&(this.#B(),this.#l=s);const r=t.mozPaintedFrames,h=!t.seeking&&t.readyState>=2&&t.videoWidth>0&&t.videoHeight>0,o=this.#o===null&&(r>0||t.paused&&(t.mozPresentedFrames>0||t.mozDecodedFrames>0));if(s!==null){this.#ve(e,t,s,h,o);return}if(h&&(o||this.#o!==null&&r!==this.#o)){this.#m!==null&&e-this.#m>K&&(this.#O(),this.#a=!0),this.#I(e,t),this.#m=e,this.#o=r;const u=this.#a;this.#a=!1,this.#K(e,{width:t.videoWidth,height:t.videoHeight,mediaTime:t.currentTime,presentedFrames:r,expectedDisplayTime:e,timeOrigin:performance.timeOrigin,mozTiming:{periodMs:this.#r,discontinuity:u}})}else this.#x=requestAnimationFrame(this.#ee)};#I(e,t){if(t.paused||t.ended)return;const i=t.mozPaintedFrames,s=this.#f;if(s&&e-s.at>=nt){const r=i-s.frames;if(r>0){const h=(e-s.at)/r;h>=4&&h<=200&&(this.#r=this.#r?this.#r+(h-this.#r)*.25:h)}this.#f=null}this.#f??={at:e,frames:i}}#ve(e,t,i,s,r){const h=t.mozPaintedFrames,o=this.#o!==null&&h!==this.#o;this.#s!==null&&e-this.#s>K&&(this.#se(),this.#O(),this.#a=!0),this.#s=e,o&&this.#I(e,t);const u=t.paused||t.ended;(!u||o)&&(this.#n=0),u&&this.#u!==null&&(this.#u=e);const f=u&&this.#n>=ot;if(s&&(r||this.#o!==null)){this.#o=h;const l=f?null:i.take();l!==null&&this.#b.push({id:l,at:e,mediaTime:t.currentTime,width:t.videoWidth,height:t.videoHeight,resting:u})}let a=null;for(let l=i.settle();l!==null;l=i.settle()){const c=this.#b.shift();if(c?.id!==l.id)throw new Error("picture verdicts arrived out of order");let p=l.changed;if(p?this.#n=0:(this.#n=c.resting?this.#n+1:0,p=a===null&&!c.resting&&this.#u!==null&&(c.at-this.#u)*(t.playbackRate||1)>=at&&h!==this.#h),!p){i.release(c.id);continue}a!==null&&i.release(a.id),a=c}if(a===null){this.#x=requestAnimationFrame(this.#ee);return}let d=1;if(this.#m!==null){const l=a.at-this.#m;l>K?(this.#O(),this.#a=!0):this.#r>0&&l>this.#r*ht&&(d=Math.round(l/this.#r))}this.#A+=d,this.#m=a.at,this.#u=a.at,this.#h=h;const m=this.#a;this.#a=!1;try{this.#K(e,{width:a.width,height:a.height,mediaTime:a.mediaTime,presentedFrames:this.#A,expectedDisplayTime:e,timeOrigin:performance.timeOrigin,mozTiming:{periodMs:this.#r,discontinuity:m},picture:a.id})}finally{i.release(a.id)}}}let lt=null;const Y=.5,g=4,j=5,_=j+1,ae=1e3,ue=4,z=200,ct=.25,ft=1e3/60,dt=`#version 300 es
void main() {
  // One triangle over the whole viewport, from the vertex index alone. There
  // is no geometry here worth a buffer: every pixel is the fragment shader's.
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`,mt=.75,pt=.1,le=1,Et=60,vt=.02,bt=.1,V=1,xt=.02,Tt=.005,gt=250,ce=1e3,fe=16,Ft=4,Rt=90,yt=1.5,de=4,_t=24,I=.001,W=5,me=4,pe={2:0,3:.25,4:.5,5:.75};function Ee(n){return Nt[(n.interlaced?2:0)+(n.topFieldFirst?1:0)]}const At=`#version 300 es
precision highp float;
uniform sampler2D uField;
uniform bool uFlip;
out vec4 fragColor;
void main() {
  ivec2 position = ivec2(gl_FragCoord.xy);
  if (uFlip) position.y = textureSize(uField, 0).y - 1 - position.y;
  fragColor = texelFetch(uField, position, 0);
}
`,Nt=[{interlaced:!1,topFieldFirst:!1},{interlaced:!1,topFieldFirst:!0},{interlaced:!0,topFieldFirst:!1},{interlaced:!0,topFieldFirst:!0}],St={requestAnimationFrame:n=>requestAnimationFrame(n),cancelAnimationFrame:n=>cancelAnimationFrame(n)},wt={setTimeout:(n,e)=>setTimeout(n,e),clearTimeout:n=>clearTimeout(n)};class Mt extends EventTarget{decodedVideo;#t;#i;#e;#l;#b;#A=null;#s;#n=null;#u;#h;#x;#T;#D;#o=[];#a=[];#m=_-1;#f=null;#r=[];#p=null;#g=null;#N=Number.NEGATIVE_INFINITY;#W=0;#M=0;#d=null;#F=null;#w;#c=ft;#X=0;#he=0;#J=0;#Ee=0;#q=null;#O=0;#B=0;#se=0;#C(){this.#r.length=0,this.#ce.length=0,this.#q=null,this.#O=0,this.#B=0,this.#Ee=0}#K=null;#ee;#I;#ve;#Ce=0;#oe;#G;#L=0;#$=0;#Z=0;#y=g-1;#S=0;#et=0;#zt=0;#tt=!1;#k=!1;#re=0;#Ie=!1;#te=!1;#U=null;#ke=[];#ae=!1;#Tt=null;#Vt;#Wt;#P;#Le;#be;#Ht;#E=null;#R;#it=!1;#qt=0;#Kt=!1;#bs=0;#st=!1;#gt=!1;#Ue=null;#xs=0;#rt=new Map;#_={filtered:0,missed:0,degraded:0,discontinuities:0,resynced:0,late:0,queueResetted:0,matched:0};#nt=0;#ht=0;#Ft=0;#ue=0;#_e=0;#Ae=0;#Be=0;#xe=0;#Oe;#Rt=[];#Ge=[];#ot=0;#Xe=0;#at=0;#$e=0;#ut=P;#ze=0;#z=P;#Y=!1;#V=0;#yt=!1;#Ne=!1;#Yt=!1;#jt=!1;#Qt=!1;#lt=!1;#Ve=null;#Si="";#_t=[0,0,0,0,0,0];#At=0;#Se=null;#Jt=null;#Zt=0;#v=!1;#we=[];#ei=!1;#j=new Je;#ct;#wi=!1;#le=Array.from({length:g},()=>({timestamp:0,duration:0,interlaced:!0,topFieldFirst:!0,repeatFirstField:!1}));#ti=!1;#Nt=Number.NEGATIVE_INFINITY;#Te=!1;#We=!1;#ce=[];#ii=null;#ft=Number.NEGATIVE_INFINITY;#ie=!1;#fe=0;#He=0;#dt=1;#Me=null;#ne=Number.NaN;#Mi=0;#de=Number.NaN;#Pi=0;#si=Number.NaN;#ri=!0;#mt=0;#pt=0;#ni=null;#St=!1;#hi=0;#oi=0;#qe=!1;#wt=!1;#Di=Number.NaN;#Ci=Number.NaN;#Mt=new Map;#Ts=0;constructor(e,t={},i=null){super(),this.#e=e,this.#I=t.doubleRate??!1,this.#ve=t.spatialCheck??!0,this.#oe=t.debug??!1,this.#G=t.film??!1,this.#Vt=t.onStats,this.#Wt=t.onFailure,this.#P=i,this.#be=i?"main":t.rendering??"main",this.#Ht=t.workerUrl??lt,this.#R=this.#be==="main"?"main":"idle",this.#i=i?i.canvas:document.createElement("canvas"),this.#t=i?.canvas??(this.#be==="main"?this.#i:document.createElement("canvas")),this.#Le=e,i||(this.#i.style.cssText="position:absolute;pointer-events:none;visibility:hidden");const s=this.#t.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"high-performance"});if(!(s instanceof WebGL2RenderingContext))throw new Error("this browser has no WebGL2");this.#s=s,this.#G&&(this.#Li(),this.#n=new ie(s)),this.#u=ve(s,Ve);const r=this.#u;this.#h=Object.fromEntries(Object.entries(ze).map(([h,o])=>[h,s.getUniformLocation(r,o)])),this.#x=ve(s,At),this.#T=s.getUniformLocation(this.#x,"uField"),this.#D=s.getUniformLocation(this.#x,"uFlip"),S(s,this.#u,s.RGBA8),S(s,this.#x,s.RGBA8),this.#ct=new Ke(s),this.#Fs(),this.#Oe=s.getExtension("EXT_disjoint_timer_query_webgl2"),this.#t.addEventListener("webglcontextlost",this.#vs),this.#ee=i?null:new ResizeObserver(()=>this.#Ze()),this.#w=i?null:new MutationObserver(()=>{this.#i.ownerDocument!==this.#F&&this.#Ze()}),this.decodedVideo={push:h=>this.#Is(h),reset:()=>this.#$i(),finish:()=>{this.#ei=!0,this.#E?.postMessage({type:"pictures",action:"finish"})},onrelease:null,avDifference:()=>this.#E?this.#si:this.#de,startsAt:(h,o)=>{if(!Number.isFinite(h)||!Number.isFinite(o))throw new RangeError(`start at ${h} s, ${o} ms`);if(this.#E){this.#E.postMessage({type:"start",media:h,at:o,timeOrigin:performance.timeOrigin,video:this.#je()});return}this.#Me={media:h,wall:o}},rendererStatus:()=>this.#Tt!==null?{state:"failed",reason:this.#Tt}:{state:(this.#R==="main"?this.#wi:this.#R==="active")?"prepared":"preparing"},onrendererstatus:null},this.#b=i?null:new tt(s,e),this.#l=new ut(e,()=>this.#R==="main"?this.#b:null),e.addEventListener("emptied",this.#ds),e.addEventListener("resize",this.#fs),e.addEventListener("pause",this.#ye),e.addEventListener("ended",this.#ye),e.addEventListener("seeking",this.#ps),e.addEventListener("seeked",this.#ye),e.addEventListener("ratechange",this.#ye),e.addEventListener("waiting",this.#Es)}get running(){return this.#v?this.#k:this.#k&&(this.#U?.interlaced??!0)}get canvas(){return this.#i}get#Pt(){return this.#v?this.#ri:this.#U?.topFieldFirst!==!1}#Ii(){return{doubleRate:this.#I,spatialCheck:this.#ve,film:this.#G,debug:this.#oe}}get enabled(){return this.#Ie}set enabled(e){this.#Ie=e,this.#Ct(),this.#E?.postMessage({type:"enabled",enabled:e})}set scan(e){if(this.#v)return;const t=this.#U?.interlaced!==e?.interlaced,i=t||this.#U?.topFieldFirst!==e?.topFieldFirst;this.#U=e,!(i&&(!this.#Ye()||this.#U!==e))&&(this.#E?.postMessage({type:"scan",scan:e}),i&&(this.#S=0,this.#C(),this.#Q(),t&&(this.#L=0),this.#f=null,this.#Fe(!1)),this.#Ct(),i&&((e?.interlaced??!0)&&(this.#P||this.#R==="main")?this.#Pe():this.#Ei()))}get scan(){return this.#v?this.#ii?.scan??null:this.#U}set videoTimeline(e){this.#ke=e,this.#E?.postMessage({type:"timeline",videoTimeline:e}),e.length===0&&(this.#U=null),this.#Ct()}get videoTimeline(){return this.#ke}get container(){return this.#K??this.#e}get doubleRate(){return this.#I}set doubleRate(e){e!==this.#I&&(this.#I=e,this.#Ke(),!this.#v&&(this.#C(),this.#ki()))}get spatialCheck(){return this.#ve}set spatialCheck(e){e!==this.#ve&&(this.#ve=e,this.#Ke())}get film(){return this.#G}set film(e){const t=this.#E?this.#Jt:this.#Se;if(!(e===this.#G&&(e===!1||t===null))){if(this.#E){this.#G=e,this.#Ke(e?"film":void 0);return}if(e){if(!this.#Ye())return;try{this.#Ui()}catch(i){this.#G=!0,this.#Ke(),this.#It(`film detector unavailable: ${i instanceof Error?i.message:String(i)}`);return}}if(this.#G=e,this.#Ke(),!e){if(!this.#Ye())return;this.#Y=!1,this.#V=0,this.#Ne=!1,this.#z=P,this.#Q(),this.#n?.destroy(),this.#n=null}this.#ki()}}get debug(){return this.#oe}set debug(e){e!==this.#oe&&(this.#oe=e,this.#Ke())}get#gs(){return this.#I||this.#G}#ki(){this.#te||this.#v||(this.#gs?(this.#$>0&&this.#cs(),(this.#U?.interlaced??!0)&&(this.#P||this.#R==="main")&&this.#Pe()):this.#G||(this.#f=null,this.#Fe(!1),this.#xt()))}#Ke(e){this.#E?.postMessage({type:"settings",options:this.#Ii(),retryFilm:e})}#Li(){if(this.#s.getExtension("EXT_color_buffer_float")===null)throw new Error("film needs EXT_color_buffer_float")}#Fs(){const e=this.#s,t=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0);e.flush();const i=this.#os(),s=()=>{if(e.clientWaitSync(t,0,0)===e.TIMEOUT_EXPIRED){i.setTimeout(s,fe);return}e.deleteSync(t),this.#wi=!0,this.#R==="main"&&this.decodedVideo.onrendererstatus?.()};i.setTimeout(s,fe)}#Dt(e){if(this.#Tt=e,this.#P){this.#P.onFailure(e),this.stop();return}this.#Oi(e),this.stop(),this.decodedVideo.onrendererstatus?.()}#Ui(){this.#Li(),this.#n??=new ie(this.#s),this.#$>0&&this.#n.resize(this.#$,this.#Z)}#Ct(){this.#v||this.#Ie&&(this.#ke.length>0||(this.#U?.interlaced??!0))?this.start():this.stop()}#Rs(){return this.#P||this.#be==="main"?!1:this.#R==="starting"||this.#R==="active"?!0:typeof Worker<"u"&&typeof VideoFrame<"u"&&typeof OffscreenCanvas<"u"&&this.#Ht!==null&&"transferControlToOffscreen"in HTMLCanvasElement.prototype?(this.#Bi(),!0):this.#be==="auto"?(this.#kt(),!1):(this.#R="failed",this.#Dt("rendering in a Worker needs Worker, VideoFrame, OffscreenCanvas transfer and a worker URL, and this page lacks one"),!0)}#Bi(){this.#me(),this.#E?.terminate(),this.#E=null,this.#Ut(),this.#st=!1,this.#gt=!1,this.#Jt=null,this.#Zt=0;let e=this.#i;if(this.#Kt){e=document.createElement("canvas"),e.className=this.#i.className;const r=this.#i.getAttribute("style");r===null?e.removeAttribute("style"):e.setAttribute("style",r),e.style.visibility="hidden",this.#i.parentElement&&this.#i.replaceWith(e),this.#i=e}const t=++this.#qt;this.#R="starting",this.decodedVideo.onrendererstatus?.();let i,s;try{s=e.transferControlToOffscreen(),this.#Kt=!0,i=new Worker(this.#Ht,{type:"module"})}catch(r){this.#Et(r instanceof Error?r.message:String(r));return}this.#E=i,i.onmessage=r=>{t===this.#qt&&this.#ys(r.data)},i.onerror=r=>{t===this.#qt&&(r.preventDefault(),this.#Et(r.message||"the deinterlacer worker failed"))},i.postMessage({type:"initialize",canvas:s,options:this.#Ii(),scan:this.#U,videoTimeline:this.#ke,enabled:this.#k,video:this.#je()},[s]),this.#qe&&this.#Wi()}#ys(e){switch(e.type){case"ready":this.#R="active",this.decodedVideo.onrendererstatus?.(),this.#k&&(this.#vt(),this.#$t());break;case"failed":this.#Et(e.message);break;case"consumed":{this.#st=!1,this.#gt=!0;const t=this.#Ue;this.#Ue=null,t&&this.#Xi(t);break}case"visibility":this.#i.style.visibility=e.visible?"visible":"hidden";break;case"stats":{this.#v&&(this.#oi=e.stats.missed+e.stats.queueResetted),this.#si=e.stats.avDifference;const t={...e.stats,dropped:this.#e.getVideoPlaybackQuality?.().droppedVideoFrames??0},i=t.filmError??null,s=this.#Zt;if(this.#Jt=i,this.#Zt=e.filmFailure,i!==null&&e.filmFailure!==s){this.dispatchEvent(new CustomEvent("failure",{detail:i}));try{this.#Wt?.(i)}catch{}}this.dispatchEvent(new CustomEvent("stats",{detail:t})),this.#Vt?.(t);break}case"capture":{const t=this.#rt.get(e.id);if(this.#rt.delete(e.id),!t){e.image?.close();break}e.image?t.resolve(e.image):this.#v?t.reject(new Error("no rendered picture is available")):createImageBitmap(this.#e).then(t.resolve,t.reject);break}case"release":this.#Mt.delete(e.id)&&this.#pe(e.data);break}}#Oi(e){if(this.dispatchEvent(new CustomEvent("failure",{detail:e})),!this.#P)try{this.#Wt?.(e)}catch{}}#It(e){this.#Se!==e&&(this.#Se=e,this.#Y=!1,this.#V=0,this.#Ne=!1,this.#z=P,this.#Q(),this.#n?.destroy(),this.#n=null,this.#Oi(e))}#Ye(){return this.#te?!1:(this.#E||(this.#Se=null),!0)}#Et(e){if(this.#R==="starting"&&this.#be==="auto"&&!this.#it){this.#kt();return}if(this.#Gi(e),!this.#it){this.#it=!0,this.#Bi();return}console.error(`Deinterlacer Worker stopped: ${e}`),this.#R="failed",this.#E?.terminate(),this.#E=null,this.#me(),this.#Ut(),this.#Dt(`deinterlacer worker stopped: ${e}`)}#kt(){const e=this.#t;e.className=this.#i.className;const t=this.#i.getAttribute("style");t===null?e.removeAttribute("style"):e.setAttribute("style",t),e.style.visibility="hidden",this.#i.parentElement&&this.#i.replaceWith(e),this.#i=e,this.#Kt=!1,this.#E?.terminate(),this.#E=null,this.#R="main",this.#me(),this.#Ut(),this.decodedVideo.onrendererstatus?.(),this.#k&&(this.#vt(),this.#$t(),(this.#U?.interlaced??!0)&&this.#Pe())}#me(){this.#Ue?.frame.close(),this.#Ue=null}#Gi(e){for(const t of this.#rt.values())t.reject(new Error(e));this.#rt.clear()}start(){if(!(this.#k||this.#te||this.#Tt!==null)&&(this.#re++,this.#k=!0,this.#ms(),!!this.#Ye())){if(this.#or(),this.#$t(),this.#Rs()){if(this.#v){this.#E?.postMessage({type:"running",running:!0}),this.#Pe();return}this.#E?.postMessage({type:"enabled",enabled:!0}),this.#R==="active"&&this.#vt();return}this.#vt(),(this.#v||(this.#U?.interlaced??!0))&&this.#Pe()}}stop(){this.#re++,this.#k&&(this.#k=!1,this.#v&&this.#$i(),this.#l.cancel(),this.#Ti(),this.#Ei(),this.#S=0,this.#f=null,this.#Fe(!1),this.#me(),this.#E?.postMessage(this.#v?{type:"running",running:!1}:{type:"enabled",enabled:!1}))}destroy(){if(!this.#te){this.#te=!0,this.#Ie=!1,this.stop(),this.#E?.postMessage({type:"destroy"}),this.#E?.terminate(),this.#E=null,this.#me(),this.#Ut(),this.#Gi("the deinterlacer was destroyed"),this.#F?.removeEventListener("visibilitychange",this.#xi),this.#F=null,this.#w?.disconnect(),this.#t.removeEventListener("webglcontextlost",this.#vs),this.#l.destroy(),this.#b?.destroy(),this.#e.removeEventListener("emptied",this.#ds),this.#e.removeEventListener("resize",this.#fs),this.#e.removeEventListener("pause",this.#ye),this.#e.removeEventListener("ended",this.#ye),this.#e.removeEventListener("seeking",this.#ps),this.#e.removeEventListener("seeked",this.#ye),this.#e.removeEventListener("ratechange",this.#ye),this.#e.removeEventListener("waiting",this.#Es),this.#ni!==null&&(this.#e.style.aspectRatio=this.#ni),this.#Us(),this.#ar();for(const e of this.#o)this.#s.deleteTexture(e);this.#o=[],this.#xt();for(const e of[...this.#Rt,...this.#Ge.map(({q:t})=>t)])this.#s.deleteQuery(e);this.#Rt.length=0,this.#Ge.length=0,this.#n?.destroy(),this.#n=null,this.#ct?.destroy(),this.#ct=null,this.#Ve!==null&&(ye(this.#Ve),this.#Ve=null),this.#s.deleteProgram(this.#u),this.#s.deleteProgram(this.#x),this.#s.getExtension("WEBGL_lose_context")?.loseContext()}}capture(){if(this.#R==="active"&&this.#i.style.visibility==="visible"&&this.#E){const s=++this.#xs,r=new Promise((h,o)=>{this.#rt.set(s,{resolve:h,reject:o})});return this.#E.postMessage({type:"capture",id:s,width:this.#e.videoWidth,height:this.#e.videoHeight}),r}if(!this.#v&&(this.#R==="starting"||this.#R==="failed"))return createImageBitmap(this.#e);const e=this.#f;if((this.#P||this.#v)&&(!this.#k||this.#ae||!e))return Promise.reject(new Error("no rendered picture is available"));if(!this.#k||this.#ae||!e)return createImageBitmap(this.#e);e.kind==="texture"?this.#Ri(e.texture,e.flip,!1):this.#Re(e.flush,e.second,null,!1);const t=this.#v?this.#mt:this.#e.videoWidth,i=this.#v?this.#pt:this.#e.videoHeight;return t>0&&i>0&&(t!==this.#t.width||i!==this.#t.height)?createImageBitmap(this.#t,{resizeWidth:t,resizeHeight:i,resizeQuality:"high"}):createImageBitmap(this.#t)}addEventListener(e,t,i){super.addEventListener(e,t,i)}removeEventListener(e,t,i){super.removeEventListener(e,t,i)}#vt(){this.#P||!this.#k||this.#v||this.#l.request(this.#Ds)}#je(){const e=[];for(let t=0;t<this.#e.buffered.length;t++)e.push({start:this.#e.buffered.start(t),end:this.#e.buffered.end(t)});return{currentTime:this.#e.currentTime,playbackRate:this.#e.playbackRate,seeking:this.#e.seeking,paused:this.#e.paused,ended:this.#e.ended,readyState:this.#e.readyState,videoWidth:this.#e.videoWidth,videoHeight:this.#e.videoHeight,buffered:e}}#_s(e,t,i){let s;try{s=i?.clone()??new VideoFrame(this.#e,{timestamp:Math.max(0,Math.round(t.mediaTime*1e6))})}catch(h){const o=h instanceof Error?h.message:String(h);this.#be==="auto"&&!this.#gt&&!this.#it?(this.#kt(),this.#Ot(e,t)):this.#Et(o);return}const r={id:++this.#bs,frame:s,now:e,metadata:t,video:this.#je()};if(this.#st){this.#Ue?.frame.close(),this.#Ue=r;return}this.#Xi(r)}#Xi(e){const t=this.#E;if(!t||this.#R!=="active"){e.frame.close();return}this.#st=!0;const i={type:"frame",id:e.id,frame:e.frame,metadata:e.metadata,video:e.video};try{t.postMessage(i,[e.frame])}catch(s){this.#st=!1,e.frame.close();const r=s instanceof Error?s.message:String(s);this.#be==="auto"&&!this.#gt&&!this.#it?(this.#kt(),this.#Ot(e.now,e.metadata)):this.#Et(r)}}#As(e,t,i){this.#Ve==null&&(this.#Ve=Fe(this.#s,"20px monospace")),_e(this.#Ve,e,t,i,this.#$,this.#Z,20)}#Lt(e){if(this.#Oe==null||this.#Ge.length>30)return;const t=this.#Rt.pop()??this.#s.createQuery();return this.#s.beginQuery(this.#Oe.TIME_ELAPSED_EXT,t),this.#Ge.push({q:t,isField:e}),t}#ge(e){this.#Oe!=null&&(e!=null&&this.#s.endQuery(this.#Oe.TIME_ELAPSED_EXT),this.#Ge=this.#Ge.filter(({q:t,isField:i})=>{if(this.#s.getQueryParameter(t,this.#s.QUERY_RESULT_AVAILABLE)){const s=this.#s.getQueryParameter(t,this.#s.QUERY_RESULT);return i?(this.#at+=s,this.#$e++):(this.#ot+=s,this.#Xe++),this.#Rt.push(t),!1}return!0}))}#Q(e=!1){this.#z=P,this.#ut=P,this.#ze=0,e||(this.#Yt=!1),this.#Y=!1,this.#n?.reset(e)}#Ns(){const{prev:e,cur:t,next:i}=this.#Ai(!1),s=this.#o[e],r=this.#o[t],h=this.#o[i];if(!s||!r||!h)return;const o=this.#Pt?0:1;this.#n?.measureComb(s,r,o),this.#n?.detect(r,h,o)}#Ss(){const{cur:e,next:t}=this.#Ai(!1),i=this.#o[e],s=this.#o[t],r=this.#n;if(!i||!s||!r)return!1;const h=this.#Pt?0:1;try{r.measureComb(i,s,h,!0)}catch(o){return this.#It(`film detection failed: ${o instanceof Error?o.message:String(o)}`),!1}return!0}#ws(){const e=this.#n?.poll()??null;e!==null&&(this.#ut=e,this.#ze=e.age,this.#Yt=e.instant),this.#ze++;const{phase:t,run:i}=this.#ut;t===0||this.#ze>Math.ceil(W*Math.max(1,this.#e.playbackRate))?this.#z=P:this.#z={phase:(t-1+this.#ze)%W+1,run:i}}#Ms(e){const t=[],i=this.#n?.metrics??new Float32Array(0);for(let r=0;r<E.phase;r++){const h=i[r*4]??0,o=i[r*4+1]??0,u=i[r*4+2]??0;t.push(`${h.toFixed(3)},${o.toString().padStart(4)},${u.toFixed(3)}`)}const s=this.#_t.map((r,h)=>`${h===0?"-":h}:${r}`).join(" ");return`frame=${e} phase=${this.#z.phase} run=${this.#z.run} known=${this.#ut.phase}/${this.#ut.run} age=${this.#ze} ${this.#Y?"film":"video"} period=${this.#L.toFixed(3)}
${t.join(" ")}
${s} dropped:${this.#At}`}#Qe(e,t){const i=t-performance.timeOrigin;return Number.isFinite(i)&&i!==0?e+i:e}#Ps(e,t){const i=e.expectedDisplayTime;if(!Number.isFinite(i)||i<=0||!Number.isFinite(e.timeOrigin))return t;const s=this.#Qe(i,e.timeOrigin),r=Ft*Math.max(this.#c,this.#L);return s<t-r||s>t+r?t:s}#Ds=(e,t)=>{if(!this.#k||this.#ae)return;this.#bi();const i=this.#Qe(e,t.timeOrigin),{frame:s,picture:r,...h}=t;this.#Le=s??this.#e,this.#A=r??null;try{this.#Cs(i,h,s)}finally{this.#Le=this.#e,this.#A=null}this.#vt()};#Cs(e,t,i){if(this.#R==="active"){this.#_s(e,t,i);return}this.#R!=="starting"&&this.#Ot(e,t)}ingestExternalFrame(e,t,i){this.#Le=i;try{this.#Ot(e,t)}finally{this.#Le=this.#e}}#Is(e){try{if(We(e),e.timestamp<this.#Nt+I)throw new RangeError(`a picture at ${e.timestamp} s came after one at ${this.#Nt} s; pictures come in presentation order`);this.#v||this.#Os()}catch(s){throw this.#pe(e.data),s}if(this.#Nt=e.timestamp,this.#hi++,this.#ks(e.displayWidth,e.displayHeight),!this.#k){this.#pe(e.data);return}if(this.#R==="starting"||this.#R==="active"){this.#Bs(e);return}const t=this.#we;t.push(e),this.#ai(this.#j.at(performance.now()));const i=Math.ceil(_t*Math.max(1,this.#e.playbackRate));for(;t.length>i;){const s=t.pop();this.#Bt(s.timestamp+s.duration)&&this.#_.queueResetted++,this.#pe(s.data)}this.#xe=Math.max(this.#xe,t.length)}#ks(e,t){if(!(e===this.#mt&&t===this.#pt)){if(this.#mt=e,this.#pt=t,this.#P||this.#te){this.#Ze();return}this.#ni??=this.#e.style.aspectRatio,this.#e.style.aspectRatio=`${e} / ${t}`,this.#Ls(),this.#e.dispatchEvent(new Event("resize"))}}#Ls(){if(this.#St)return;this.#St=!0;const e=this.#e;Object.defineProperty(e,"videoWidth",{configurable:!0,get:()=>this.#mt}),Object.defineProperty(e,"videoHeight",{configurable:!0,get:()=>this.#pt}),Object.defineProperty(e,"getVideoPlaybackQuality",{configurable:!0,value:()=>({creationTime:performance.now(),totalVideoFrames:this.#hi,droppedVideoFrames:this.#_.missed+this.#_.queueResetted+this.#oi,corruptedVideoFrames:0})})}#Us(){if(!this.#St)return;this.#St=!1;const e=this.#e;delete e.videoWidth,delete e.videoHeight,delete e.getVideoPlaybackQuality}#Bs(e){const t=++this.#Ts;try{this.#E.postMessage({type:"picture",id:t,picture:e},[e.data])}catch(i){throw this.#pe(e.data),i}this.#Mt.set(t,e.data)}#Ut(){const e=[...this.#Mt.values()];this.#Mt.clear();for(const t of e)this.#pe(t)}#Os(){this.#v=!0,this.#me(),this.#l.cancel(),this.#Ti(),this.#S=0,this.#C(),this.#Q(),this.#f=null,this.#$=0,this.#Z=0,this.#j.hold(),this.#Ct(),this.#Pe()}#pe(e){const t=this.decodedVideo.onrelease;if(t!==null)try{t(e)}catch(i){queueMicrotask(()=>{throw i})}}#$i(){if(!this.#v)return;this.#E?.postMessage({type:"pictures",action:"reset"});const e=this.#we;this.#we=[],this.#ei=!1,this.#ti=!1,this.#Nt=Number.NEGATIVE_INFINITY,this.#si=Number.NaN,this.#Te=!1,this.#We=!1,this.#S=0,this.#C(),this.#ft=Number.NEGATIVE_INFINITY,this.#ie=!1,this.#Me=null,this.#ne=Number.NaN,this.#de=Number.NaN,this.#Q(),this.#V=0,this.#j.hold();for(const t of e)this.#pe(t.data)}#ai(e){const t=this.#we;for(;t.length>2&&t[2].timestamp<=e;){const i=t.shift();this.#Hi(i.timestamp+i.duration),this.#pe(i.data)}}#zi(e){return!(e<=this.#j.origin+I)}#Bt(e){return this.#wt||!this.#zi(e)?!1:!(this.#j.origin===this.#Ci&&e<=this.#Di+I)}#Vi(e){e!==this.#qe&&(this.#qe=e,this.#Wi(),e&&(this.#wt=!0))}#Wi(){const e=this.#E;if(!e)return;const t=performance.now();e.postMessage({type:"pageVisibility",hidden:this.#qe,video:this.#je(),at:t,timeOrigin:performance.timeOrigin}),this.#qe||(this.#N=t)}observePageVisibility(e,t,i){!e&&this.#v&&this.#ui(this.#Qe(t,i)),this.#Vi(e)}#Hi(e){this.#Bt(e)&&this.#_.missed++}#ui(e){const t=this.#e;this.#j.observe(e,t.currentTime,t.playbackRate,!t.paused&&!t.seeking&&!t.ended)&&(this.#_.resynced++,Number.isNaN(this.#ne)&&(this.#ie=!1))}observeMediaClock(e,t){this.#ui(this.#Qe(e,t))}observeStart(e,t,i){this.#Me={media:e,wall:this.#Qe(t,i)}}#Gs(){this.#g!==null&&(this.#Ki(),this.#qi());const e=this.#os(),t=this.#X+this.#c-de,i=e.setTimeout(()=>{this.#g=null,this.#qi()},Math.max(0,t-performance.now()));this.#g={timers:e,handle:i}}#qi(){performance.now()-this.#N<this.#c-de||this.#Xs()}#Ki(){const e=this.#g;e!==null&&(this.#g=null,e.timers.clearTimeout(e.handle))}#Xs(){this.#N=performance.now(),this.#E?.postMessage({type:"clock",video:this.#je(),at:performance.now(),timeOrigin:performance.timeOrigin})}#$s(){const e=this.#e;this.#P||this.#ui(performance.now());const t=this.#X+this.#c;if(e.paused)this.#Me=null,this.#ne=Number.NaN,this.#ie=!1;else if(this.#Me!==null){const h=this.#Me;if(t<h.wall){if(!this.#ie)return;const o=this.#dt;this.#Yi(this.#fi(t,o),o,!1);return}this.#Me=null,this.#ie=!0,this.#fe=h.media+(t-h.wall)*e.playbackRate/1e3,this.#He=t,this.#dt=e.playbackRate,this.#ne=t,this.#de=Number.NaN}let i=this.#j.rate;const s=this.#j.at(t);let r;if(!Number.isNaN(this.#ne)&&(Number.isNaN(s)||!(i>0))){if(t-this.#ne>gt){this.#ne=Number.NaN,this.#ie=!1;return}i=this.#dt,r=this.#He===t?this.#fe:this.#fi(t,i)}else{if(this.#ne=Number.NaN,Number.isNaN(s))return;r=e.paused?s:this.#Qs(s,i)}this.#Yi(r,i,e.paused)}#Yi(e,t,i){if(this.#qe)return;this.#wt&&(this.#wt=!1,this.#Di=e,this.#Ci=this.#j.origin);const s=this.#re;this.#es(e,t,i,this.#js()),this.#zs(e,t),this.#H(s)&&this.#Ys(e,t,i)}#zs(e,t){const i=this.#re,s=yt*this.#c*Math.max(1,t)/1e3;for(this.#ai(e);;){const u=this.#we[0];if(u===void 0||(this.#Te?this.#le[this.#y].timestamp:u.timestamp-u.duration)>e+s||(u.width===this.#$&&u.height===this.#Z?this.#Ji():_)<this.#Vs(u))break;if(this.#we.shift(),this.#Ws(u,e,t),!this.#H(i))return;this.#ai(e)}if(!this.#Te||this.#We||this.#Ji()<this.#ji())return;const r=this.#le[this.#y],h=this.#we[0];if(h!==void 0&&h.timestamp-(r.timestamp+r.duration)<=I)return;const o=V*t/1e3;(this.#ei||r.timestamp<=e+o)&&(this.#li(!0,e,t),this.#We=!0)}#ji(){return this.#I&&!this.#Y?2:1}#Vs(e){const t=!e.interlaced||!this.#Ie;return(this.#Te?this.#ji():0)+(t?1:0)}#Qi(e){const t=this.#a[e];if(t===void 0)return!1;const i=this.#f;if(i?.kind==="texture"&&i.texture===t.texture)return!1;for(const s of this.#ce)if(s.slot===e)return!1;return!0}#Ji(){let e=0;for(let t=0;t<this.#a.length;t++)this.#Qi(t)&&e++;return e}#Zi(){for(let e=1;e<=_;e++){const t=(this.#m+e)%_;if(this.#Qi(t))return t}return null}#Ws(e,t,i){this.#Mi=e.duration/(e.interlaced?e.repeatFirstField?3:2:1);const s=this.#ti?this.#le[this.#y]:null,r=s===null?0:s.timestamp+s.duration,h=e.width!==this.#$||e.height!==this.#Z,o=s===null||h||e.timestamp<r-I||e.timestamp-r>Y,u=!o&&e.timestamp-r>I,f=!e.interlaced||!this.#Ie,a=this.#Te,d=this.#We;this.#Te=!1,this.#We=!1,a&&!d&&(o||f)&&!h&&this.#li(!0,t,i,e.timestamp),o?(s!==null&&this.#_.discontinuities++,this.#S=0,this.#Q(),this.#V=0):s!==null&&!f&&s.interlaced&&s.topFieldFirst!==e.topFieldFirst&&this.#Q(!0);const m=performance.now();this.#yi(m),this.#ht=m;const l=this.#re,c=this.#Lt(!1);try{if(h&&(this.#Ni(e.width,e.height),this.#a.length!==_))throw new Error("decoded pictures have no output textures");this.#Hs(e)}catch(p){this.#ge(c),this.#Dt(p instanceof Error?p.message:String(p));return}finally{this.#pe(e.data)}if(f)e.interlaced||(this.#V>0&&this.#V--,this.#lt=!0),this.#qs(),this.#S=0;else{if(a&&!o&&!(d&&u)){const p=this.#le[(this.#y+g-1)%g];this.#ri=p.topFieldFirst,this.#is(),this.#H(l)&&this.#ss(u?1:0,Math.round(p.timestamp*1e3),this.#I),this.#H(l)&&this.#li(!1,t,i)}else this.#Qt=u;this.#lt=!1,this.#Te=!0}if(!this.#H(l)){this.#te||this.#ge(c);return}this.#ge(c),this.#_e+=performance.now()-m,this.#ue++,this.#_i(m)}#Hs(e){this.#y=(this.#y+1)%g,this.#ct.convert(e,this.#o[this.#y]);const t=this.#le[this.#y];t.timestamp=e.timestamp,t.duration=e.duration,t.interlaced=e.interlaced,t.topFieldFirst=e.topFieldFirst,t.repeatFirstField=e.repeatFirstField,this.#S=Math.min(this.#S+1,g),this.#ti=!0}#qs(){const e=this.#le[this.#y],t=this.#Zi();if(t===null){this.#_.late++;return}this.#m=t,this.#us(this.#o[this.#y],!0,this.#a[t].framebuffer),this.#ce.push({slot:t,time:e.timestamp,picture:e.timestamp,end:e.timestamp+e.duration,scan:Ee(e)})}#li(e,t,i,s=Number.POSITIVE_INFINITY){const r=this.#le[e?this.#y:(this.#y+g-1)%g],h=this.#ce;for(;h.length>0&&h.at(-1).picture===r.timestamp;)h.pop();this.#ri=r.topFieldFirst;const o=e?s:this.#le[this.#y].timestamp,u=Ee(r),f=r.timestamp+r.duration;let a=!1;if(this.#Y&&!e){const d=this.#z.phase;if(d===$){this.#At++;return}const m=r.timestamp+(pe[d]??0)*r.duration;a=this.#ci(m,m+r.duration*W/me,o,r.timestamp,f,!1,null,e,u,t,i)!==null}else if(!this.#I)a=this.#ci(r.timestamp,o,o,r.timestamp,f,!1,null,e,u,t,i)!==null;else{const d=r.repeatFirstField?3:2,m=r.duration/d;let l=null;for(let c=0;c<d;c++){const p=r.timestamp+c*m,v=this.#ci(p,c+1<d?p+m:o,o,r.timestamp,f,c===1,c===2?l:null,e,u,t,i);c===0&&(l=v),v!==null&&(a=!0)}}!a&&o<=t&&r.timestamp>this.#ft&&this.#Hi(f)}#ci(e,t,i,s,r,h,o,u,f,a,d){if(!this.#Ks(e,t,i,a,d))return e>this.#ft&&this.#Bt(t)&&this.#_.late++,null;if(o===null){if(o=this.#Zi(),o===null)return this.#_.late++,null;this.#m=o,this.#Re(u,h,this.#a[o].framebuffer)}return this.#ce.push({slot:o,time:e,picture:s,end:Number.isFinite(i)?Math.max(t,i):r,scan:f}),o}#Ks(e,t,i,s,r){if(r===0)return i>s;const h=2*V*r/1e3;if(t<=s-h)return!1;const o=this.#c*r/1e3;if(t-e+2*h>=o)return!0;const u=Math.max(0,Math.ceil((e-h-s)/o));return s+u*o<t+h}#Ys(e,t,i){this.#es(e,t,i,this.#ce.length)&&this.#Zs(this.#ce.shift())}#es(e,t,i,s){const r=this.#ce;let h=0;for(;h<s&&!this.#zi(r[h].end);)h++;let o=h;for(;o<s&&r[o].time<=this.#ft;)o++;const u=I*(i?1:t);let f=-1;for(let a=o;a<s&&r[a].time<=e+u;a++)f=a;if(!i)for(let a=o;a<f;a++){const d=r[a+1].time;d<=e&&this.#Bt(d)&&this.#_.late++}return r.splice(0,Math.max(o,f)),f>=0}#js(){const e=this.#ce;let t=e.length;if(!this.#Te||!this.#We)return t;const i=this.#le[this.#y].timestamp;for(;t>0&&e[t-1].picture===i;)t--;return t}#Qs(e,t){const i=this.#X+this.#c,s=this.#ts(t);if(!(t>0))return this.#ie=!1,e;if(!this.#ie)this.#ie=!0,this.#fe=e,this.#dt=t,this.#de=Number.NaN;else{this.#fi(i,t);const r=e-this.#fe;Math.abs(r)>=Math.max(xt*t,s)&&(this.#fe+=Math.trunc(r/s)*s)}return this.#He=i,this.#Js(e-this.#fe),this.#fe}#fi(e,t){const i=Math.max(1,Math.round((e-this.#He)/this.#c));return this.#fe+=i*this.#ts(t),this.#He=e,this.#dt=t,this.#fe}#ts(e){const t=this.#c*e/1e3,i=this.#Mi;if(!(i>0))return t;const s=t/i,r=s>=1?Math.round(s):1/Math.round(1/s);return Math.abs(s/r-1)<=Tt?r*i:t}#Js(e){const t=performance.now(),i=t-this.#Pi;this.#Pi=t,Number.isNaN(this.#de)||i>ce?this.#de=e:this.#de+=(e-this.#de)*i/ce}#Zs(e){const t=performance.now(),i=this.#Lt(!0);this.#Fi(e.slot),this.#ge(i),this.#Be+=performance.now()-t,this.#Ae++,this.#ii=e,this.#ft=e.time}#Ot(e,t){const i=this.#re;if(this.#H(i)&&(this.#er(t.mediaTime),!!this.#H(i)&&t.width>0&&t.height>0)){let s=!1;if(!this.#tt&&this.#e.seeking){const c=this.#e.buffered,p=this.#L>=ue?this.#L/1e3:z/1e3;for(let v=0;v<c.length;v++)if(t.mediaTime>=c.start(v)&&t.mediaTime<c.end(v)&&Math.abs(t.mediaTime-this.#e.currentTime)<=p){s=!0;break}}if(s&&(this.#tt=!0),(this.#$===0||this.#Z===0)&&this.#Ni(t.width,t.height),!this.#H(i))return;if(this.#U&&!this.#U.interlaced){const c=performance.now();this.#yi(c),this.#ht=c,this.#V>0&&this.#V--,this.#lt=!0,this.#nr(),this.#_e+=performance.now()-c,this.#ue++,this.#Ae++,this.#_i(c);return}const r=t.mediaTime-this.#et,h=t.mozTiming,o=s||(h?h.discontinuity||r<0||r>Y:r<0||r>Y);o&&(this.#S=0,this.#L=0,this.#_.discontinuities++,this.#C(),this.#Q(),(s||!this.#lt)&&(this.#V=0)),this.#lt=!1;const u=this.#hr(t.presentedFrames,o);if(this.#S>0&&t.mediaTime===this.#et&&(!h||t.presentedFrames===this.#zt))return;if(!o){const c=h?.periodMs??0;c>0?this.#rs(c*(this.#e.playbackRate||1)/1e3,1):this.#S>0&&r>0&&this.#rs(r,u+1)}this.#et=t.mediaTime,this.#zt=t.presentedFrames;const f=performance.now();this.#yi(f),this.#ht=f;const a=performance.now(),d=this.#Lt(!1);if(this.#ls(),this.#is(),!this.#H(i)){this.#te||this.#ge(d);return}if(this.#ss(u,t.presentedFrames,this.#I&&this.#bt()),!this.#H(i)){this.#te||this.#ge(d);return}const l=this.#Ps(t,e)+this.#c;if(this.#Y)if(this.#bt()){const c=this.#z.phase;if(c===$)this.#At++,this.#Ee++;else{const p=this.#L*W/me,v=this.#pi(1,e,p),T=pe[c]??0,x=v||this.#q===null?l+p:l+T*this.#L;this.#Gt("film",!1,this.#di("film",x,p),p)}}else this.#Re(!1,!1,null);else if(this.#I&&this.#bt()){const c=this.#L/2,v=this.#pi(2,e,c)||this.#q===null?l+c*2:l,T=this.#di("field",v,c);this.#Gt("field",!1,T,c),this.#Gt("field",!0,T+c,c)}else if(this.#bt()){const c=this.#L,v=this.#pi(1,e,c)||this.#q===null?l+c:l;this.#Gt("frame",!1,this.#di("frame",v,c),c)||(this.#_.late++,this.#Re(!1,!1,null))}else this.#_.late+=this.#r.length,this.#C(),this.#Re(!1,!1,null);this.#xe=Math.max(this.#xe,this.#r.length),this.#ge(d),this.#_e+=performance.now()-a,this.#ue++,this.#_i(f)}}#is(){if(this.#G&&!this.#Se&&!this.#n)try{this.#Ui()}catch(e){this.#It(`film detector unavailable: ${e instanceof Error?e.message:String(e)}`)}}#ss(e,t,i){if(this.#yt=!1,this.#Ne=!1,this.#jt=!1,this.#G&&!this.#Se){let s=!1;if(this.#S===g&&e===0)try{this.#ws(),this.#Ns(),s=!0}catch(r){this.#It(`film detection failed: ${r instanceof Error?r.message:String(r)}`)}else this.#Q(!0);this.#_t[this.#z.phase]=(this.#_t[this.#z.phase]??0)+1,this.#Y=this.#z.phase!==0&&this.#z.run>=q,this.#Y?this.#V=Rt:this.#V>0&&this.#V--,this.#yt=s&&!this.#Qt,this.#Ne=this.#yt&&this.#V>0,this.#jt=this.#Ne&&!this.#Y&&i&&this.#Ss(),this.#Ne&&!this.#Y&&this.#_.matched++,this.#oe&&(this.#Si=this.#Ms(t))}this.#Qt=e>0}#H(e){return!this.#te&&this.#k&&e===this.#re}#er(e){const t=this.#re;let i;for(let h=this.#ke.length-1;h>=0;h--){const o=this.#ke[h];if(o.start<=e+1e-6){i=o;break}}if(i?.codedSize&&(i.codedSize.width!==this.#$||i.codedSize.height!==this.#Z)&&this.#Ni(i.codedSize.width,i.codedSize.height),!this.#H(t))return;const s=i?.scan;if(!s||this.#U?.interlaced===s.interlaced&&this.#U.topFieldFirst===s.topFieldFirst)return;const r=this.#U?.interlaced;this.#U=s,this.#S=0,this.#C(),this.#Ye()&&(r!==s.interlaced&&(this.#L=0),s.interlaced&&(this.#P||this.#R==="main")?this.#Pe():this.#Ei(),this.#Q())}#bt(){return(this.#I||this.#G)&&this.#L>0&&this.#a.length===_}#rs(e,t){const s=e*1e3/(this.#e.playbackRate||1)/t;s<ue||s>z||(this.#L=this.#L>0&&s>this.#L*mt?this.#L+(s-this.#L)*ct:s)}#Gt(e,t,i,s){const r=this.#ns();if(r===null)return!1;const h=this.#a[r];if(!h)return!1;for(this.#m=r;this.#r.length>0&&this.#r[0]?.slot===r;)this.#r.shift(),this.#_.late++;this.#Re(!1,t,h.framebuffer);const o={slot:r,at:i,duration:s,cadence:e,phase:e==="film"?this.#z.phase:e==="field"?t?2:1:0,droppedBefore:this.#Ee};return this.#Ee=0,this.#r.push(o),this.#q=o,!0}#di(e,t,i){if(!(i>0))return t;const s=this.#q,r=this.#c;if(s!==null&&s.cadence===e){const h=s.at+s.duration,o=h-t,u=Math.round(o/r),f=u-this.#O,a=o-u*r;if(u>=0&&f<=1){const d=h+Math.max(-le,Math.min(le,-a*pt));if(f===0)return this.#B=0,d;if(this.#B===0||f>0!=this.#se>0?(this.#B=0,this.#se=f):Math.abs(f)<Math.abs(this.#se)&&(this.#se=f),++this.#B<Et)return d;const m=this.#se;return this.#B=0,m<0?(this.#O+=m,d):(this.#_.resynced++,this.#mi(d-m*r))}if(u<0&&this.#O-u<=1)return this.#O-=u,this.#B=0,this.#_.resynced++,this.#mi(t)}return this.#O=0,this.#B=0,s!==null&&this.#_.resynced++,this.#mi(t)}#mi(e){for(let t=this.#r.at(-1);t&&t.at>=e;)this.#r.pop(),this.#_.late++,t=this.#r.at(-1);return e}#pi(e,t,i){const s=this.#r.at(-1),r=(j+1)*Math.max(this.#c,i);if(s&&s.at-t>r)return this.#C(),this.#_.queueResetted++,!0;const h=Math.max(0,this.#r.length+e-j);let o=0,u=0;for(;u<h;){const f=this.#r.shift();if(!f)break;o+=f.duration,u++}for(const f of this.#r)f.at-=o;return this.#_.late+=u,!1}#ns(){const e=this.#f?.kind==="texture"?this.#f.texture:null,t=new Set(this.#r.map(({slot:s})=>s));for(let s=1;s<=_;s++){const r=(this.#m+s)%_,h=this.#a[r];if(h&&h.texture!==e&&!t.has(r))return r}const i=this.#r[0];if(i){const s=this.#a[i.slot];if(s&&s.texture!==e)return i.slot}return null}#Pe(){this.#p===null&&(!this.#k||this.#ae||(this.#W=0,this.#p=this.#Je(this.#vi)))}#Ei(){this.#Xt(this.#p),this.#p=null,this.#Ki(),this.#C()}#vi=e=>{if(this.#p=null,!this.#k||this.#ae)return;this.#tr(e);const t=this.#re;if(this.#v)this.#P||this.#R==="main"?this.#$s():this.#Gs();else{if(this.#l.flush(e),!this.#H(t))return;this.#R==="main"&&this.#sr(this.#X,e)}this.#H(t)&&(this.#p=this.#Je(this.#vi))};#tr(e){const t=e-this.#W,i=this.#M;this.#W=e,this.#M=t;const s=Math.max(1,Math.round(t/this.#c)),r=this.#X+s*this.#c,h=e-r;if(this.#X===0||t<=0||t>z||Math.abs(h)>this.#c/4){t>=1&&t<=z&&Math.abs(t-i)<=t/4&&(this.#c=t),this.#X=e,Number.isNaN(this.#ne)&&(this.#ie=!1);return}this.#c+=h/s*vt,this.#X=r+h*bt}#hs(){const e=this.#P;if(e)return{frames:e,origin:performance.timeOrigin};const t=this.#as();return t===null?{frames:St,origin:performance.timeOrigin}:{frames:t,origin:t.performance.timeOrigin}}#Je(e){const{frames:t,origin:i}=this.#hs(),s=t.requestAnimationFrame(r=>e(this.#Qe(r,i)));return{frames:t,handle:s}}#os(){return this.#as()??wt}#as(){return this.#i.ownerDocument?.defaultView??this.#e.ownerDocument?.defaultView??null}#Xt(e){e?.frames.cancelAnimationFrame(e.handle)}#bi(){if(this.#P)return;this.#ir(),this.#F&&this.#Vi(this.#F.hidden);const{frames:e}=this.#hs(),t=this.#p!==null&&this.#p.frames!==e,i=this.#d!==null&&this.#d.frames!==e;!t&&!i||(this.#W=0,t&&(this.#Xt(this.#p),this.#p=this.#Je(this.#vi)),i&&(this.#Xt(this.#d),this.#d=this.#Je(this.#gi)))}#ir(){const e=this.#P?null:this.#i.ownerDocument??null;e!==this.#F&&(this.#F?.removeEventListener("visibilitychange",this.#xi),this.#F=e,e?.addEventListener("visibilitychange",this.#xi),this.#w?.disconnect(),e&&this.#w?.observe(e,{childList:!0,subtree:!0}))}#xi=()=>{this.#te||this.#bi()};#$t(){this.#P||this.#v||this.#d!==null||!this.#l.captureDriven||!this.#k||this.#ae||(this.#d=this.#Je(this.#gi))}#Ti(){this.#Xt(this.#d),this.#d=null}#gi=e=>{if(this.#d=null,!this.#k||this.#ae)return;const t=this.#re;this.#l.flush(e),this.#H(t)&&this.#l.captureDriven&&(this.#d=this.#Je(this.#gi))};#sr(e,t){const i=this.#c/2,s=u=>{const f=u.at-e;return f<=i-V?!0:f>i+V?!1:this.#he>0};for(;this.#r[1]&&s(this.#r[1]);)this.#_.late++,this.#r.shift();const r=this.#r[0];if(!r||!s(r))return;this.#r.shift(),this.#he=r.at-e;const h=performance.now(),o=this.#Lt(!0);this.#Fi(r.slot),this.#ge(o),this.#Be+=performance.now()-h,this.#Ae++,this.#oe&&this.#rr(r,t),this.#J=t}#rr(e,t){const i=this.#J===0?0:t-this.#J,s=i/this.#c,r=e.cadence==="film"?`phase ${e.phase}`:e.cadence==="field"?`field ${e.phase}`:"frame",h=e.phase===0?"duplicate":`phase ${$}`,o=e.droppedBefore>0?`, ${h} dropped before it`+(e.droppedBefore>1?` (${e.droppedBefore})`:""):"";console.log(`yadif: +${i.toFixed(2)} ms (${s.toFixed(2)} refreshes) ${e.cadence} ${r}, due ${(e.at-t).toFixed(2)} ms${o}`)}#Fi(e){const t=this.#a[e];t&&this.#Ri(t.texture)}#nr(){this.#ls();const e=this.#o[this.#y];e&&this.#Ri(e,!0),this.#S=0}#Fe(e){if(this.#P){this.#P.onVisibility(e);return}this.#i.style.visibility=e?"visible":"hidden"}#Ri(e,t=!1,i=!0){this.#us(e,t,null),this.#f={kind:"texture",texture:e,flip:t},this.#Fe(!0),i&&this.#Ce++}#us(e,t,i){const s=this.#s;s.bindFramebuffer(s.FRAMEBUFFER,i),s.useProgram(this.#x),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,e),s.uniform1i(this.#T,0),s.uniform1i(this.#D,t?1:0),s.viewport(0,0,this.#$,this.#Z),s.drawArrays(s.TRIANGLES,0,3)}#hr(e,t){let i=0;return this.#nt!==0&&!t&&(i=Math.max(0,e-this.#nt-1),this.#_.missed+=i),this.#nt=e,i}#yi(e){e-this.#ht<=ae||(this.#Ft=e,this.#ue=0,this.#_e=0,this.#Ae=0,this.#Be=0,this.#xe=0,this.#Ce=0,this.#ot=0,this.#Xe=0,this.#at=0,this.#$e=0)}#_i(e){const t=e-this.#Ft;if(t<ae)return;const i=!this.#v&&this.#bt()&&(this.#I||this.#Y)?this.#Ae:this.#ue,s=this.#ue?(this.#_e+this.#Be)/this.#ue:0;let r;this.#Oe!=null&&(r=0,this.#Xe!==0&&(r+=this.#ot/1e6/this.#Xe),this.#$e!==0&&(r+=this.#at/1e6/this.#$e/2));const h={...this.#_,avDifference:this.#de,dropped:this.#e.getVideoPlaybackQuality?.().droppedVideoFrames??0,fps:i*1e3/t,frameMs:s,maxQueuedFields:this.#xe,outputFps:this.#Ce*1e3/t,gpuMs:r,film:this.#Y,oneInstant:this.#Yt,filmError:this.#Se};this.dispatchEvent(new CustomEvent("stats",{detail:h})),this.#Vt?.(h),this.#Ft=e,this.#ue=0,this.#_e=0,this.#Ae=0,this.#Be=0,this.#xe=0,this.#Ce=0,this.#ot=0,this.#Xe=0,this.#at=0,this.#$e=0}#ls(){const e=this.#s;this.#y=(this.#y+1)%g;const t=this.#A,i=this.#o[this.#y];t!==null&&this.#b!==null&&i!==void 0?(this.#o[this.#y]=this.#b.adopt(t,i),this.#A=null):(e.bindTexture(e.TEXTURE_2D,i??null),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.#Le)),this.#S=Math.min(this.#S+1,g)}#Re(e,t,i,s=!0){if(this.#S===0||this.#ae)return;s&&(this.#S===g&&!e?this.#_.filtered++:this.#_.degraded++);const r=this.#s,{prev:h,cur:o,next:u}=this.#Ai(e);r.bindFramebuffer(r.FRAMEBUFFER,i),r.useProgram(this.#u);for(const[p,v]of[h,o,u].entries())r.activeTexture(r.TEXTURE0+p),r.bindTexture(r.TEXTURE_2D,this.#o[v]??null);r.uniform1i(this.#h.prev,0),r.uniform1i(this.#h.cur,1),r.uniform1i(this.#h.next,2);const f=this.#G?this.#n?.texture??null:null,a=this.#G?this.#n?.combTexture??null:null,d=f!==null&&a!==null;f!==null&&a!==null&&(r.activeTexture(r.TEXTURE0+3),r.bindTexture(r.TEXTURE_2D,f),r.uniform1i(this.#h.fieldMetrics,3),r.activeTexture(r.TEXTURE0+4),r.bindTexture(r.TEXTURE_2D,a),r.uniform1i(this.#h.comb,4));const m=this.#jt?this.#n?.combAheadTexture??null:null,l=d&&!e;r.activeTexture(r.TEXTURE0+5),r.bindTexture(r.TEXTURE_2D,m),r.uniform1i(this.#h.combAhead,5),r.activeTexture(r.TEXTURE0),r.uniform2i(this.#h.size,this.#$,this.#Z);const c=this.#Pt?0:1;r.uniform1i(this.#h.parity,t?1-c:c),r.uniform1i(this.#h.tff,this.#Pt?1:0),r.uniform1i(this.#h.second,t?1:0),r.uniform1i(this.#h.spatialCheck,this.#ve?1:0),r.uniform1i(this.#h.debug,this.#oe?1:0),r.uniform1i(this.#h.film,d?1:0),r.uniform1i(this.#h.match,l&&this.#Ne&&(!t||m!==null)?1:0),r.uniform1i(this.#h.instant,l&&this.#yt?1:0),r.uniform1i(this.#h.phase,this.#z.phase),r.viewport(0,0,this.#$,this.#Z),r.drawArrays(r.TRIANGLES,0,3),this.#oe&&d&&this.#As(this.#Si,0,90),i===null&&(this.#f={kind:"yadif",flush:e,second:t},this.#Fe(!0),s&&this.#Ce++)}#Ai(e){const t=i=>(this.#y+g-i)%g;return this.#S===1?{prev:this.#y,cur:this.#y,next:this.#y}:e?{prev:t(1),cur:this.#y,next:this.#y}:this.#S===2?{prev:t(1),cur:t(1),next:this.#y}:{prev:t(2),cur:t(1),next:this.#y}}#Ze(){if(this.#bi(),!this.#K)return;const e=this.#e,t=this.#v?this.#mt:e.videoWidth,i=this.#v?this.#pt:e.videoHeight;if(t===0||i===0)return;const s=Math.min(e.offsetWidth/t,e.offsetHeight/i),r=t*s,h=i*s;this.#i.style.left=`${e.offsetLeft+(e.offsetWidth-r)/2}px`,this.#i.style.top=`${e.offsetTop+(e.offsetHeight-h)/2}px`,this.#i.style.width=`${r}px`,this.#i.style.height=`${h}px`}#Ni(e,t){const i=this.#s;this.#t.width=e,this.#t.height=t,this.#$=e,this.#Z=t,this.#S=0,this.#V=0,this.#f=null,this.#C(),this.#Ze();for(const s of this.#o)i.deleteTexture(s);this.#o=[];for(let s=0;s<g;s++){const r=i.createTexture();i.bindTexture(i.TEXTURE_2D,r),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,e,t,0,i.RGBA,i.UNSIGNED_BYTE,null),this.#o.push(r)}this.#xt(),(this.#I||this.#G||this.#v)&&this.#cs(),this.#ct?.resize(e,t),this.#n?.resize(e,t),this.#Ye()}#cs(){const e=this.#s;if(!(this.#a.length===_||this.#$===0)){this.#xt();for(let t=0;t<_;t++){const i=e.createTexture();e.bindTexture(e.TEXTURE_2D,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,this.#$,this.#Z,0,e.RGBA,e.UNSIGNED_BYTE,null);const s=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i,0);const r=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),!r){e.deleteFramebuffer(s),e.deleteTexture(i),this.#xt();return}this.#a.push({texture:i,framebuffer:s})}this.#m=_-1}}#xt(){const e=this.#s,t=this.#f?.kind==="texture"?this.#f.texture:null;this.#a.some(i=>i.texture===t)&&(this.#f=null),this.#ii=null;for(const{texture:i,framebuffer:s}of this.#a)e.deleteFramebuffer(s),e.deleteTexture(i);this.#a=[],this.#C()}#or(){if(this.#K)return;const e=this.#e.parentElement;if(!e)return;const t=document.createElement("div");t.style.cssText="position:relative;display:inline-block;line-height:0;max-width:100%",e.insertBefore(t,this.#e),t.appendChild(this.#e),t.appendChild(this.#i),this.#K=t,this.#ee?.observe(this.#e),this.#Ze()}#ar(){if(this.#P)return;const e=this.#K;this.#K=null,this.#ee?.disconnect(),this.#i.remove(),e?.parentElement&&(e.parentElement.insertBefore(this.#e,e),e.remove())}#fs=()=>this.#Ze();#De(e){return!this.#E||this.#R==="main"?!1:(this.#E.postMessage({type:"event",name:e,video:this.#je()}),!0)}#ds=()=>{if(this.#v){this.#j.hold(),this.#De("emptied");return}if(this.#De("emptied")){this.#me(),this.#Fe(!1);return}this.#S=0,this.#et=0,this.#zt=0,this.#C(),this.#Q(),this.#V=0,this.#L=0,this.#ms(),this.#f=null,this.#Fe(!1)};#ms(){this.#_={filtered:0,missed:0,degraded:0,discontinuities:0,resynced:0,late:0,queueResetted:0,matched:0},this.#hi=0,this.#oi=0,this.#_t.fill(0),this.#At=0,this.#nt=0,this.#Ft=0,this.#ht=0,this.#ue=0,this.#_e=0,this.#Ae=0,this.#Be=0,this.#xe=0,this.#Ce=0,this.#C(),this.#ot=0,this.#Xe=0,this.#at=0,this.#$e=0}#ps=()=>{if(this.#v){this.#j.hold(),this.#De("seeking");return}if(this.#De("seeking")){this.#me();return}this.#tt=!1};#ye=e=>{if(this.#v){this.#j.hold(),e.type==="ratechange"&&this.#ie&&this.#e.playbackRate>0&&(this.#ne=this.#He),this.#De(e.type);return}if(e.type==="ratechange"&&(this.#l.captureDriven?this.#$t():this.#Ti()),(e.type==="pause"||e.type==="ended"||e.type==="seeked"||e.type==="ratechange")&&this.#De(e.type)){this.#me();return}if(e.type==="seeked"){const i=this.#tt;if(this.#tt=!1,i)return;this.#S=0,this.#C(),this.#Q(),this.#f=null,this.#Fe(!1);return}const t=e.type==="ratechange";if(t&&(this.#L=0,this.#et=this.#e.currentTime),this.#C(),this.#k&&this.#S>0){const i=this.#ns(),s=i===null?void 0:this.#a[i];i!==null&&s?(this.#m=i,this.#Re(!0,!1,s.framebuffer),this.#Fi(i)):this.#Re(!0,!1,null)}t&&(this.#S=0,this.#nt=0,this.#Q())};#Es=()=>{this.#v&&(this.#j.hold(),this.#De("waiting"))};#vs=e=>{e.preventDefault(),!(!this.#P&&this.#R==="active")&&(this.#ae=!0,this.#Dt("the deinterlacer WebGL context was lost"))}}function Pt(n,e,t,i,s,r,h){return new Mt(n,t,{canvas:e,onFailure:i,onVisibility:s,requestAnimationFrame:r,cancelAnimationFrame:h})}function ve(n,e){const t=n.createProgram(),i=be(n,n.VERTEX_SHADER,dt),s=be(n,n.FRAGMENT_SHADER,e);if(n.attachShader(t,i),n.attachShader(t,s),n.linkProgram(t),n.deleteShader(i),n.deleteShader(s),!n.getProgramParameter(t,n.LINK_STATUS)){const r=n.getProgramInfoLog(t);throw n.deleteProgram(t),new Error(`the deinterlacer failed to link: ${r??"no reason given"}`)}return t}function be(n,e,t){const i=n.createShader(e);if(!i)throw new Error("the deinterlacer could not create a shader");if(n.shaderSource(i,t),n.compileShader(i),!n.getShaderParameter(i,n.COMPILE_STATUS)){const s=n.getShaderInfoLog(i);throw n.deleteShader(i),new Error(`the deinterlacer failed to compile: ${s??"no reason given"}`)}return i}const L=self;class Dt extends EventTarget{currentTime=0;playbackRate=1;seeking=!1;paused=!0;ended=!1;readyState=0;videoWidth=0;videoHeight=0;parentElement=null;offsetWidth=0;offsetHeight=0;offsetLeft=0;offsetTop=0;#t=[];update(e){this.currentTime=e.currentTime,this.playbackRate=e.playbackRate,this.seeking=e.seeking,this.paused=e.paused,this.ended=e.ended,this.readyState=e.readyState,this.videoWidth=e.videoWidth,this.videoHeight=e.videoHeight,this.#t=e.buffered}get buffered(){return{length:this.#t.length,start:e=>{const t=this.#t[e];if(!t)throw new DOMException("Invalid range index","IndexSizeError");return t.start},end:e=>{const t=this.#t[e];if(!t)throw new DOMException("Invalid range index","IndexSizeError");return t.end}}}getVideoPlaybackQuality(){return{creationTime:performance.now(),droppedVideoFrames:0,totalVideoFrames:0,corruptedVideoFrames:0}}requestVideoFrameCallback(){return 0}cancelVideoFrameCallback(){}}let R=null,b=null,H=!1;const Q=new Map;function Ct(n){return L.requestAnimationFrame(n)}function It(n){L.cancelAnimationFrame(n)}function A(n,e=[]){L.postMessage(n,e)}function kt(n,e,t){n.doubleRate=e.doubleRate,n.spatialCheck=e.spatialCheck,(n.film!==e.film||t==="film")&&(n.film=e.film),n.debug=e.debug}L.onmessage=n=>{const e=n.data;try{if(e.type==="initialize"){if(typeof L.requestAnimationFrame!="function")throw new Error("requestAnimationFrame is unavailable in this Worker");R=new Dt,R.update(e.video),b=Pt(R,e.canvas,e.options,r=>{H||A({type:"failed",message:r})},r=>A({type:"visibility",visible:r}),Ct,It);const t=b;t.decodedVideo.onrelease=r=>{const h=Q.get(r);Q.delete(r),h!==void 0&&!H&&A({type:"release",id:h,data:r},[r])};let i=0;b.addEventListener("failure",()=>i++),b.addEventListener("stats",r=>{const{dropped:h,...o}=r.detail;A({type:"stats",stats:o,filmFailure:i})}),b.scan=e.scan,b.videoTimeline=e.videoTimeline,b.enabled=e.enabled;let s=!1;t.decodedVideo.onrendererstatus=()=>{s||t.decodedVideo.rendererStatus().state!=="prepared"||(s=!0,H||A({type:"ready"}))};return}if(!R||!b)return;switch(e.type){case"frame":R.update(e.video);try{b.ingestExternalFrame(performance.now(),e.metadata,e.frame)}finally{e.frame.close(),A({type:"consumed",id:e.id})}break;case"settings":kt(b,e.options,e.retryFilm);break;case"scan":b.scan=e.scan;break;case"timeline":b.videoTimeline=e.videoTimeline;break;case"enabled":b.enabled=e.enabled;break;case"running":e.running?b.start():b.stop();break;case"picture":Q.set(e.picture.data,e.id),b.decodedVideo.push(e.picture);break;case"pictures":e.action==="reset"?b.decodedVideo.reset():b.decodedVideo.finish();break;case"start":R.update(e.video),b.observeStart(e.media,e.at,e.timeOrigin);break;case"clock":R.update(e.video),b.observeMediaClock(e.at,e.timeOrigin);break;case"pageVisibility":R.update(e.video),b.observePageVisibility(e.hidden,e.at,e.timeOrigin);break;case"event":R.update(e.video),R.dispatchEvent(new Event(e.name));break;case"capture":R.videoWidth=e.width,R.videoHeight=e.height,b.capture().then(t=>A({type:"capture",id:e.id,image:t},[t])).catch(()=>A({type:"capture",id:e.id,image:null}));break;case"destroy":H=!0,b.destroy(),b=null,R=null,L.close();break}}catch(t){const i=t instanceof Error?t.message:String(t);A({type:"failed",message:i})}}})();
//# sourceMappingURL=worker-DHIvZgJh.js.map
