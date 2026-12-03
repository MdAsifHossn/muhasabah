"use client";

import { useEffect, useRef, useState } from "react";

import { SHADERS, type ShaderSceneId } from "@/lib/shaders";

const MAX_PIXELS = 900_000;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** "#rrggbb" / "rgb(...)" from a CSS colour → 0..1 triple (resolved through the browser so color-mix() works). */
function readColour(probe: HTMLElement, cssVar: string, fallback: [number, number, number]): [number, number, number] {
  try {
    probe.style.color = `var(${cssVar})`;
    const value = getComputedStyle(probe).color;
    const match = value.match(/[\d.]+/g);
    if (match && match.length >= 3) return [Number(match[0]) / 255, Number(match[1]) / 255, Number(match[2]) / 255];
  } catch {
    /* use fallback */
  }
  return fallback;
}

/**
 * Full-bleed WebGL background. If anything goes wrong (no WebGL, compile error, context lost) it quietly leaves the
 * theme gradient in place — the page never breaks. Pauses when off-screen or the tab is hidden; resolution adapts.
 */
export function GlScene({ id }: { id: ShaderSceneId }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, SHADERS.vertex);
    const fs = compile(gl, gl.FRAGMENT_SHADER, SHADERS[id]);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uPrimary = gl.getUniformLocation(program, "uPrimary");
    const uGold = gl.getUniformLocation(program, "uGold");

    const probe = document.createElement("span");
    probe.style.display = "none";
    wrap.appendChild(probe);
    const setColours = () => {
      const p = readColour(probe, "--primary", [0.1, 0.5, 0.4]);
      const g = readColour(probe, "--gold", [0.85, 0.65, 0.25]);
      gl.uniform3f(uPrimary, p[0], p[1], p[2]);
      gl.uniform3f(uGold, g[0], g[1], g[2]);
    };
    setColours();
    const themeObserver = new MutationObserver(setColours);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scale = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      let w = rect.width * scale;
      let h = rect.height * scale;
      const px = w * h;
      if (px > MAX_PIXELS) {
        const k = Math.sqrt(MAX_PIXELS / px);
        w *= k;
        h *= k;
      }
      width = Math.max(2, Math.round(w));
      height = Math.max(2, Math.round(h));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uRes, width, height);
    };
    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      draw(lastT);
    });
    resizeObserver.observe(wrap);

    const target = { x: 0, y: 0 };
    const mouse = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth - 0.5) * 2;
      target.y = (0.5 - event.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let lastT = 0;
    let visible = true;
    let running = false;
    let slow = 0;
    let prev = 0;
    const startedAt = performance.now();

    function draw(t: number) {
      lastT = t;
      mouse.x += (target.x - mouse.x) * 0.04;
      mouse.y += (target.y - mouse.y) * 0.04;
      gl!.uniform1f(uTime, t);
      gl!.uniform2f(uMouse, mouse.x, mouse.y);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }

    function frame(now: number) {
      raf = 0;
      if (!running) return;
      const t = (now - startedAt) / 1000;
      if (prev) {
        const dt = now - prev;
        if (dt > 38) slow += 1;
        else slow = Math.max(0, slow - 1);
        if (slow > 24 && scale > 0.6) {
          scale *= 0.8;
          slow = 0;
          resize();
        }
      }
      prev = now;
      draw(t);
      raf = requestAnimationFrame(frame);
    }

    const sync = () => {
      const should = visible && !document.hidden && !reduced;
      if (should && !running) {
        running = true;
        prev = 0;
        raf = requestAnimationFrame(frame);
      } else if (!should && running) {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        sync();
      },
      { threshold: 0 },
    );
    io.observe(wrap);
    document.addEventListener("visibilitychange", sync);

    const onLost = (event: Event) => {
      event.preventDefault();
      running = false;
      setReady(false);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    draw(reduced ? 12 : 0);
    // Self-check: a frame that is blank/white (driver quirk, bad uniform) must never cover the hero. Show it only if sane.
    let sane = gl.getError() === gl.NO_ERROR;
    if (sane) {
      const px = new Uint8Array(4);
      let total = 0;
      for (const [fx, fy] of [[0.2, 0.2], [0.5, 0.5], [0.8, 0.3], [0.3, 0.8], [0.7, 0.7]]) {
        gl.readPixels(Math.floor(width * fx), Math.floor(height * fy), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        total += (px[0] + px[1] + px[2]) / 765;
      }
      const mean = total / 5;
      sane = Number.isFinite(mean) && mean < 0.8;
    }
    if (!sane) {
      themeObserver.disconnect();
      resizeObserver.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", sync);
      probe.remove();
      return;
    }
    setReady(true);
    sync();

    return () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("webglcontextlost", onLost);
      probe.remove();
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [id]);

  return (
    <div ref={wrapRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className={"h-full w-full transition-opacity duration-1000 " + (ready ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
