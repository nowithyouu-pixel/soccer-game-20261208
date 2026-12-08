// Lantern League — the match itself: phases, clock, score, kickoffs and
// goals. One job: what state the match is in and when it changes.
import { MATCH_MINUTES, MATCH_SECONDS, PITCH, TEAMS } from './config.js';
import { checkGoal, placeBallAtCentre } from './ball.js';
import { makeSquad } from './players.js';
import { playCheer, playKick, playWhistle } from './audio.js';

export const PHASES = ['title', 'kickoff', 'play', 'goal', 'fulltime'];

export function makeMatch(rng) {
  const ember = makeSquad('ember', rng);
  const harbor = makeSquad('harbor', rng);
  return {
    phase: 'title',
    rng,
    ember,
    harbor,
    ball: null, // set by the caller (ball.js) — see attachBall
    score: { ember: 0, harbor: 0 },
    elapsed: 0, // real seconds of play
    phaseTimer: 0, // seconds left in kickoff / goal celebration
    lastScorer: null,
    goalBanner: '',
    excitement: 0, // crowd energy 0..1, decays after a goal
    scorerName: '',
    concededBy: 'harbor', // who concedes the kickoff after a goal
  };
}

export function allPlayers(match) {
  return [...match.ember, ...match.harbor];
}

export function displayedMinute(match) {
  // Multiply first: elapsed/120*90 in floating point lands a hair under whole
  // minutes (62.9999...), so floor would show 62' at 63'.
  return Math.min(MATCH_MINUTES, Math.floor((match.elapsed * MATCH_MINUTES) / MATCH_SECONDS));
}

export function isPlaying(match) {
  return match.phase === 'play';
}

export function startMatch(match, ball) {
  match.phase = 'kickoff';
  match.phaseTimer = 1.2;
  match.elapsed = 0;
  match.score = { ember: 0, harbor: 0 };
  match.lastScorer = null;
  match.excitement = 0;
  resetForKickoff(match, ball, 'ember');
  playWhistle(1);
}

export function resetForKickoff(match, ball, kickingOffTeam) {
  // Everyone back to formation; the kicking-off striker takes the ball.
  for (const p of allPlayers(match)) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.moveTarget = null;
    p.facing = TEAMS[p.team].attackRight ? 0 : Math.PI;
  }
  placeBallAtCentre(ball);
  const striker = allPlayers(match).find((p) => p.team === kickingOffTeam && p.role === 'striker');
  if (striker) {
    striker.x = ball.x - (TEAMS[kickingOffTeam].attackRight ? 24 : -24);
    striker.y = ball.y;
    striker.hasBall = true;
    ball.loose = false;
  }
  match.concededBy = kickingOffTeam === 'ember' ? 'harbor' : 'ember';
}

// Who has the ball right now (the dribbling player), or null when loose.
export function carrierOf(match) {
  return allPlayers(match).find((p) => p.hasBall) ?? null;
}

// Called every frame while the phase is 'play': advance the clock, check
// for a goal, and end the match at 90 minutes.
export function updateMatch(match, ball, dt) {
  match.excitement = Math.max(0, match.excitement - dt * 0.25);
  match.elapsed += dt;
  const concedingTeam = checkGoal(ball);
  if (concedingTeam) {
    const scoringTeam = concedingTeam === 'ember' ? 'harbor' : 'ember';
    match.score[scoringTeam] += 1;
    match.lastScorer = scoringTeam;
    const scorer = allPlayers(match).find((p) => p.id === ball.lastTouch);
    match.scorerName = scorer ? scorer.name : TEAMS[scoringTeam].name;
    match.goalBanner = scoringTeam === 'ember' ? 'GOAL! EMBER FOXES!' : 'GOAL! HARBOR GULLS!';
    match.phase = 'goal';
    match.phaseTimer = 2.6;
    match.excitement = 1;
    playCheer();
    playWhistle(1);
    for (const p of allPlayers(match)) p.hasBall = false;
    ball.loose = true;
    return;
  }
  if (match.elapsed >= MATCH_SECONDS) {
    match.phase = 'fulltime';
    match.phaseTimer = 0;
    playWhistle(3);
  }
}

export function updatePhaseTimers(match, ball, dt) {
  if (match.phase === 'kickoff') {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) match.phase = 'play';
  } else if (match.phase === 'goal') {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      // The team that conceded kicks off again.
      const kickingOff = match.lastScorer === 'ember' ? 'harbor' : 'ember';
      match.phase = 'kickoff';
      match.phaseTimer = 1.2;
      resetForKickoff(match, ball, kickingOff);
      playKick(0.5);
    }
  }
}

// Ball out over the goal line but not a goal, or dead behind the keeper:
// put it back in play with a goal kick to the defending keeper.
export function handleDeadBall(match, ball) {
  const outLeft = ball.x < PITCH.x - 30;
  const outRight = ball.x > PITCH.x + PITCH.w + 30;
  if (!outLeft && !outRight) return false;
  const defending = outLeft ? 'ember' : 'harbor';
  const keeper = match[defending].find((p) => p.role === 'keeper');
  if (!keeper) return false;
  ball.x = keeper.x + (defending === 'ember' ? 30 : -30);
  ball.y = keeper.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.loose = true;
  keeper.hasBall = true;
  return true;
}
