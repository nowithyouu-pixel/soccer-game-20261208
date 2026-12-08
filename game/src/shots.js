// Lantern League — deterministic screenshot poses, driven by ?shot=.
// One job: put the match in a readable, frozen state for each screenshot.
// start: kickoff, both teams in formation, 0-0, clock 0'.
// play: mid-match, 1-0, 63', a pass travelling between Foxes.
// goal: ball in the net, GOAL banner, crowd roaring, 2-1, 78'.
// end: full time, 3-2, the result overlay up.
import { PITCH } from './config.js';
import { resetForKickoff } from './match.js';

export function shotParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || '';
}

export function applyShotPose(shot, match, ball) {
  const cy = PITCH.y + PITCH.h / 2;
  if (shot === 'start') {
    match.phase = 'kickoff';
    match.elapsed = 0;
    match.score = { ember: 0, harbor: 0 };
    resetForKickoff(match, ball, 'ember');
    match.phaseTimer = 99; // frozen: the kickoff never fires in a pose
    return;
  }
  if (shot === 'play') {
    match.phase = 'play';
    match.elapsed = 84; // 63'
    match.score = { ember: 1, harbor: 0 };
    match.excitement = 0.25;
    resetForKickoff(match, ball, 'harbor');
    // Break formation into a live midfield shape: Foxes pushing right.
    const fox = match.ember;
    const gull = match.harbor;
    fox[3].x = PITCH.x + PITCH.w * 0.52; fox[3].y = cy - 60; fox[3].hasBall = true;
    fox[4].x = PITCH.x + PITCH.w * 0.72; fox[4].y = cy + 40;
    fox[1].x = PITCH.x + PITCH.w * 0.34; fox[1].y = PITCH.y + 150;
    fox[2].x = PITCH.x + PITCH.w * 0.34; fox[2].y = PITCH.y + PITCH.h - 150;
    fox[0].x = PITCH.x + 40; fox[0].y = cy;
    gull[4].x = PITCH.x + PITCH.w * 0.58; gull[4].y = cy + 90;
    gull[3].x = PITCH.x + PITCH.w * 0.45; gull[3].y = cy + 10;
    gull[1].x = PITCH.x + PITCH.w * 0.62; gull[1].y = PITCH.y + 120;
    gull[2].x = PITCH.x + PITCH.w * 0.62; gull[2].y = PITCH.y + PITCH.h - 120;
    gull[0].x = PITCH.x + PITCH.w - 40; gull[0].y = cy;
    // The pass is travelling: ball leaves the midfielder toward the striker.
    ball.x = fox[3].x + 60;
    ball.y = fox[3].y - 10;
    ball.vx = 620;
    ball.vy = -40;
    ball.loose = true;
    fox[3].hasBall = false;
    fox[3].stamina = 30; // mid-sprint and tiring, ring shows amber
    fox[3].sprinting = true;
    return;
  }
  if (shot === 'goal') {
    match.phase = 'goal';
    match.elapsed = 104; // 78'
    match.score = { ember: 2, harbor: 1 };
    match.excitement = 1;
    match.goalBanner = 'GOAL! EMBER FOXES!';
    match.scorerName = match.ember[4].name; // the striker wheeling away
    match.phaseTimer = 99;
    resetForKickoff(match, ball, 'harbor');
    // Ball in the back of the Harbor net, Foxes striker wheeling away.
    ball.x = PITCH.x + PITCH.w + 14;
    ball.y = cy - 20;
    ball.z = 6;
    ball.vx = 0;
    ball.vy = 0;
    ball.loose = true;
    const striker = match.ember[4];
    striker.x = PITCH.x + PITCH.w - 170;
    striker.y = cy - 60;
    striker.hasBall = false;
    const keeper = match.harbor[0];
    keeper.x = PITCH.x + PITCH.w - 60;
    keeper.y = cy + 70;
    return;
  }
  if (shot === 'end') {
    match.phase = 'fulltime';
    match.elapsed = 120;
    match.score = { ember: 3, harbor: 2 };
    match.excitement = 0.4;
    resetForKickoff(match, ball, 'ember');
    return;
  }
}
