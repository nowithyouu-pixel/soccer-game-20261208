// Lantern League — the stadium: striped grass, marked areas, goals, stands
// and the crowd. One job: paint everything that never moves, plus the crowd
// that jumps when excitement rises after a goal.
import { COLORS, GOAL_DEPTH, GOAL_W, PITCH, VIEW_H, VIEW_W } from './config.js';
import { mulberry32, range } from './random.js';

// Crowd dots, laid out once from a fixed seed so every render is stable.
const crowd = [];
{
  const rng = mulberry32(20261208);
  const rows = 5;
  for (let side = 0; side < 2; side++) {
    const top = side === 0 ? 72 : VIEW_H - 58;
    for (let r = 0; r < rows; r++) {
      const y = top + r * 13;
      for (let x = 60; x < VIEW_W - 60; x += 11) {
        crowd.push({
          x: x + range(rng, -3, 3),
          y: y + range(rng, -2, 2),
          hue: pickHue(rng),
          phase: rng() * Math.PI * 2,
          amp: range(rng, 5, 11),
        });
      }
    }
  }
}
function pickHue(rng) {
  const palette = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f4f1de', '#ff8c42', '#c77dff'];
  return palette[Math.floor(rng() * palette.length)];
}

function paintStands(ctx, t, excitement) {
  // Floodlight glow at the four corners.
  for (const [gx, gy] of [[40, 40], [VIEW_W - 40, 40], [40, VIEW_H - 40], [VIEW_W - 40, VIEW_H - 40]]) {
    const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 150);
    g.addColorStop(0, 'rgba(255,240,190,0.55)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 150, gy - 150, 300, 300);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(gx, gy, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stands: dark tiers with a crowd of dots; excitement makes them jump.
  for (const dot of crowd) {
    const jump = excitement > 0.02 ? Math.abs(Math.sin(t * 0.012 + dot.phase)) * dot.amp * excitement : 0;
    ctx.fillStyle = dot.hue;
    ctx.fillRect(dot.x - 2, dot.y - 2 - jump, 4, 4);
  }
  // Advertising boards between the stands and the grass.
  ctx.fillStyle = '#12233f';
  ctx.fillRect(PITCH.x - 14, PITCH.y - 22, PITCH.w + 28, 14);
  ctx.fillRect(PITCH.x - 14, PITCH.y + PITCH.h + 8, PITCH.w + 28, 14);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANTERN LEAGUE  •  NIGHT FOOTBALL UNDER LIGHTS  •  EMBER FOXES vs HARBOR GULLS', VIEW_W / 2, PITCH.y - 11);
  ctx.fillText('make.fun bounty — best soccer game', VIEW_W / 2, PITCH.y + PITCH.h + 19);
}

function paintGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of ['left', 'right']) {
    const x0 = side === 'left' ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    const y0 = cy - GOAL_W / 2;
    // Net: pale mesh.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x0, y0, GOAL_DEPTH, GOAL_W);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL_DEPTH / 5) * i, y0);
      ctx.lineTo(x0 + (GOAL_DEPTH / 5) * i, y0 + GOAL_W);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + (GOAL_W / 8) * i);
      ctx.lineTo(x0 + GOAL_DEPTH, y0 + (GOAL_W / 8) * i);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, y0, GOAL_DEPTH, GOAL_W);
  }
}

export function paintPitch(ctx, t, excitement) {
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintStands(ctx, t, excitement);
  // Mown stripes.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Marked areas: boundary, halfway line, centre circle and spot, penalty
  // boxes, six-yard boxes, penalty spots and arcs, corner arcs.
  ctx.strokeStyle = COLORS.line;
  ctx.fillStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 165), PITCH.y + 95, 165, PITCH.h - 190);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), PITCH.y + 175, 62, PITCH.h - 350);
    ctx.beginPath();
    ctx.arc(bx + dir * 118, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + dir * 118, PITCH.y + PITCH.h / 2, 72, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(bx, cy, 12, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
    }
  }
  paintGoals(ctx);
}
