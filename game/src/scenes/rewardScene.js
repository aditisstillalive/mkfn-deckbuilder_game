// After a won fight: the spoils. Gold (and a charm from an Elite) are collected with a click; then pick one of
// three cards for the deck, each tagged with how it fits what you already carry, or skip. Keys 1-3, X, Enter.

import { COLOR, FONT } from '../core/config.js';
import { CARDS } from '../data/cards.js';
import { CHARMS } from '../data/charms.js';
import { deckSummary } from '../rules/run.js';
import { drawBackdrop } from '../view/backdrop.js';
import { drawCard } from '../view/cardView.js';
import { drawHud } from '../view/hud.js';
import { drawGlyph } from '../view/glyphs.js';
import { label, labelWrapped, panel, roundRect, lerp, ease } from '../view/canvas.js';

const TAG_NAMES = { kindle: 'Kindle', flare: 'Flare', scorch: 'Scorch', ward: 'Ward' };

export function createRewardScene(game, params) {
  const { run, fx, sfx, ui } = game;
  const kind = params.kind;
  const gold = params.gold ?? run.goldFor(kind);
  const charm = params.charm !== undefined ? params.charm : kind === 'elite' ? run.rollCharm() : null;
  const choices = params.choices ?? run.cardChoices(kind);
  let goldTaken = false;
  let charmTaken = !charm;
  let cardDone = false;
  let takenId = null;
  let hover = -1;
  let t = 0;
  const scene = { name: 'reward' };
  const cardX = (i) => 400 + i * 240;
  const CARD_Y = 470;

  function takeGold() {
    if (goldTaken) return;
    goldTaken = true;
    run.addGold(gold);
    fx.number(250, 210, `+${gold}`, COLOR.gold, { size: 36, vy: -80 });
    sfx.coin();
  }
  function takeCharm() {
    if (charmTaken) return;
    charmTaken = true;
    run.gainCharm(charm);
    fx.burst(250, 270, CHARMS[charm].color, 26, 260);
    sfx.kindle();
  }
  function takeCard(i) {
    if (cardDone || !choices[i]) return;
    cardDone = true;
    takenId = choices[i];
    run.addCard(takenId);
    fx.burst(cardX(i), CARD_Y, '#ffe2a8', 34, 320);
    fx.number(cardX(i), CARD_Y - 150, 'Added to deck', '#ffe2a8', { size: 24, vy: -60, vx: 0 });
    sfx.snap();
    game.announce(`${CARDS[takenId].name} added to your deck.`);
  }
  function finish() {
    takeGold();
    takeCharm();
    game.goto('map');
  }

  /** How a card fits the deck: the tags it shares with cards already in it. */
  function fitLine(id) {
    const tags = CARDS[id].tags || [];
    const counts = {};
    for (const card of run.deck) for (const tg of CARDS[card.id].tags || []) counts[tg] = (counts[tg] || 0) + 1;
    const fits = tags.filter((tg) => counts[tg]).map((tg) => `${TAG_NAMES[tg]} x${counts[tg]}`);
    return fits.length ? `Fits your ${fits.join(', ')}` : tags.length ? `Starts a ${TAG_NAMES[tags[0]]} plan` : 'A solid basic';
  }

  /** The deck's plans: how many cards feed each combo, and which reward would add to it. */
  function drawPlans(ctx, x, y) {
    const counts = { kindle: 0, flare: 0, scorch: 0, ward: 0 };
    for (const card of run.deck) for (const tg of CARDS[card.id].tags || []) counts[tg] += 1;
    const colors = { kindle: '#ffb347', flare: '#ffd36b', scorch: '#ff7a3d', ward: '#7fd0ff' };
    const lines = { kindle: 'build stacks', flare: 'spend them', scorch: 'burn over time', ward: 'block, then ram' };
    panel(ctx, x, y, 260, 214, { fill: 'rgba(16,12,22,0.9)', stroke: 'rgba(201,162,90,0.5)' });
    label(ctx, 'YOUR PLANS', x + 130, y + 22, { size: 13, align: 'center', color: COLOR.gold, outline: false });
    Object.keys(counts).forEach((tg, i) => {
      const cy = y + 54 + i * 40;
      const offered = choices.some((id) => (CARDS[id].tags || []).includes(tg));
      label(ctx, TAG_NAMES[tg], x + 16, cy - 7, { size: 15, color: colors[tg], outline: false });
      label(ctx, lines[tg], x + 16, cy + 10, { size: 11, color: COLOR.dim, outline: false, weight: 'normal' });
      for (let k = 0; k < 8; k += 1) {
        roundRect(ctx, x + 118 + k * 15, cy - 8, 12, 16, 3);
        ctx.fillStyle = k < counts[tg] ? colors[tg] : 'rgba(255,255,255,0.08)';
        ctx.fill();
      }
      if (offered && !cardDone) label(ctx, '+', x + 118 + Math.min(8, counts[tg]) * 15 + 4, cy, { size: 18, color: '#9dff8a' });
    });
  }

  scene.enter = () => game.announce('Victory. Choose a card reward.');
  scene.update = (dt) => {
    t += dt;
    hover = -1;
    if (!cardDone) {
      for (let i = 0; i < choices.length; i += 1) {
        if (Math.abs(game.input.mouse.x - cardX(i)) < 85 && Math.abs(game.input.mouse.y - CARD_Y) < 130) hover = i;
      }
    }
  };

  scene.draw = (ctx) => {
    drawBackdrop(ctx, run.floor(), t);
    ctx.fillStyle = 'rgba(8,6,12,0.62)';
    ctx.fillRect(0, 0, 1280, 800);
    drawHud(ctx, run, ui, { onDeck: () => game.openDeck(run.deck, 'Your deck') });
    label(ctx, kind === 'elite' ? 'Elite Vanquished' : 'Victory', 640, 104, { size: 44, family: FONT.title, align: 'center', color: '#ffe2a8' });
    label(ctx, `Floor ${run.floor()} cleared  ·  ${run.stats.fights} fights won  ·  ${run.stats.dealt} damage dealt this run`, 640, 142, { size: 15, align: 'center', color: COLOR.dim });

    // Spoils column.
    panel(ctx, 60, 182, 260, 250, { fill: 'rgba(16,12,22,0.9)', stroke: 'rgba(201,162,90,0.5)' });
    label(ctx, 'SPOILS', 190, 206, { size: 13, align: 'center', color: COLOR.gold, outline: false });
    const gr = { x: 76, y: 224, w: 228, h: 56 };
    const gh = !goldTaken && ui.region(gr, takeGold);
    roundRect(ctx, gr.x, gr.y, gr.w, gr.h, 10);
    ctx.fillStyle = goldTaken ? 'rgba(255,255,255,0.03)' : gh ? 'rgba(245,193,92,0.25)' : 'rgba(245,193,92,0.12)';
    ctx.fill();
    drawGlyph(ctx, 'coin', 106, 252, 30, goldTaken ? COLOR.faint : COLOR.gold);
    label(ctx, goldTaken ? 'Gold taken' : `${gold} Gold`, 130, 252, { size: 20, color: goldTaken ? COLOR.faint : COLOR.gold });
    if (charm) {
      const ch = CHARMS[charm];
      const cr = { x: 76, y: 292, w: 228, h: 76 };
      const chh = !charmTaken && ui.region(cr, takeCharm);
      roundRect(ctx, cr.x, cr.y, cr.w, cr.h, 10);
      ctx.fillStyle = charmTaken ? 'rgba(255,255,255,0.03)' : chh ? 'rgba(167,123,240,0.3)' : 'rgba(167,123,240,0.15)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(108, 330, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#2a2232';
      ctx.fill();
      ctx.strokeStyle = ch.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawGlyph(ctx, ch.glyph, 108, 330, 24, ch.color);
      label(ctx, charmTaken ? `${ch.name} (taken)` : ch.name, 136, 310, { size: 16, color: ch.color, maxWidth: 160 });
      labelWrapped(ctx, ch.desc, 136, 332, 160, { size: 11, lineHeight: 13, maxLines: 3, color: '#d8cdbf', outline: false, weight: 'normal' });
      if (chh) ui.tip(ch.name, [ch.desc, 'Click to take this charm.'], ch.color);
    }
    const sum = deckSummary(run.deck);
    label(ctx, `Deck ${sum.total}: ${sum.attack} attacks · ${sum.skill} skills · ${sum.power} powers`, 190, 410, { size: 12, align: 'center', color: COLOR.dim, outline: false });
    drawPlans(ctx, 60, 448);

    // Card choices.
    label(ctx, cardDone ? 'Card taken' : 'Choose a card for your deck', 760, 214, { size: 22, family: FONT.title, align: 'center', color: '#f3e9d8' });
    choices.forEach((id, i) => {
      const card = { id, up: false, uid: -1 - i };
      const isTaken = cardDone && takenId === id;
      const lifted = hover === i ? 1 : 0;
      const y = CARD_Y - lifted * 16 + Math.sin(t * 2 + i) * 3;
      const sc = 1.22 + lifted * 0.08;
      ctx.save();
      if (cardDone && !isTaken) ctx.globalAlpha = 0.3;
      drawCard(ctx, card, cardX(i), y, { scale: sc, glow: hover === i ? '#ffe2a8' : isTaken ? '#9dff8a' : CARDS[id].rarity === 'rare' ? 'rgba(245,193,92,0.7)' : undefined });
      ctx.restore();
      ui.region({ x: cardX(i) - 92, y: CARD_Y - 130, w: 184, h: 260 }, () => takeCard(i));
      label(ctx, `${i + 1}`, cardX(i), CARD_Y + 150, { size: 14, align: 'center', color: COLOR.faint });
      label(ctx, fitLine(id), cardX(i), CARD_Y + 172, { size: 14, align: 'center', color: '#ffcf8a', maxWidth: 220 });
      label(ctx, `${CARDS[id].rarity}`, cardX(i), CARD_Y + 192, { size: 12, align: 'center', color: COLOR.dim, outline: false });
    });

    if (!cardDone) ui.button(ctx, { x: 640, y: 714, w: 170, h: 48 }, 'Skip card', () => { cardDone = true; }, { sub: 'X', size: 17 });
    ui.button(ctx, { x: 830, y: 714, w: 220, h: 48 }, 'Continue', finish, { primary: true, hot: cardDone, sub: 'Enter', size: 19 });
    fx.draw(ctx);
  };

  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => {
    if (/^[1-3]$/.test(key) && choices[Number(key) - 1]) takeCard(Number(key) - 1);
    else if (key === 'x' || key === 'X') cardDone = true;
    else if (key === 'g' || key === 'G') takeGold();
    else if (key === 'Enter') finish();
    else if (key === 'd' || key === 'D') game.openDeck(run.deck, 'Your deck');
  };
  scene.stage = ({ hoverCard, gold: g }) => { if (g) takeGold(); if (hoverCard !== undefined) game.input.mouse.x = cardX(hoverCard); };
  return scene;
}
