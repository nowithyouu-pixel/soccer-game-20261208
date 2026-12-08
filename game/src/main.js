// Lantern League — bootstrap and game loop.
// One job: wire input, match, ball, players and rendering together, and run
// the deterministic self-test when the page opens with ?test=1.
import { PITCH, PHYSICS, VIEW_H, VIEW_W } from './config.js';
import { mulberry32, dist } from './random.js';
import { makeBall, placeBallAtCentre, updateBall } from './ball.js';
import { allPlayers, carrierOf, handleDeadBall, isPlaying, makeMatch, startMatch, updateMatch, updatePhaseTimers } from './match.js';
import { makeInput, attachInput } from './input.js';
import { passBall, shootBall, updateControlledPlayer, updatePlayerAI, updatePlayerCommon } from './players.js';
import { render } from './render.js';
import { applyShotPose, shotParam } from './shots.js';
import { playKick, playPass, setMuted, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const SHOT = shotParam();
const TEST = params.get('test') === '1';
const SEED = Number(params.get('seed') || '20261208');

const rng = mulberry32(SEED);
const match = makeMatch(rng);
const ball = makeBall();
const input = makeInput();
let controlled = null;
let paused = false;
let lastTs = 0;

attachInput(input, canvas, unlockAudio);

// The controlled player is whoever should answer the keys: the Ember
// carrier when the Foxes have the ball, else the nearest Fox to the ball.
function reselectControlled() {
  const carrier = carrierOf(match);
  if (carrier && carrier.team === 'ember') {
    controlled = carrier;
    return;
  }
  let best = null;
  let bestD = Infinity;
  for (const p of match.ember) {
    if (p.role === 'keeper') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  controlled = best;
}

function nearestTeammateToClick(x, y) {
  let best = null;
  let bestD = 34;
  for (const p of match.ember) {
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function handleClick() {
  if (!input.click) return;
  const { x, y } = input.click;
  input.click = null;
  if (match.phase === 'title') {
    startMatch(match, ball);
    reselectControlled();
    return;
  }
  if (match.phase !== 'play' && match.phase !== 'kickoff') return;
  if (!controlled) return;
  // Click a teammate while carrying the ball: pass straight to them.
  const mate = nearestTeammateToClick(x, y);
  if (mate && mate.id !== controlled.id && controlled.hasBall) {
    const dx = mate.x - controlled.x;
    const dy = mate.y - controlled.y;
    const d = Math.hypot(dx, dy) || 1;
    if (passBall(ball, allPlayers(match), controlled, Math.atan2(dy, dx))) {
      playPass();
      match.phase = 'play';
    }
    return;
  }
  controlled.moveTarget = { x, y };
}

function handleActions() {
  if (input.mutePressed) {
    input.mutePressed = false;
    mutedFlag = !mutedFlag;
    setMuted(mutedFlag);
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (match.phase === 'fulltime' || match.phase === 'play' || match.phase === 'goal') {
      startMatch(match, ball);
      reselectControlled();
    }
  }
  if (input.startPressed) {
    input.startPressed = false;
    if (match.phase === 'title') {
      startMatch(match, ball);
      reselectControlled();
    }
  }
  if (input.pausePressed) {
    input.pausePressed = false;
    if (match.phase === 'play' || match.phase === 'kickoff') paused = !paused;
  }
  if (match.phase !== 'play' && match.phase !== 'kickoff') return;
  if (!controlled) return;
  if (input.passPressed) {
    input.passPressed = false;
    if (controlled.hasBall && passBall(ball, allPlayers(match), controlled, controlled.facing)) {
      playPass();
      match.phase = 'play';
    }
  }
  if (input.shootPressed) {
    input.shootPressed = false;
    if (controlled.hasBall && shootBall(ball, allPlayers(match), controlled)) {
      playKick(1);
      match.phase = 'play';
    }
  }
}

let mutedFlag = false;

// Ball possession: a loose ball rolling slowly near a player's feet is
// trapped and dribbled; a defender tight on the carrier can win it back.
function updatePossession(dt) {
  const carrier = carrierOf(match);
  if (carrier) {
    ball.x = carrier.x + Math.cos(carrier.facing) * 20;
    ball.y = carrier.y + Math.sin(carrier.facing) * 20;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    // Tackle: an opponent glued to the carrier wins the ball.
    for (const foe of allPlayers(match)) {
      if (foe.team === carrier.team || foe.role === 'keeper') continue;
      if (dist(foe.x, foe.y, carrier.x, carrier.y) < PHYSICS.stealRadius) {
        if (rng() < dt * 2.4) {
          carrier.hasBall = false;
          foe.hasBall = true;
          ball.lastTouch = foe.team;
          ball.loose = false;
          reselectControlled();
          return;
        }
      }
    }
    return;
  }
  if (!ball.loose) return;
  if (ball.z > 6) return; // a rising shot cannot be trapped mid-air
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 340) return; // too hot to trap; let it run
  for (const p of allPlayers(match)) {
    if (dist(p.x, p.y, ball.x, ball.y) < PHYSICS.possessRadius) {
      p.hasBall = true;
      ball.loose = false;
      ball.lastTouch = p.team;
      reselectControlled();
      return;
    }
  }
}

function step(dt) {
  handleClick();
  handleActions();
  if (paused) return;
  updatePhaseTimers(match, ball, dt);
  if (match.phase === 'play') {
    updateMatch(match, ball, dt);
    if (match.phase !== 'play') return; // a goal or the whistle froze play
  }
  if (match.phase !== 'play' && match.phase !== 'kickoff') return;
  const carrier = carrierOf(match);
  for (const p of allPlayers(match)) {
    if (controlled && p.id === controlled.id) {
      updateControlledPlayer(p, input, dt);
    } else {
      updatePlayerAI(p, allPlayers(match), ball, carrier, dt, rng);
      updatePlayerCommon(p, dt);
    }
  }
  updateBall(ball, dt);
  updatePossession(dt);
  handleDeadBall(match, ball);
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  step(dt);
  render(ctx, match, ball, controlled, ts, paused);
  requestAnimationFrame(frame);
}

// Read-only debug hook for automated play-tests.
window.__game = { match, ball, input, get controlled() { return controlled; }, reselectControlled, startMatch: () => { startMatch(match, ball); reselectControlled(); } };

// ---- deterministic self-test (?test=1): runs the real update code headless
// and writes a JSON verdict into the page for the test runner to read. ----
const testErrors = [];
window.addEventListener('error', (e) => testErrors.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', (e) => testErrors.push(String(e.reason)));

function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push({ name, pass: !!ok });
  try {
    // 1. The match starts and reaches play.
    startMatch(match, ball);
    reselectControlled();
    check('match starts in kickoff phase', match.phase === 'kickoff');
    check('kickoff striker has the ball', !!carrierOf(match) && carrierOf(match).team === 'ember');
    // 2. A pass travels: ball leaves the carrier and rolls loose. Tested
    // right at kickoff, while possession is guaranteed, before live play
    // can steal the ball or score.
    const kickoffCarrier = carrierOf(match);
    if (kickoffCarrier) {
      const bx0 = ball.x;
      const by0 = ball.y;
      const ok = passBall(ball, allPlayers(match), kickoffCarrier, kickoffCarrier.facing);
      check('pass fires', ok === true);
      for (let i = 0; i < 20; i++) step(1 / 60);
      check('pass travels away from the passer', dist(ball.x, ball.y, bx0, by0) > 60);
    } else {
      check('pass fires', false);
      check('pass travels away from the passer', false);
    }
    for (let i = 0; i < 70; i++) step(1 / 60);
    check('kickoff releases into play', match.phase === 'play');
    check('a controlled Fox is selected', !!controlled && controlled.team === 'ember');
    // 3. Keyboard movement moves the controlled player.
    const y0 = controlled.y;
    input.up = true;
    for (let i = 0; i < 30; i++) step(1 / 60);
    input.up = false;
    check('keyboard moves the controlled player', controlled.y < y0 - 20);
    // 4. Sprinting drains stamina.
    const stam0 = controlled.stamina;
    input.sprint = true;
    input.right = true;
    for (let i = 0; i < 60; i++) step(1 / 60);
    input.sprint = false;
    input.right = false;
    check('sprinting drains stamina', controlled.stamina < stam0);
    // 5. A shot rises, and a shot on target can score. Restart first so
    // the phase is clean play, not a goal celebration left over from the
    // free-play steps above.
    startMatch(match, ball);
    reselectControlled();
    for (let i = 0; i < 90; i++) step(1 / 60);
    const shooter = match.ember.find((p) => p.role === 'striker');
    shooter.x = PITCH.x + PITCH.w - 220;
    shooter.y = PITCH.y + PITCH.h / 2;
    shooter.facing = 0;
    shooter.hasBall = true;
    ball.loose = false;
    ball.x = shooter.x + 20;
    ball.y = shooter.y;
    const scoreBefore = match.score.ember;
    const shotOk = shootBall(ball, allPlayers(match), shooter);
    check('shot fires', shotOk === true);
    let rose = false;
    let scored = false;
    for (let i = 0; i < 240; i++) {
      step(1 / 60);
      if (ball.z > 5) rose = true;
      if (match.score.ember > scoreBefore) {
        scored = true;
        break;
      }
    }
    check('shot rises off the grass', rose);
    check('a shot on target can score', scored);
    // 6. The clock runs and the match ends.
    placeBallAtCentre(ball);
    for (const p of allPlayers(match)) p.hasBall = false;
    ball.loose = true;
    match.elapsed = 119.5;
    match.phase = 'play';
    for (let i = 0; i < 60; i++) step(1 / 60);
    check('match ends at full time', match.phase === 'fulltime');
    // 7. A mouse click sets a move target. Click an empty corner so the
    // click cannot land on a teammate (that would be a pass, not a move).
    startMatch(match, ball);
    reselectControlled();
    for (let i = 0; i < 90; i++) step(1 / 60);
    input.click = { x: PITCH.x + 40, y: PITCH.y + 40 };
    step(1 / 60);
    check('mouse click sets a move target', !!controlled.moveTarget);
    // 8. Every screenshot pose applies cleanly.
    for (const pose of ['start', 'play', 'goal', 'end']) {
      try {
        applyShotPose(pose, match, ball);
        render(ctx, match, ball, controlled, 1200, false);
        check(`screenshot pose '${pose}' renders`, true);
      } catch (err) {
        check(`screenshot pose '${pose}' renders`, false);
      }
    }
  } catch (err) {
    results.push({ name: 'self-test completed without throwing', pass: false, error: String(err) });
  }
  check('no console errors during the test', testErrors.length === 0);
  const passed = results.filter((r) => r.pass).length;
  const verdict = { passed, total: results.length, errors: testErrors, results };
  const div = document.createElement('div');
  div.id = 'test-results';
  div.textContent = JSON.stringify(verdict);
  document.body.appendChild(div);
  document.title = `TESTS ${passed}/${results.length} PASS`;
}

if (TEST) {
  runSelfTest();
  render(ctx, match, ball, controlled, 1200, false);
} else if (SHOT) {
  applyShotPose(SHOT, match, ball);
  reselectControlled();
  render(ctx, match, ball, controlled, 1200, false);
} else {
  requestAnimationFrame(frame);
}
