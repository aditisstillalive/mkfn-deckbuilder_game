// The fight screen: the hand fanned at the bottom (hover lifts, drag or click to play, number keys too), the
// targeting arrow, the warden and the enemies with their intents, ENERGY and the piles, End Turn, and the
// feedback: every combat event becomes a number, shake, flash, ring or sound. The enemy turn is paced here,
// one enemy at a time, so each blow reads before the next.

import { COLOR, FONT } from '../core/config.js';
import { CARDS, cardText } from '../data/cards.js';
import { STATUSES, KEYWORDS, KEYWORD_TIPS } from '../data/statuses.js';
import { createCombat } from '../rules/combat.js';
import { drawBackdrop } from '../view/backdrop.js';
import { drawCard, drawCardBack, CARD_W, CARD_H } from '../view/cardView.js';
import { drawFigure, FIGURE_HEIGHT } from '../view/figures.js';
import { drawHud } from '../view/hud.js';
import { drawHpBar, drawStatuses, drawIntent } from '../view/unitView.js';
import { drawGlyph } from '../view/glyphs.js';
import { label, panel, roundRect, glow, lerp, ease, font } from '../view/canvas.js';

const HERO = { x: 236, y: 478 };
const DRAW_PILE = { x: 62, y: 748 };
const DISCARD_PILE = { x: 1218, y: 748 };
const END_BTN = { x: 1084, y: 588, w: 178, h: 62 };
const PLAY_LINE = 530;
const SLOT_X = { 1: [930], 2: [800, 1070], 3: [710, 915, 1125], 4: [672, 838, 1004, 1170] };

export function createCombatScene(game, params) {
  const { run, fx, sfx, ui } = game;
  const node = params.node;
  const kind = node.type;
  const c = params.combat ?? createCombat(run, run.encounterFor(node), run.rng.fight);
  const vis = new Map(); // card -> {x, y, rot, s}
  const ev = new Map(); // enemy -> {x, dying, lunge, shown}
  const heroView = { shown: c.player.hp, lunge: -1 };
  const flights = [];
  const queue = [];
  let queueTimer = 0;
  let hover = -1;
  let selected = -1;
  let dragging = false;
  let dragFrom = { x: 0, y: 0 };
  let kbTarget = 0;
  let keyboardAim = false;
  let endTimer = -1;
  let armed = 0;
  let t = 0;
  let stackOffsets = new Map();

  const scene = { name: 'combat', combat: c, kind };

  // ---- layout ----
  function enemyLayout() {
    const shown = c.enemies.filter((e) => e.alive || (ev.get(e)?.dying ?? 0) < 0.9);
    const xs = SLOT_X[Math.min(4, Math.max(1, shown.length))];
    shown.sort((a, b) => a.slot - b.slot).forEach((e, i) => {
      let v = ev.get(e);
      if (!v) { v = { x: xs[i], dying: e.alive ? -1 : 0, lunge: -1, shown: e.hp, born: 0 }; ev.set(e, v); }
      v.tx = xs[i];
    });
    return shown;
  }
  const enemyScale = (e) => e.def.size * 0.9;
  const enemyFeet = (e, i) => 478 + (i % 2) * 8;
  function enemyBox(e) {
    const v = ev.get(e);
    const k = enemyScale(e);
    const h = FIGURE_HEIGHT[e.def.art] * k;
    const w = Math.max(110, 120 * k);
    return { x: v.x - w / 2, y: 478 - h, w, h: h + 30 };
  }
  function unitPos(unit) {
    if (unit.kind === 'player') return { x: HERO.x, y: HERO.y - 90 };
    const v = ev.get(unit);
    const k = enemyScale(unit);
    return { x: v ? v.x : 900, y: 478 - FIGURE_HEIGHT[unit.def.art] * k * 0.5 };
  }

  function handSlots() {
    const n = c.hand.length;
    const spacing = n > 1 ? Math.min(150, 720 / (n - 1)) : 0;
    const mid = (n - 1) / 2;
    return c.hand.map((card, i) => {
      let x = 640 + (i - mid) * spacing;
      let y = 692 + Math.abs(i - mid) ** 2 * 3.2;
      let rot = (i - mid) * 0.045;
      let s = 1;
      if (hover >= 0 && hover !== i && selected < 0) x += (i < hover ? -1 : 1) * Math.max(0, 60 - Math.abs(i - hover) * 14);
      if (i === selected) { y = 678; rot = 0; s = 1.04; }  // lifted, but below the enemies' HP bars and status chips
      else if (i === hover && !dragging) { y = 612; rot = 0; s = 1.22; }
      return { x, y, rot, s };
    });
  }

  function cardAt(x, y) {
    const slots = handSlots();
    for (let i = c.hand.length - 1; i >= 0; i -= 1) {
      const base = slots[i];
      const halfW = (CARD_W * 0.5) * (i === hover ? 1.1 : 0.85);
      if (Math.abs(x - base.x) < halfW && y > (i === hover ? 500 : 610) && y < 800) return i;
    }
    return -1;
  }

  function enemyAt(x, y) {
    for (const e of c.living()) {
      const b = enemyBox(e);
      if (x >= b.x && x <= b.x + b.w && y >= b.y - 40 && y <= b.y + b.h) return e;
    }
    return null;
  }

  // ---- actions ----
  function tryPlay(index, enemy) {
    const card = c.hand[index];
    if (!card) return false;
    if (!c.canPlay(card)) { denyEnergy(); return false; }
    const needs = c.needsTarget(card);
    const target = needs ? (enemy ?? c.living()[kbTarget % c.living().length]) : null;
    const from = vis.get(card) ?? { x: 640, y: 640, rot: 0, s: 1 };
    const preview = CARDS[card.id].type === 'attack' ? c.previewCardDamage(card, target) : undefined;
    const previewBase = CARDS[card.id].type === 'attack' ? c.previewCardBase(card, target) : undefined;
    const hits = c.previewHits(card);
    const bonus = c.previewFirstBonus(card);
    const ok = c.play(index, target ? c.enemies.indexOf(target) : -1);
    if (!ok) return false;
    const to = target ? unitPos(target) : CARDS[card.id].type === 'power' ? { x: HERO.x, y: HERO.y - 100 } : { x: 640, y: 380 };
    flights.push({ card, x0: from.x, y0: from.y, x1: to.x, y1: to.y, t: 0, dur: 0.22, rot: from.rot, s: from.s, preview, previewBase, hits, bonus });
    selected = -1;
    dragging = false;
    hover = -1;
    game.announce(`${CARDS[card.id].name} played.`);
    return true;
  }

  /**
   * End Turn as the player means it: with a playable card and Energy left, the first press only arms the button
   * ("End anyway?") for a moment and a second press ends; with nothing playable it ends at once.
   */
  function confirmEndTurn() {
    if (c.phase !== 'player' || queue.length) return;
    const playable = c.hand.some((card) => c.canPlay(card));
    if (playable && armed <= 0) {
      armed = 1.8;
      sfx.hover();
      fx.number(END_BTN.x + END_BTN.w / 2, END_BTN.y - 18, `${c.player.energy} Energy left`, COLOR.mana, { size: 18, vy: -50, vx: 0 });
      return;
    }
    armed = 0;
    endTurn();
  }

  function endTurn() {
    if (c.phase !== 'player' || queue.length) return;
    selected = -1;
    dragging = false;
    for (const card of c.hand) {
      const from = vis.get(card);
      if (from) flights.push({ card, x0: from.x, y0: from.y, x1: DISCARD_PILE.x, y1: DISCARD_PILE.y, t: 0, dur: 0.3, rot: from.rot, s: from.s, discard: true });
    }
    const acting = c.endPlayerTurn();
    queue.push({ delay: 0.55, fn: () => {} });
    for (const e of acting) {
      queue.push({ delay: 0.12, fn: () => { const v = ev.get(e); if (v && e.alive) v.lunge = 0; } });
      queue.push({ delay: 0.16, fn: () => c.enemyAct(e) });
      queue.push({ delay: 0.42, fn: () => {} });
    }
    queue.push({ delay: 0.1, fn: () => { c.endEnemyTurn(); } });
  }
  scene.endTurn = endTurn;
  scene.playCard = (index, enemyIndex) => tryPlay(index, c.enemies[enemyIndex] ?? null);

  // ---- events -> feedback ----
  function offsetFor(unit) {
    const n = stackOffsets.get(unit) ?? 0;
    stackOffsets.set(unit, n + 1);
    return n;
  }
  function consumeEvents() {
    stackOffsets = new Map();
    for (const e of c.events.splice(0)) {
      const u = e.unit;
      const p = u ? unitPos(u) : null;
      switch (e.type) {
        case 'hit': {
          const k = offsetFor(u);
          const big = e.amount >= 12;
          fx.hit(u, 1);
          if (e.lost > 0) {
            fx.number(p.x + k * 22, p.y - k * 26, String(e.lost), u.kind === 'player' ? '#ff4d5e' : '#ffffff', { size: big ? 54 : 42, outline: u.kind === 'player' ? '#2a0008' : '#5a0a10' });
            fx.burst(p.x, p.y, u.kind === 'player' ? '#ff4d5e' : '#ffb347', big ? 26 : 14, big ? 360 : 240);
            fx.kick(big ? 12 : 6);
          }
          if (e.blocked > 0) {
            fx.number(p.x - 40, p.y + 10 - k * 20, e.lost ? `-${e.blocked}` : 'BLOCKED', COLOR.ward, { size: e.lost ? 24 : 30, outline: '#06202e' });
            sfx.block();
          }
          if (e.broke) fx.ring(p.x, p.y, COLOR.ward, 90);
          if (e.lost > 0) sfx.hit(big);
          if (u.kind === 'enemy') { const v = ev.get(u); if (v) v.shake = 0.3; }
          break;
        }
        case 'hp':
          fx.number(p.x + 30, p.y - 20, String(e.amount), e.source === 'scorch' ? COLOR.ember : '#c7e06a', { size: 36 });
          fx.hit(u, 0.6);
          fx.burst(p.x, p.y + 20, COLOR.ember, 10, 160, { lift: 120 });
          sfx.hit(false);
          break;
        case 'scorch':
          fx.embers(p.x, p.y + 40, 60, 14, COLOR.ember);
          sfx.flame();
          break;
        case 'ward':
          fx.number(p.x, p.y - 40 - offsetFor(u) * 22, `+${e.amount}`, COLOR.ward, { size: 30, vy: -120, outline: '#06202e' });
          fx.ring(p.x, p.y, COLOR.ward, 80);
          sfx.ward();
          break;
        case 'status': {
          const def = STATUSES[e.id];
          fx.number(p.x, p.y - 70 - offsetFor(u) * 22, `+${e.amount} ${def.name}`, def.color, { size: 22, vy: -90, vx: 0 });
          if (e.id === 'kindle') { fx.embers(HERO.x + 56, HERO.y - 100, 20, 10, '#ffcf5a'); sfx.kindle(); }
          else if (def.kind === 'debuff') sfx.debuff();
          break;
        }
        case 'heal':
          fx.number(p.x, p.y - 30, `+${e.amount}`, '#8fc25a', { size: 32 });
          fx.burst(p.x, p.y, '#8fc25a', 12, 140, { lift: 120 });
          break;
        case 'death': {
          if (u.kind === 'enemy') {
            const v = ev.get(u);
            if (v) v.dying = 0;
            fx.burst(p.x, p.y, '#e8d6b0', 36, 420, { size: 5 });
            fx.embers(p.x, p.y + 60, 80, 24, '#ffb347');
            fx.kick(10);
            sfx.death();
          }
          break;
        }
        case 'flare':
          if (e.amount > 0) {
            fx.number(HERO.x + 60, HERO.y - 190, `FLARE x${e.amount}`, '#ffd36b', { size: 34, vy: -70, vx: 0, life: 1.4 });
            fx.burst(HERO.x + 56, HERO.y - 100, '#ffb347', 40, 380);
            fx.kick(6);
            sfx.flame();
          }
          break;
        case 'play':
          sfx.snap();
          break;
        case 'power':
          fx.ring(HERO.x, HERO.y - 90, COLOR.violet, 120);
          fx.burst(HERO.x, HERO.y - 90, '#cfa8ff', 22, 260);
          break;
        case 'summon':
          fx.burst(900, 360, '#e8d6b0', 20, 220);
          break;
        case 'draw': {
          vis.set(e.card, { x: DRAW_PILE.x, y: DRAW_PILE.y, rot: -0.4, s: 0.3 });
          break;
        }
        case 'reshuffle':
          fx.number(DRAW_PILE.x + 40, DRAW_PILE.y - 60, 'Reshuffle', '#e8d6b0', { size: 20, vy: -60, vx: 0 });
          break;
        case 'energy':
          fx.number(92, 600, `+${e.amount} Energy`, COLOR.mana, { size: 22, vy: -70, vx: 0 });
          break;
        case 'act':
          if (e.move.dmg) sfx.step();
          break;
        case 'turn':
          if (e.who === 'player') {
            fx.banner(c.turn === 1 ? `Floor ${run.floor()}` : 'Your Turn', '#ffe2a8', c.turn === 1 ? enemyLine() : `Turn ${c.turn}`, 1.1);
            sfx.bell();
            game.announce(`Your turn ${c.turn}. ${c.player.energy} energy.`);
          } else {
            fx.banner('Enemy Turn', '#ff8a7a', '', 0.9);
            sfx.enemyTurn();
          }
          break;
        default:
          break;
      }
    }
  }

  function enemyLine() {
    const names = c.enemies.map((e) => e.name);
    return `${kind === 'boss' ? 'Boss' : kind === 'elite' ? 'Elite' : 'Fight'}: ${[...new Set(names)].join(', ')}`;
  }

  // ---- scene interface ----
  scene.enter = () => {
    if (c.phase === 'start') c.start();
    if (!params.quiet) consumeEvents();
    else c.events.length = 0;
    for (const card of c.hand) if (!vis.has(card)) vis.set(card, { x: DRAW_PILE.x, y: DRAW_PILE.y, rot: -0.4, s: 0.3 });
    enemyLayout();
  };

  scene.update = (dt) => {
    t += dt;
    if (armed > 0) armed -= dt;
    if (queue.length) {
      queueTimer += dt;
      while (queue.length && queueTimer >= queue[0].delay) {
        queueTimer -= queue[0].delay;
        queue.shift().fn();
        if (c.phase === 'won' || c.phase === 'lost') { queue.length = 0; break; }
      }
    } else queueTimer = 0;
    consumeEvents();

    // Ease hand cards toward their slots.
    const slots = handSlots();
    c.hand.forEach((card, i) => {
      const v = vis.get(card) ?? { x: DRAW_PILE.x, y: DRAW_PILE.y, rot: 0, s: 0.3 };
      const slot = slots[i];
      const target = i === selected && dragging ? { x: game.input.mouse.x, y: game.input.mouse.y, rot: 0, s: 0.9 } : slot;
      const k = 1 - Math.exp(-dt * (i === selected && dragging ? 30 : 16));
      v.x = lerp(v.x, target.x, k);
      v.y = lerp(v.y, target.y, k);
      v.rot = lerp(v.rot, target.rot, k);
      v.s = lerp(v.s, target.s, k);
      vis.set(card, v);
    });
    for (const f of flights) f.t += dt / f.dur;
    for (let i = flights.length - 1; i >= 0; i -= 1) {
      if (flights[i].t >= 1) {
        const f = flights[i];
        if (!f.discard) fx.burst(f.x1, f.y1, CARDS[f.card.id].type === 'attack' ? '#ffb347' : '#7fe0e8', 10, 200);
        flights.splice(i, 1);
        vis.delete(f.card);
      }
    }
    enemyLayout();
    for (const [e, v] of ev) {
      v.x = lerp(v.x, v.tx ?? v.x, 1 - Math.exp(-dt * 6));
      v.shown = lerp(v.shown, e.hp, 1 - Math.exp(-dt * 3));
      if (Math.abs(v.shown - e.hp) < 0.3) v.shown = e.hp;
      if (v.dying >= 0) v.dying += dt;
      if (v.lunge >= 0) { v.lunge += dt; if (v.lunge > 0.5) v.lunge = -1; }
      if (v.shake > 0) v.shake -= dt;
    }
    heroView.shown = lerp(heroView.shown, c.player.hp, 1 - Math.exp(-dt * 3));
    const alive = c.living();
    if (alive.length && kbTarget >= alive.length) kbTarget = 0;

    if (!dragging && !queue.length) {
      const h = c.phase === 'player' ? cardAt(game.input.mouse.x, game.input.mouse.y) : -1;
      if (h !== hover && h >= 0) sfx.hover();
      hover = h;
    }

    if ((c.phase === 'won' || c.phase === 'lost') && endTimer < 0 && !queue.length) {
      endTimer = c.phase === 'won' ? 1.3 : 1.6;
      if (c.phase === 'won') { fx.banner(kind === 'boss' ? 'The Taper Gutters Out' : 'Victory', '#ffe2a8', `${c.stats.dealt} damage dealt in ${c.turn} turns`, 1.4); sfx.win(); }
      else { fx.banner('Your Light Fades', '#ff8a7a', '', 1.6); sfx.lose(); }
    }
    if (endTimer >= 0 && !params.frozen) {
      endTimer -= dt;
      if (endTimer < 0) {
        run.finishCombat(c, kind);
        if (c.phase === 'lost') game.goto('end', { won: false, enemy: enemyLine() });
        else if (kind === 'boss') game.goto('end', { won: true });
        else game.goto('reward', { kind });
        endTimer = 99;
      }
    }
  };

  scene.draw = (ctx) => {
    const [sx, sy] = fx.shakeOffset();
    ctx.save();
    ctx.translate(sx, sy);
    drawBackdrop(ctx, run.floor(), t);
    drawTopInfo(ctx);
    drawHero(ctx);
    drawEnemies(ctx);
    ctx.restore();
    drawHud(ctx, run, ui, { hp: c.player.hp, onDeck: () => game.openDeck(run.deck, 'Your deck') });
    drawPilesAndEnergy(ctx);
    drawEndTurn(ctx);
    drawHand(ctx);
    drawTargeting(ctx);
    drawKeywordTips(ctx);
    for (const f of flights) {
      const k = ease.inOut(Math.min(1, f.t));
      const x = lerp(f.x0, f.x1, k);
      const y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * (f.discard ? 40 : 80);
      ctx.save();
      ctx.globalAlpha = f.discard ? 1 - k * 0.5 : 1 - k * 0.3;
      drawCard(ctx, f.card, x, y, { scale: lerp(f.s, f.discard ? 0.25 : 0.5, k), rot: lerp(f.rot, f.discard ? 0.6 : 0, k), preview: f.preview, previewBase: f.previewBase, hits: f.hits, bonus: f.bonus });
      ctx.restore();
    }
    fx.draw(ctx);
  };

  function drawTopInfo(ctx) {
    const inc = c.incoming();
    panel(ctx, 24, 70, 392, 46, { fill: 'rgba(16,10,20,0.82)', stroke: inc.through > 0 ? 'rgba(255,90,74,0.7)' : 'rgba(95,183,232,0.6)' });
    drawGlyph(ctx, 'sword', 48, 93, 22, '#ff5a4a');
    label(ctx, 'INCOMING', 64, 85, { size: 10, color: COLOR.dim, outline: false });
    label(ctx, String(inc.total), 64, 102, { size: 20, weight: '900', color: '#ff7a6a' });
    drawGlyph(ctx, 'shield', 150, 93, 22, COLOR.ward);
    label(ctx, 'YOUR WARD', 166, 85, { size: 10, color: COLOR.dim, outline: false });
    label(ctx, String(inc.ward), 166, 102, { size: 20, weight: '900', color: COLOR.ward });
    label(ctx, inc.through > 0 ? `You take ${inc.through}` : inc.total > 0 ? 'Fully warded' : 'No attacks', 400, 94, { size: 19, align: 'right', family: FONT.title, color: inc.through > 0 ? '#ffb0a0' : '#a8e0ff' });
    if (ui.region({ x: 24, y: 70, w: 392, h: 46 })) ui.tip('Forecast', ['The damage every intent will deal this enemy turn,', 'after Fervor, Dim and Brittle, against your Ward.']);

    // Turn and log.
    panel(ctx, 24, 124, 392, 98, { fill: 'rgba(16,10,20,0.62)', stroke: 'rgba(160,140,180,0.25)' });
    label(ctx, `TURN ${c.turn}`, 38, 140, { size: 13, color: COLOR.gold, outline: false });
    label(ctx, `${c.stats.played} played  ·  ${c.stats.dealt} dealt  ·  ${c.stats.taken} taken`, 404, 140, { size: 12, align: 'right', color: COLOR.dim, outline: false, weight: 'normal' });
    c.log.slice(-4).forEach((line, i, arr) => {
      label(ctx, line, 38, 160 + i * 17, { size: 13, color: i === arr.length - 1 ? '#f3e9d8' : '#a99db3', outline: false, weight: i === arr.length - 1 ? 'bold' : 'normal', maxWidth: 366 });
    });
  }

  function drawHero(ctx) {
    const p = c.player;
    const flash = fx.flashOf(p);
    glow(ctx, HERO.x + 40, HERO.y - 110, 150, 'rgba(255,180,90,0.22)');
    drawFigure(ctx, 'hero', HERO.x, HERO.y, 1.08, t, flash);
    // Kindle gauge: a flame per stack over the lantern.
    const kindle = p.st.kindle || 0;
    if (kindle > 0) {
      const n = Math.min(kindle, 10);
      for (let i = 0; i < n; i += 1) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32;
        const x = HERO.x + 60 + Math.cos(a) * 64;
        const y = HERO.y - 112 + Math.sin(a) * 64 + Math.sin(t * 4 + i) * 2;
        drawGlyph(ctx, 'flame', x, y, 20, '#ffb347');
      }
      label(ctx, `KINDLE ${kindle}`, HERO.x + 60, HERO.y - 196, { size: 16, align: 'center', color: '#ffcf5a' });
    }
    drawHpBar(ctx, p, HERO.x, HERO.y + 14, 170, heroView.shown, { h: 18, size: 14 });
    drawStatuses(ctx, { ...p, st: { ...p.st, kindle: 0 } }, HERO.x, HERO.y + 56, ui);
  }

  function drawEnemies(ctx) {
    const shown = enemyLayout();
    const aimed = currentAim();
    shown.forEach((e, i) => {
      const v = ev.get(e);
      const k = enemyScale(e);
      const feet = enemyFeet(e, i);
      const h = FIGURE_HEIGHT[e.def.art] * k;
      let alpha = 1;
      let sink = 0;
      if (!e.alive) { const d = Math.min(1, v.dying / 0.8); alpha = 1 - d; sink = d * 30; }
      const lunge = v.lunge >= 0 ? -Math.sin(Math.min(1, v.lunge / 0.35) * Math.PI) * 70 : 0;
      const shake = v.shake > 0 ? Math.sin(v.shake * 80) * 6 : 0;
      if (aimed === e) {
        glow(ctx, v.x, feet - h / 2, h * 0.9, 'rgba(255,80,60,0.25)');
        ctx.save();
        ctx.strokeStyle = 'rgba(255,90,74,0.9)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -t * 30;
        ctx.beginPath();
        ctx.ellipse(v.x, feet + 2, 70 * k, 14 * k, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      drawFigure(ctx, e.def.art, v.x + shake, feet + sink, k, t + e.slot * 1.3, fx.flashOf(e), { lunge, flip: false });
      ctx.restore();
      if (!e.alive) return;
      const pv = c.previewIntent(e);
      if (c.phase === 'player' || c.phase === 'enemy') drawIntent(ctx, pv, v.x, feet - h - 36, t, ui);
      label(ctx, e.name, v.x, feet + 14, { size: 14, family: FONT.title, align: 'center', color: e.def.elite ? '#ffb38a' : e.def.boss ? '#ff8a9a' : '#e8d6c0' });
      drawHpBar(ctx, e, v.x, feet + 26, Math.max(110, 120 * k), v.shown);
      drawStatuses(ctx, e, v.x, feet + 64, ui);
    });
  }

  function drawPilesAndEnergy(ctx) {
    // Energy orb.
    const p = c.player;
    const ex = 92;
    const ey = 640;
    glow(ctx, ex, ey, 90, p.energy > 0 ? 'rgba(255,200,80,0.45)' : 'rgba(120,100,80,0.2)');
    const g = ctx.createRadialGradient(ex - 14, ey - 16, 6, ex, ey, 48);
    g.addColorStop(0, p.energy > 0 ? '#fff4c0' : '#8a8070');
    g.addColorStop(0.45, p.energy > 0 ? '#ffb83d' : '#5a5048');
    g.addColorStop(1, p.energy > 0 ? '#8a3a08' : '#2a2420');
    ctx.beginPath();
    ctx.arc(ex, ey, 46, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#2a1404';
    ctx.stroke();
    for (let i = 0; i < p.maxEnergy; i += 1) {
      const a = Math.PI * 0.75 + (i / Math.max(1, p.maxEnergy - 1)) * Math.PI * 0.5 - Math.PI;
      ctx.beginPath();
      ctx.arc(ex + Math.cos(a) * 56, ey + Math.sin(a) * 56, 6, 0, Math.PI * 2);
      ctx.fillStyle = i < p.energy ? '#ffcf5a' : '#3a3030';
      ctx.fill();
    }
    label(ctx, `${p.energy}/${p.maxEnergy}`, ex, ey + 2, { size: 34, weight: '900', align: 'center', color: '#2a1404', outlineColor: 'rgba(255,240,200,0.7)', outlineWidth: 3 });
    label(ctx, 'ENERGY', ex, ey + 62, { size: 14, align: 'center', color: COLOR.mana });
    if (ui.region({ x: ex - 48, y: ey - 48, w: 96, h: 96 })) ui.tip('Energy', [`${p.energy} of ${p.maxEnergy}. Cards cost the number in their gem.`, 'Refills at the start of each turn.'], COLOR.mana);

    // Draw pile.
    for (let i = Math.min(3, c.draw.length) - 1; i >= 0; i -= 1) drawCardBack(ctx, DRAW_PILE.x + i * 3, DRAW_PILE.y - i * 3, 0.3, -0.08);
    pileBadge(ctx, DRAW_PILE.x + 26, DRAW_PILE.y - 30, c.draw.length, 'DRAW');
    if (ui.region({ x: DRAW_PILE.x - 30, y: DRAW_PILE.y - 40, w: 70, h: 80 }, () => game.openDeck(sortedCopy(c.draw), 'Draw pile (shown in no order)'))) ui.tip('Draw pile', [`${c.draw.length} cards. Click to see them.`]);
    // Discard pile.
    if (c.discard.length) {
      const top = c.discard[c.discard.length - 1];
      drawCard(ctx, top, DISCARD_PILE.x, DISCARD_PILE.y, { scale: 0.3, rot: 0.08, dimmed: true });
    } else {
      roundRect(ctx, DISCARD_PILE.x - 22, DISCARD_PILE.y - 32, 45, 64, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.stroke();
    }
    pileBadge(ctx, DISCARD_PILE.x - 26, DISCARD_PILE.y - 30, c.discard.length, 'DISCARD');
    if (ui.region({ x: DISCARD_PILE.x - 30, y: DISCARD_PILE.y - 40, w: 70, h: 80 }, () => game.openDeck(c.discard.slice(), 'Discard pile'))) ui.tip('Discard pile', [`${c.discard.length} cards. Reshuffled into the draw pile when it runs out.`]);
    if (c.exhaust.length) label(ctx, `Exhausted ${c.exhaust.length}`, DISCARD_PILE.x - 70, DISCARD_PILE.y + 40, { size: 11, align: 'center', color: COLOR.dim });
  }

  function pileBadge(ctx, x, y, n, word) {
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#16101c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c9a25a';
    ctx.stroke();
    label(ctx, String(n), x, y + 1, { size: 17, weight: '900', align: 'center' });
    label(ctx, word, x, y + 72, { size: 11, align: 'center', color: COLOR.dim });
  }

  function drawEndTurn(ctx) {
    const p = c.player;
    const playable = c.phase === 'player' && c.hand.some((card) => c.canPlay(card));
    const busy = c.phase !== 'player' || queue.length > 0;
    const sub = busy ? 'Enemies acting...' : armed > 0 ? 'Press again to end' : playable ? `${p.energy} Energy unspent  ·  E` : 'Press E';
    ui.button(ctx, END_BTN, busy ? 'Enemy Turn' : armed > 0 ? 'End anyway?' : 'End Turn', () => confirmEndTurn(), {
      primary: true, disabled: busy, hot: !busy && (!playable || armed > 0), hotColor: armed > 0 ? '#ff5a4a' : undefined, sub, subColor: playable ? '#ffcf5a' : '#c9bfd2', size: 22,
    });
  }

  function drawHand(ctx) {
    const slots = handSlots();
    const order = c.hand.map((_, i) => i).filter((i) => i !== hover && i !== selected);
    if (hover >= 0 && hover !== selected) order.push(hover);
    if (selected >= 0) order.push(selected);
    for (const i of order) {
      const card = c.hand[i];
      const v = vis.get(card) ?? slots[i];
      const affordable = c.canPlay(card) || c.phase !== 'player';
      const aim = i === selected ? currentAim() : null;
      const attack = CARDS[card.id].type === 'attack';
      const preview = attack ? c.previewCardDamage(card, aim) : undefined;
      const previewBase = attack ? c.previewCardBase(card, aim) : undefined;
      drawCard(ctx, card, v.x, v.y, {
        scale: v.s, rot: v.rot, cost: c.effectiveCost(card), affordable, preview, previewBase, hits: c.previewHits(card), bonus: c.previewFirstBonus(card),
        glow: i === selected ? '#ff6a4a' : affordable && c.phase === 'player' ? (i === hover ? '#ffe2a8' : 'rgba(255,200,120,0.55)') : undefined,
        dimmed: !affordable,
      });
      if (i < 10 && c.phase === 'player' && !dragging && i !== hover && i !== selected) {
        // The number key that plays it, on the top edge above the title.
        const kx = v.x + Math.cos(v.rot) * 60 * v.s + Math.sin(v.rot) * 106 * v.s;
        const ky = v.y + Math.sin(v.rot) * 60 * v.s - Math.cos(v.rot) * 106 * v.s;
        ctx.beginPath();
        ctx.arc(kx, ky, 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(12,8,16,0.85)';
        ctx.fill();
        label(ctx, String((i + 1) % 10), kx, ky + 1, { size: 12, align: 'center', color: '#e8d6b0', outline: false });
      }
    }
  }

  /** Beside the hovered card: what each keyword on it means, so a combo reads without leaving the hand. */
  function drawKeywordTips(ctx) {
    if (hover < 0 || dragging || selected >= 0) return;
    const card = c.hand[hover];
    const v = card && vis.get(card);
    if (!v) return;
    const text = cardText(card);
    const words = Object.keys(KEYWORD_TIPS).filter((k) => new RegExp(`\\b${k}`).test(text));
    if (CARDS[card.id].exhaust) words.push('Exhaust');
    if (!words.length) return;
    const w = 250;
    const right = v.x + (CARD_W / 2) * v.s + 12;
    const x = right + w > 1270 ? v.x - (CARD_W / 2) * v.s - 12 - w : right;
    let y = v.y - (CARD_H / 2) * v.s + 44;  // below the enemy name and HP bar
    ctx.save();
    for (const word of [...new Set(words)]) {
      const lines = wrap(ctx, KEYWORD_TIPS[word], w - 20, font(12, 'normal'));
      const h = 26 + lines.length * 15;
      panel(ctx, x, y, w, h, { fill: 'rgba(14,10,20,0.94)', stroke: KEYWORDS[word] ?? COLOR.gold, r: 8 });
      label(ctx, word, x + 10, y + 13, { size: 14, color: KEYWORDS[word] ?? COLOR.gold, outline: false });
      lines.forEach((line, i) => label(ctx, line, x + 10, y + 31 + i * 15, { size: 12, weight: 'normal', color: '#e9dfcf', outline: false }));
      y += h + 6;
    }
    ctx.restore();
  }

  function wrap(ctx, text, width, f) {
    ctx.font = f;
    const out = [];
    let line = '';
    for (const word of text.split(' ')) {
      const trial = line ? `${line} ${word}` : word;
      if (ctx.measureText(trial).width > width && line) { out.push(line); line = word; } else line = trial;
    }
    if (line) out.push(line);
    return out;
  }

  function currentAim() {
    if (selected < 0) return null;
    const card = c.hand[selected];
    if (!card || !c.needsTarget(card)) return null;
    if (keyboardAim) return c.living()[kbTarget % Math.max(1, c.living().length)] ?? null;
    return enemyAt(game.input.mouse.x, game.input.mouse.y);
  }

  function drawTargeting(ctx) {
    if (selected < 0) return;
    const card = c.hand[selected];
    if (!card) return;
    const v = vis.get(card);
    if (!v) return;
    if (!c.needsTarget(card)) {
      if (dragging && game.input.mouse.y < PLAY_LINE) label(ctx, 'Release to play', 640, PLAY_LINE - 20, { size: 18, align: 'center', color: '#ffe2a8' });
      return;
    }
    const aim = currentAim();
    const sx = dragging ? v.x : v.x;
    const sy = dragging ? v.y - 40 : v.y - (CARD_H / 2) * v.s;
    let tx = game.input.mouse.x;
    let ty = game.input.mouse.y;
    if (aim) { const pos = unitPos(aim); tx = pos.x; ty = pos.y; }
    const cx = (sx + tx) / 2;
    const cy = Math.min(sy, ty) - 120;
    ctx.save();
    ctx.strokeStyle = aim ? '#ff5a4a' : 'rgba(255,200,170,0.8)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.setLineDash([2, 14]);
    ctx.lineDashOffset = -t * 60;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(ty - cy, tx - cx);
    ctx.translate(tx, ty);
    ctx.rotate(a);
    ctx.fillStyle = aim ? '#ff5a4a' : 'rgba(255,200,170,0.9)';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-16, -13);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-16, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (aim) {
      const per = c.previewCardDamage(card, aim);
      if (per !== null) {
        // The total this card would deal, beside the arrowhead (away from the hit numbers rising off the target).
        const hits = c.previewHits(card);
        const bonus = c.previewFirstBonus(card);
        const pos = unitPos(aim);
        const left = pos.x > 1060;
        const x = pos.x + (left ? -58 : 58);
        label(ctx, `${per * hits + bonus} dmg`, x, pos.y + 4, { size: 20, align: left ? 'right' : 'left', color: '#ffd0c0' });
        const detail = [hits > 1 ? `${per}x${hits}${bonus ? `+${bonus}` : ''}` : '', aim.block ? `${aim.block} Ward first` : ''].filter(Boolean).join(' · ');
        if (detail) label(ctx, detail, x, pos.y + 26, { size: 13, align: left ? 'right' : 'left', color: '#e8c8b8' });
      }
    }
  }

  /** Same answer whichever way a card too dear for the Energy left was tried: mouse, key or drag. */
  function denyEnergy() {
    sfx.deny();
    fx.number(640, 560, 'Not enough Energy', COLOR.mana, { size: 22, vy: -60, vx: 0 });
  }

  function sortedCopy(cards) {
    return cards.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  }

  // ---- input ----
  scene.onDown = (x, y) => {
    if (c.phase !== 'player' || queue.length) { ui.click(x, y); return; }
    if (selected >= 0 && !dragging) {
      const card = c.hand[selected];
      if (c.needsTarget(card)) {
        const e = enemyAt(x, y);
        if (e) { tryPlay(selected, e); return; }
      } else if (y < PLAY_LINE) { tryPlay(selected, null); return; }
    }
    const i = cardAt(x, y);
    if (i >= 0) {
      if (!c.canPlay(c.hand[i])) { denyEnergy(); return; }
      selected = i;
      dragging = true;
      keyboardAim = false;
      dragFrom = { x, y };
      sfx.pick();
      return;
    }
    if (ui.click(x, y)) return;
    selected = -1;
  };

  scene.onUp = (x, y) => {
    if (!dragging) return;
    dragging = false;
    const moved = Math.hypot(x - dragFrom.x, y - dragFrom.y) > 24;
    const card = c.hand[selected];
    if (!card) { selected = -1; return; }
    if (c.needsTarget(card)) {
      const e = enemyAt(x, y);
      if (e) tryPlay(selected, e);
      else if (moved) selected = -1;
    } else if (y < PLAY_LINE && moved) tryPlay(selected, null);
    else if (moved) selected = -1;
  };

  scene.onKey = (key) => {
    if (key === 'e' || key === 'E') { confirmEndTurn(); return; }
    if (key === 'd' || key === 'D') { game.openDeck(run.deck, 'Your deck'); return; }
    if (c.phase !== 'player' || queue.length) return;
    if (/^[0-9]$/.test(key)) {
      const i = key === '0' ? 9 : Number(key) - 1;
      if (i >= c.hand.length) return;
      if (selected === i) { tryPlay(i, c.needsTarget(c.hand[i]) ? c.living()[kbTarget % c.living().length] : null); return; }
      if (!c.canPlay(c.hand[i])) { denyEnergy(); return; }
      selected = i;
      keyboardAim = true;
      dragging = false;
      sfx.pick();
      return;
    }
    if (key === 'ArrowRight' || key === 'Tab' || key === 'ArrowLeft') {
      const n = c.living().length;
      kbTarget = (kbTarget + (key === 'ArrowLeft' ? n - 1 : 1)) % Math.max(1, n);
      keyboardAim = true;
      sfx.hover();
      return;
    }
    if ((key === 'Enter' || key === ' ') && selected >= 0) {
      tryPlay(selected, c.needsTarget(c.hand[selected]) ? c.living()[kbTarget % c.living().length] : null);
      return;
    }
    if (key === 'Escape') { selected = -1; dragging = false; }
  };

  /** For staged screenshots: lift a card and aim it at an enemy. */
  scene.stage = ({ select, aim }) => {
    if (select !== undefined) { selected = select; keyboardAim = aim !== undefined; if (aim !== undefined) kbTarget = Math.max(0, c.living().indexOf(c.enemies[aim])); }
  };
  scene.settle = () => {
    const slots = handSlots();
    c.hand.forEach((card, i) => vis.set(card, { ...slots[i] }));
    enemyLayout();
    for (const [e, v] of ev) { v.x = v.tx; v.shown = e.hp; }
    heroView.shown = c.player.hp;
  };
  scene.flushEvents = consumeEvents;
  return scene;
}
