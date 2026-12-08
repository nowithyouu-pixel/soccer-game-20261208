// Lantern League — everything drawn on top of the pitch: players, ball,
// scoreboard, clock, banners and overlays. One job: turn match state into
// the picture the player (and the judge) sees.
import { BALL_R, COLORS, GOAL_W, PITCH, PLAYER_R, TEAMS, VIEW_H, VIEW_W } from './config.js';
import { displayedMinute } from './match.js';
import { paintPitch } from './pitch.js';

function drawPlayer(ctx, p, isControlled, t) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stamina ring: green while fresh, amber when tired.
  ctx.strokeStyle = p.stamina > 35 ? 'rgba(120,255,140,0.85)' : 'rgba(255,190,60,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R + 5, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
  ctx.stroke();
  // Legs (two little strides that alternate while running).
  const moving = Math.hypot(p.vx, p.vy) > 20;
  const stride = moving ? Math.sin(t * 0.03) * 5 : 0;
  ctx.strokeStyle = '#1c1c22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x - 4, p.y + 6);
  ctx.lineTo(p.x - 4 + stride, p.y + 13);
  ctx.moveTo(p.x + 4, p.y + 6);
  ctx.lineTo(p.x + 4 - stride, p.y + 13);
  ctx.stroke();
  // Body: shirt with a darker band, shorts, head, hair.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirtDark;
  ctx.fillRect(p.x - PLAYER_R, p.y + 2, PLAYER_R * 2, 5);
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - 7, p.y + 8, 14, 6);
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER_R - 6, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER_R - 9, 8, Math.PI, 0);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y - 1);
  // Controlled-player marker: a gold ring and a small arrow above.
  if (isControlled) {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 9, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(t * 0.01) * 2;
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 22 + bob);
    ctx.lineTo(p.x - 6, p.y - PLAYER_R - 30 + bob);
    ctx.lineTo(p.x + 6, p.y - PLAYER_R - 30 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Name tag under the controlled player only, so the pitch stays readable.
  if (isControlled) {
    ctx.fillStyle = 'rgba(10,16,32,0.75)';
    const label = `${p.name}  •  ${p.role}`;
    ctx.font = '11px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 12;
    ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 12, w, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, p.x, p.y + PLAYER_R + 20);
  }
}

function drawBall(ctx, ball) {
  // Ground shadow shrinks as the ball rises; the ball itself lifts off it.
  const h = ball.z;
  const shadowR = BALL_R * (1 - Math.min(0.45, h / 220));
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, shadowR, shadowR * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - h;
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22242e';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22242e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Speed streak when the ball travels fast, so it reads at speed.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x - (ball.vx / speed) * 8, by - (ball.vy / speed) * 8);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, match) {
  const barH = 56;
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, 0, VIEW_W, barH);
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(0, barH, VIEW_W, 3);
  ctx.textBaseline = 'middle';
  // Left: competition name.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN LEAGUE', 18, barH / 2 - 8);
  ctx.fillStyle = '#9fb0d0';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('Night match · Ember Foxes vs Harbor Gulls', 18, barH / 2 + 11);
  // Centre: the score.
  const score = `${TEAMS.ember.short} ${match.score.ember} — ${match.score.harbor} ${TEAMS.harbor.short}`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(score, VIEW_W / 2, barH / 2 - 2);
  // Right: the clock.
  const minute = displayedMinute(match);
  const clock = match.phase === 'fulltime' ? 'FULL TIME' : `${minute}'`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = match.phase === 'fulltime' ? '#ff6b6b' : COLORS.accent;
  ctx.fillText(clock, VIEW_W - 18, barH / 2 - 2);
  ctx.fillStyle = '#9fb0d0';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(match.phase === 'play' ? '2nd half' : match.phase, VIEW_W - 18, barH / 2 + 15);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(10,16,32,0.72)';
  ctx.fillRect(18, VIEW_H - 34, 640, 22);
  ctx.fillStyle = '#dfe6ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Move: WASD / arrows · Sprint: Shift · Pass: Space · Shoot: X · Click: move / pass to a teammate · M: mute · R: restart', 28, VIEW_H - 23);
}

function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(6,10,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('LANTERN LEAGUE', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Harbor Gulls', VIEW_W / 2, 320);
  ctx.fillStyle = '#c9d4ee';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('A night match under the lights. Pass, press, sprint — and mind your stamina.', VIEW_W / 2, 368);
  ctx.fillText('First to the final whistle wins. Score more than the Gulls before 90 minutes are up.', VIEW_W / 2, 394);
  const pulse = 0.65 + Math.sin(t * 0.008) * 0.35;
  ctx.fillStyle = `rgba(255,197,61,${pulse})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', VIEW_W / 2, 470);
  ctx.fillStyle = '#9fb0d0';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · Shift sprint · Space pass · X shoot · mouse click moves or passes', VIEW_W / 2, 520);
}

function drawGoalBanner(ctx, match, t) {
  const alpha = Math.min(1, t * 0.004);
  ctx.fillStyle = `rgba(6,10,24,${0.45 * alpha})`;
  ctx.fillRect(0, 300, VIEW_W, 130);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.banner;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(match.goalBanner, VIEW_W / 2, 348);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`${match.scorerName} finds the net — ${TEAMS.ember.short} ${match.score.ember} — ${match.score.harbor} ${TEAMS.harbor.short}`, VIEW_W / 2, 398);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,10,24,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const emberWon = match.score.ember > match.score.harbor;
  const draw = match.score.ember === match.score.harbor;
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.ember.name} ${match.score.ember} — ${match.score.harbor} ${TEAMS.harbor.name}`, VIEW_W / 2, 330);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = draw ? '#c9d4ee' : emberWon ? '#8dff9e' : '#ff8d8d';
  ctx.fillText(
    draw ? 'Honours even under the lights.' : emberWon ? 'The Ember Foxes take the night!' : 'The Harbor Gulls steal it at the death.',
    VIEW_W / 2,
    392,
  );
  ctx.fillStyle = '#c9d4ee';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 452);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,10,24,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4ee';
  ctx.fillText('Press P or Esc to resume', VIEW_W / 2, VIEW_H / 2 + 44);
}

export function render(ctx, match, ball, controlled, t, paused) {
  paintPitch(ctx, t, match.excitement);
  // Draw order: goal-mouth depth first, then players sorted by y, then ball.
  // The controlled-player marker only shows while the match is live; on the
  // title and full-time screens it would sit under the overlay text.
  const live = match.phase === 'play' || match.phase === 'kickoff';
  const players = [...match.ember, ...match.harbor].sort((a, b) => a.y - b.y);
  for (const p of players) drawPlayer(ctx, p, live && controlled && p.id === controlled.id, t);
  drawBall(ctx, ball);
  drawScoreboard(ctx, match);
  if (match.phase === 'play' || match.phase === 'kickoff') drawControlsHint(ctx);
  if (match.phase === 'title') drawTitle(ctx, t);
  else if (match.phase === 'goal') drawGoalBanner(ctx, match, t);
  else if (match.phase === 'fulltime') drawFullTime(ctx, match);
  if (paused) drawPaused(ctx);
}
