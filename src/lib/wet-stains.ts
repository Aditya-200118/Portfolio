import { dropPosition, markStrength, SOAK_DELAY, type DropPlan } from './wet-drop-model';
import type { TrailPoint } from './drop-physics';

export interface WetMark { plan: DropPlan; born: number; sprite: number; angle: number; retireAt?: number; trail?: TrailPoint[]; }

// Cache the fibrous edges once. No full-screen noise, blur, or displacement filter.
export function createStainPainter(canvas: HTMLCanvasElement, random: () => number) {
  const context = canvas.getContext('2d');
  const banks = new Map<boolean, HTMLCanvasElement[]>();
  let width = 0, height = 0, scale = 1;
  function sprites(night: boolean) {
    if (banks.has(night)) return banks.get(night)!;
    const bank = Array.from({ length: 6 }, () => {
      const tile = document.createElement('canvas'); tile.width = tile.height = 128;
      const ctx = tile.getContext('2d')!;
      const shape = new Path2D();
      const phase = random() * Math.PI * 2;
      for (let i = 0; i <= 96; i++) {
        const angle = i / 96 * Math.PI * 2;
        const r = 49 + 3 * Math.sin(angle * 3 + phase) + 2 * Math.cos(angle * 7) + random() * 2;
        const x = 64 + Math.cos(angle) * r, y = 64 + Math.sin(angle) * r * 0.87;
        if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
      }
      shape.closePath();
      const fill = ctx.createRadialGradient(62, 60, 1, 64, 64, 55);
      fill.addColorStop(0, night ? 'rgba(155,175,181,.16)' : 'rgba(255,255,247,.68)');
      fill.addColorStop(0.45, night ? 'rgba(132,155,162,.09)' : 'rgba(255,255,245,.35)');
      fill.addColorStop(0.72, night ? 'rgba(122,149,158,.035)' : 'rgba(255,255,245,.09)');
      fill.addColorStop(0.88, night ? 'rgba(152,173,177,.018)' : 'rgba(113,102,81,.035)');
      fill.addColorStop(1, 'transparent');
      ctx.fillStyle = fill; ctx.fill(shape);
      ctx.save(); ctx.clip(shape);
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = `rgba(0,0,0,${random() * 0.12})`;
        ctx.fillRect(random() * 128, random() * 128, 0.4, 1 + random() * 2);
      }
      ctx.restore(); return tile;
    });
    banks.set(night, bank); return bank;
  }
  function resize(w: number, h: number) {
    width = w; height = h;
    scale = Math.min(1.25, 1800 / w, 1800 / h);
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    context?.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function paint(marks: WetMark[], time: number, night: boolean) {
    if (!context || !width) return;
    const ctx = context;
    ctx.clearRect(0, 0, width, height);
    if (!marks.length) return;
    const bank = sprites(night);
    for (const mark of marks) {
      const age = time - mark.born;
      const retirement = mark.retireAt === undefined ? 1 : Math.max(0, 1 - (time - mark.retireAt) / 5);
      const strength = markStrength(age) * retirement;
      if (strength <= 0) continue;
      const p = mark.plan;
      ctx.save(); ctx.scale(width / p.width, height / p.height);
      const growth = Math.min(1, (age - SOAK_DELAY) / 22);
      const size = p.size * (2.2 + growth * 2.4);
      ctx.translate(p.x, p.y); ctx.rotate(mark.angle);
      ctx.globalAlpha = strength * 0.58;
      ctx.drawImage(bank[mark.sprite], -size / 2, -size / 2, size, size);
      ctx.rotate(-mark.angle);
      if (mark.trail) {
        const trail = mark.trail.filter(point => time - point.at >= SOAK_DELAY);
        if (trail.length > 1) {
          ctx.beginPath(); ctx.moveTo(trail[0].x - p.x, trail[0].y - p.y);
          for (const point of trail.slice(1)) ctx.lineTo(point.x - p.x, point.y - p.y);
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(1, trail[trail.length - 1].radius * 0.65);
          ctx.strokeStyle = night ? '#788e98' : '#fffdf2';
          ctx.globalAlpha = strength * (night ? 0.09 : 0.18); ctx.stroke();
          ctx.lineWidth = 0.5; ctx.strokeStyle = night ? '#c1c9c6' : '#9e9078';
          ctx.globalAlpha = strength * 0.055; ctx.stroke();
        }
      } else if (p.kind === 'roll' && age > p.hold + SOAK_DELAY) {
        // A trail follows one second behind the bead; it never appears ahead of it.
        const end = Math.min(p.duration, age - SOAK_DELAY);
        ctx.beginPath(); ctx.moveTo(0, 0);
        for (let i = 1; i <= 36; i++) {
          const point = dropPosition(p, p.hold + (end - p.hold) * i / 36);
          ctx.lineTo(point.x, point.y);
        }
        ctx.globalAlpha = strength * (night ? 0.045 : 0.1);
        ctx.lineWidth = p.size * 0.45; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = night ? '#788e98' : '#fffdf2'; ctx.stroke();
        ctx.globalAlpha = strength * (night ? 0.07 : 0.16);
        ctx.lineWidth = p.size * 0.14; ctx.stroke();
        ctx.globalAlpha = strength * (night ? 0.035 : 0.07); ctx.lineWidth = 0.45;
        ctx.strokeStyle = night ? '#c1c9c6' : '#9e9078'; ctx.translate(1.1, 0); ctx.stroke(); ctx.translate(-1.1, 0);
        if (age > p.duration + SOAK_DELAY) {
          const point = dropPosition(p, p.duration);
          ctx.globalAlpha = strength * Math.min(0.45, (age - p.duration - SOAK_DELAY) / 15);
          ctx.drawImage(bank[mark.sprite], point.x - size * 0.35, point.y - size * 0.35, size * 0.7, size * 0.7);
        }
      }
      ctx.restore();
    }
  }
  return { resize, paint };
}
