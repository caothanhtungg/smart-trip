"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const MAX_DPR = 2;
const LAYERS = 84;
const TWIST = 1.25;
const DRAG = 0.18;

const VERT_SRC = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }
`;

const FIELD_SRC = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uC1;
uniform vec3 uC2;
uniform float uSize;
uniform float uAngle;
uniform vec2 uMouse;
uniform float uOn;
uniform float uReach;
uniform vec2 uVel;
out vec4 o;

const float LAYERS = ${LAYERS.toFixed(1)};
const float TWIST = ${TWIST.toFixed(3)};
const float DRAG = ${DRAG.toFixed(3)};
const float GAIN = 0.62;
const vec2 CENTRE = vec2(-0.62, 0.24);
const float TILT = 0.6;
const float ZOOM = 1.05;
const float THETA = 2.13;
const float SHEAR = 0.963;
const float SHRINK = 0.953;
const vec2 WARP_FREQ = vec2(0.42, 2.4);
const vec2 WARP_AMP = vec2(0.13, 0.027);
const vec2 ASPECT = vec2(2.1, 0.17);
const float OFFSET = 0.36;
const float GLOW = 0.0021;
const float SOFT = 0.0019;
const float FALLOFF = 0.37;
const float PHASE = 12.0;
const float CYCLE = 0.16;
const float HUE_TRAVEL = 2.0;

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

void main() {
  vec2 R = uRes;
  vec2 pos = (gl_FragCoord.xy - 0.5 * R) / R.y;

  vec2 d = pos - uMouse;
  float w = uOn * exp(-dot(d, d) / (uReach * uReach));
  if (w > 1e-4) {
    pos = uMouse + rot(w * TWIST) * d * (1.0 - 0.3 * min(w, 1.0)) - uVel * min(w, 1.0) * DRAG;
  }

  pos = rot(uAngle) * pos / uSize;
  float t = uTime * 0.49 + PHASE;
  float breath = (-sin(uTime * 0.735) + sin(uTime * 0.49 + 1.0)) * 0.25 + 0.5;
  vec2 u = rot(TILT) * ((pos - CENTRE) * (ZOOM - breath * 0.085));
  mat2 fold = mat2(cos(THETA), sin(THETA), -SHEAR, cos(THETA));

  vec3 col = vec3(0.0);
  for (float i = 1.0; i <= LAYERS; i += 1.0) {
    u.x -= sin(u.y * WARP_FREQ.x + t + i * 0.007) * WARP_AMP.x;
    u.y -= sin(u.x * WARP_FREQ.y - t + i * 0.02) * WARP_AMP.y;
    u = fold * u * SHRINK;
    vec2 q = (u - vec2(OFFSET + breath * 0.1, 0.0)) * ASPECT;
    float g = GLOW / (dot(q, q) + SOFT) * (0.25 + breath * 0.4);
    float r = length(u);
    float k = sin(i * CYCLE + t * 1.2 + r * HUE_TRAVEL) * 0.5 + 0.5;
    col += g * mix(uC1, uC2, k) * (0.62 + 0.5 * k) * exp2(-r * FALLOFF);
  }
  vec3 x = max(col * GAIN, 0.0);
  col = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.85, 0.92, 0.98));
  col *= 1.0 - smoothstep(0.5, 1.6, length(pos)) * 0.07;
  o = vec4(col, 1.0);
}
`;

const FINISH_SRC = `#version 300 es
precision highp float;
uniform sampler2D uField;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBg;
uniform float uPaper;
out vec4 o;

float ign(vec2 p, float f) {
  p += 5.588238 * mod(f, 64.0);
  return fract(52.9829189 * fract(0.06711056 * p.x + 0.00583715 * p.y));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec3 L = max(texture(uField, frag / uRes).rgb, 0.0);
  vec3 dark = uBg + L * (1.0 - uBg);
  float strength = clamp(max(L.r, max(L.g, L.b)), 0.0, 1.0);
  vec3 paper = uBg * (1.0 - strength) + L * 0.96;
  vec3 col = mix(dark, paper, uPaper);
  col += (ign(frag, floor(uTime * 24.0)) - 0.5) / 255.0;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

type RGB = [number, number, number];

const DEFAULTS = {
  background: "#0A0F1D",
  color1: "#38BDF8",
  color2: "#52B69A",
};

const colorCache = new Map<string, RGB | null>();

function parseColor(input: string | undefined): RGB | null {
  if (!input) return null;
  const key = String(input);
  if (colorCache.has(key)) return colorCache.get(key) ?? null;

  let s = key.trim();
  const varMatch = s.match(/^var\(\s*--[^,]+,\s*(.+)\)$/);
  if (varMatch) s = varMatch[1].trim();

  let out: RGB | null = null;
  if (s.charAt(0) === "#") {
    let hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        out = [r / 255, g / 255, b / 255];
      }
    }
  } else {
    const fnMatch = s.match(/^(rgba?|hsla?)\(([^)]*)\)/i);
    if (fnMatch) {
      const parts = fnMatch[2].split(/[\s,/]+/).filter(Boolean);
      const numAt = (i: number) => parseFloat(parts[i]);
      if (parts.length >= 3 && [0, 1, 2].every((i) => Number.isFinite(numAt(i)))) {
        if (fnMatch[1].toLowerCase().startsWith("rgb")) {
          const ch = (i: number) => (parts[i].endsWith("%") ? numAt(i) / 100 : numAt(i) / 255);
          out = [ch(0), ch(1), ch(2)];
        } else {
          const hh = (((numAt(0) % 360) + 360) % 360) / 360;
          const ss = numAt(1) / 100;
          const ll = numAt(2) / 100;
          const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
          const p = 2 * ll - q;
          const hue = (t: number) => {
            const wrapped = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
            if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped;
            if (wrapped < 1 / 2) return q;
            if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6;
            return p;
          };
          out = [hue(hh + 1 / 3), hue(hh), hue(hh - 1 / 3)];
        }
        out = out.map((c) => Math.min(1, Math.max(0, c))) as RGB;
      }
    }
  }

  colorCache.set(key, out);
  return out;
}

function resolveColor(input: string | undefined, fallback: string): RGB {
  return parseColor(input) ?? (parseColor(fallback) as RGB);
}

function safeNum(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function clampN(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(gl: WebGL2RenderingContext, fragSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function getUniformLocations(gl: WebGL2RenderingContext, prog: WebGLProgram, names: string[]) {
  const out: Record<string, WebGLUniformLocation | null> = {};
  for (const name of names) {
    out[name] = gl.getUniformLocation(prog, name);
  }
  return out;
}

function createFieldTarget(gl: WebGL2RenderingContext) {
  const fbo = gl.createFramebuffer();
  let tex: WebGLTexture | null = null;
  let w = 0;
  let h = 0;
  let half = Boolean(gl.getExtension("EXT_color_buffer_float"));

  return {
    fbo,
    texture: () => tex,
    width: () => w,
    height: () => h,
    resize(nw: number, nh: number) {
      if (nw === w && nh === h && tex) return;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (tex) gl.deleteTexture(tex);
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          half ? gl.RGBA16F : gl.RGBA8,
          nw,
          nh,
          0,
          gl.RGBA,
          half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null
        );
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (ok || !half) break;
        half = false;
      }
      w = nw;
      h = nh;
    },
    dispose() {
      if (tex) gl.deleteTexture(tex);
      gl.deleteFramebuffer(fbo);
    },
  };
}

function trackPointer(root: HTMLElement) {
  const p = { tx: 0, ty: 0, inside: false };
  const read = (e: PointerEvent) => {
    const r = root.getBoundingClientRect();
    const sx = (root.offsetWidth || r.width || 1) / (r.width || 1);
    const sy = (root.offsetHeight || r.height || 1) / (r.height || 1);
    p.tx = (e.clientX - r.left) * sx;
    p.ty = (e.clientY - r.top) * sy;
    p.inside =
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom;
  };
  const out = (e: PointerEvent) => {
    if (!e.relatedTarget) p.inside = false;
  };
  window.addEventListener("pointermove", read, { passive: true });
  window.addEventListener("pointerdown", read, { passive: true });
  document.addEventListener("pointerout", out);
  return {
    p,
    dispose() {
      window.removeEventListener("pointermove", read);
      window.removeEventListener("pointerdown", read);
      document.removeEventListener("pointerout", out);
    },
  };
}

export interface RibbonGlowProps {
  className?: string;
  style?: React.CSSProperties;
  background?: string;
  color1?: string;
  color2?: string;
  /** Playback rate multiplier scale: 0 freezes at stillTime, 50 is baseline speed. */
  speed?: number;
  /** Ribbon zoom percentage (50–200). */
  size?: number;
  /** Field orientation angle in degrees (-180..180). */
  angle?: number;
  /** Pointer swirl intensity percentage (0–200). */
  hover?: number;
  /** Pointer influence radius in CSS pixels (10–800). */
  reach?: number;
  /** Time position (seconds) used when rendered statically (speed === 0). */
  stillTime?: number;
}

/**
 * Interactive WebGL2 ribbon shader background adapted cleanly for Next.js SSR,
 * mobile viewports, Light/Dark themes, tab visibility pausing, and reduced motion.
 */
export function RibbonGlow({
  className,
  style,
  background = DEFAULTS.background,
  color1 = DEFAULTS.color1,
  color2 = DEFAULTS.color2,
  speed = 36,
  size = 115,
  angle = -155,
  hover = 70,
  reach = 260,
  stillTime = 4.2,
}: RibbonGlowProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const redrawRef = React.useRef<(() => void) | null>(null);

  const normalizedConfig = React.useMemo(
    () => ({
      background,
      color1,
      color2,
      speed: clampN(safeNum(speed, 36), 0, 100) / 50,
      size: clampN(safeNum(size, 115), 50, 200) / 100,
      angle: (clampN(safeNum(angle, -155), -180, 180) * Math.PI) / 180,
      hover: clampN(safeNum(hover, 70), 0, 200) / 100,
      reach: clampN(safeNum(reach, 260), 10, 800),
      stillTime: safeNum(stillTime, 4.2),
    }),
    [background, color1, color2, speed, size, angle, hover, reach, stillTime]
  );

  const vRef = React.useRef(normalizedConfig);

  React.useEffect(() => {
    vRef.current = normalizedConfig;
    redrawRef.current?.();
  }, [normalizedConfig]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;

    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    if (!gl) return;

    const field = linkProgram(gl, FIELD_SRC);
    const finish = linkProgram(gl, FINISH_SRC);
    if (!field || !finish) {
      if (field) gl.deleteProgram(field);
      if (finish) gl.deleteProgram(finish);
      return;
    }

    const uf = getUniformLocations(gl, field, [
      "uRes",
      "uTime",
      "uC1",
      "uC2",
      "uSize",
      "uAngle",
      "uMouse",
      "uOn",
      "uReach",
      "uVel",
    ]);
    const un = getUniformLocations(gl, finish, ["uField", "uRes", "uTime", "uBg", "uPaper"]);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const target = createFieldTarget(gl);
    const pointer = trackPointer(root);
    const ptr = pointer.p;

    let mx = 0;
    let my = 0;
    let vx = 0;
    let vy = 0;
    let on = 0;
    let raf = 0;
    let last = -1;
    let clock = vRef.current.stillTime;
    let isVisible = true;
    let contextLost = false;

    const drawFrame = (now: number, scheduleNext: boolean) => {
      if (contextLost || gl.isContextLost()) return;
      const v = vRef.current;
      const dt = last < 0 ? 0 : clampN((now - last) / 1000, 0, 0.05);
      last = now;

      if (v.speed === 0 && v.hover === 0) {
        clock = v.stillTime;
      } else {
        clock = (clock + dt * v.speed) % 3600;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const cw = canvas.clientWidth || root.clientWidth || 375;
      const ch = canvas.clientHeight || root.clientHeight || 600;
      const bw = Math.max(1, Math.round(cw * dpr));
      const bh = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      target.resize(Math.max(1, Math.round(bw / 2)), Math.max(1, Math.round(bh / 2)));

      const present = ptr.inside ? 1 : 0;
      if (present && on < 0.02) {
        mx = ptr.tx;
        my = ptr.ty;
      }
      on += (present - on) * (1 - Math.exp(-dt * 5));
      const k = 1 - Math.exp(-dt * 16);
      const nx = mx + (ptr.tx - mx) * k;
      const ny = my + (ptr.ty - my) * k;
      if (dt > 0) {
        const kv = 1 - Math.exp(-dt * 8);
        vx += ((nx - mx) / dt - vx) * kv;
        vy += ((ny - my) / dt - vy) * kv;
      }
      mx = nx;
      my = ny;
      const vLen = Math.hypot(vx, vy) / ch;
      const vCap = vLen > 3 ? 3 / vLen : 1;

      const c1 = resolveColor(v.color1, DEFAULTS.color1);
      const c2 = resolveColor(v.color2, DEFAULTS.color2);
      const bg = resolveColor(v.background, DEFAULTS.background);
      const bgLum = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];

      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.width(), target.height());
      gl.useProgram(field);
      gl.uniform2f(uf.uRes, target.width(), target.height());
      gl.uniform1f(uf.uTime, clock);
      gl.uniform3f(uf.uC1, c1[0], c1[1], c1[2]);
      gl.uniform3f(uf.uC2, c2[0], c2[1], c2[2]);
      gl.uniform1f(uf.uSize, v.size);
      gl.uniform1f(uf.uAngle, v.angle);
      gl.uniform2f(uf.uMouse, (mx - cw / 2) / ch, (ch / 2 - my) / ch);
      gl.uniform1f(uf.uOn, on * v.hover);
      gl.uniform1f(uf.uReach, v.reach / ch);
      gl.uniform2f(uf.uVel, (vx / ch) * vCap, (-vy / ch) * vCap);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, bw, bh);
      gl.useProgram(finish);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, target.texture());
      gl.uniform1i(un.uField, 0);
      gl.uniform2f(un.uRes, bw, bh);
      gl.uniform1f(un.uTime, clock);
      gl.uniform3f(un.uBg, bg[0], bg[1], bg[2]);
      gl.uniform1f(un.uPaper, clampN((bgLum - 0.35) / 0.3, 0, 1));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Stop animation loop when reduced-motion / paused (keeps crisp static frame painted).
      const isStatic = v.speed === 0 && v.hover === 0;
      if (scheduleNext && isVisible && !document.hidden && !isStatic) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    const loop = (now: number) => {
      drawFrame(now, true);
    };

    const startOrStopLoop = () => {
      const v = vRef.current;
      const shouldRun = isVisible && !document.hidden && !(v.speed === 0 && v.hover === 0);
      if (shouldRun && raf === 0) {
        last = -1;
        raf = requestAnimationFrame(loop);
      } else if (!shouldRun && raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
        drawFrame(performance.now(), false);
      } else if (!shouldRun) {
        drawFrame(performance.now(), false);
      }
    };

    redrawRef.current = startOrStopLoop;

    const handleVisibility = () => {
      startOrStopLoop();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    let observer: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          startOrStopLoop();
        },
        { threshold: 0.01 }
      );
      observer.observe(root);
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    startOrStopLoop();

    return () => {
      redrawRef.current = null;
      if (raf !== 0) cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      pointer.dispose();
      target.dispose();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(field);
      gl.deleteProgram(finish);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className={cn("relative overflow-hidden w-full h-full", className)}
      style={{ background, ...style }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />
    </div>
  );
}

export default RibbonGlow;
