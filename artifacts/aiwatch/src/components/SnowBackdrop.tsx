import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useTheme } from "@/contexts/ThemeContext";
import { isFestiveSeason } from "@/lib/festiveSeason";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number; // px per second
  sway: number; // px either side of x
  phase: number;
  alpha: number;
}

const AREA_PER_FLAKE = 7000; // px² of viewport per flake
const MAX_FLAKES = 220;
const SPRITE_SIZE = 32; // px, larger than any flake is drawn

function createFlake(width: number, height: number): Flake {
  // One depth value drives size, speed and opacity: near flakes are larger,
  // faster and stronger than far ones.
  const depth = Math.random();
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 1.8 + depth * 4,
    speed: 18 + depth * 42,
    sway: 8 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.5 + depth * 0.5,
  };
}

function readColour(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--snow").trim();
}

/** A soft-edged dot, drawn once per theme and stamped for every flake. */
function createSprite(colour: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const centre = SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(centre, centre, 0, centre, centre, centre);
    gradient.addColorStop(0, `hsl(${colour} / 1)`);
    gradient.addColorStop(0.45, `hsl(${colour} / 0.85)`);
    gradient.addColorStop(1, `hsl(${colour} / 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  }
  return sprite;
}

/**
 * Snow falling behind every page, in season only. It sits above the body background and below
 * all content, so page wrappers must not paint an opaque background.
 */
export function SnowBackdrop() {
  const { festive } = useTheme();
  const reduceMotion = useReducedMotion();
  return festive && !reduceMotion && isFestiveSeason() ? <SnowCanvas /> : null;
}

function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let sprite = createSprite(readColour());
    let frame = 0;
    let last = performance.now();

    const resize = () => {
      const oldWidth = width;
      const oldHeight = height;
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Spread existing flakes over the new size, then add or drop to match it.
      for (const flake of flakes) {
        flake.x *= width / oldWidth;
        flake.y *= height / oldHeight;
      }
      const count = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(createFlake(width, height));
    };

    const recolour = () => {
      sprite = createSprite(readColour());
    };

    const draw = (now: number) => {
      // Capped so returning to a background tab does not make the snow jump.
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * elapsed;
        flake.phase += elapsed * 0.6;
        if (flake.y > height + flake.radius) {
          flake.y = -flake.radius;
          flake.x = Math.random() * width;
        }
        ctx.globalAlpha = flake.alpha;
        const x = flake.x + Math.sin(flake.phase) * flake.sway;
        const size = flake.radius * 2;
        ctx.drawImage(sprite, x - flake.radius, flake.y - flake.radius, size, size);
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    frame = requestAnimationFrame(draw);

    window.addEventListener("resize", resize);
    // The theme is a class on <html>, including when "System" changes it.
    const themeObserver = new MutationObserver(recolour);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 h-full w-full pointer-events-none"
    />
  );
}
