// The rooms without a fight: the Hearth (rest to heal, or temper a card), the Omen (a short scene with choices)
// and the Cache (a charm and a little gold). Each shows its art, its choices as buttons (keys 1-2) and moves on.

import { COLOR, FONT } from '../core/config.js';
import { CHARMS } from '../data/charms.js';
import { drawBackdrop } from '../view/backdrop.js';
import { drawHud } from '../view/hud.js';
import { drawGlyph } from '../view/glyphs.js';
import { drawFigure } from '../view/figures.js';
import { label, panel, glow } from '../view/canvas.js';

function frame(ctx, game, t, title, sub) {
  drawBackdrop(ctx, game.run.floor(), t);
  ctx.fillStyle = 'rgba(8,6,12,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  drawHud(ctx, game.run, game.ui, { onDeck: () => game.openDeck(game.run.deck, 'Your deck') });
  label(ctx, title, 640, 112, { size: 44, family: FONT.title, align: 'center', color: '#ffe2a8' });
  if (sub) label(ctx, sub, 640, 150, { size: 16, align: 'center', color: COLOR.dim });
}

function campfire(ctx, x, y, t, s = 1) {
  glow(ctx, x, y - 40 * s, 220 * s, 'rgba(255,170,80,0.45)');
  ctx.fillStyle = '#5a3a24';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.25);
  ctx.fillRect(-70 * s, -8 * s, 140 * s, 16 * s);
  ctx.rotate(-0.5);
  ctx.fillRect(-70 * s, -8 * s, 140 * s, 16 * s);
  ctx.restore();
  for (let i = 0; i < 3; i += 1) {
    const f = 1 + Math.sin(t * (8 + i * 3) + i) * 0.12;
    drawGlyph(ctx, 'flame', x + (i - 1) * 24 * s, y - (40 + (i === 1 ? 20 : 0)) * s * f, (60 + (i === 1 ? 40 : 0)) * s * f, i === 1 ? '#ffb347' : '#ff7a3d');
  }
}

export function createHearthScene(game) {
  const { run, fx, sfx, ui } = game;
  let t = 0;
  let done = false;
  let result = '';
  const scene = { name: 'hearth' };
  const heal = run.restAmount();

  function rest() {
    if (done) return;
    done = true;
    const before = run.hp;
    run.heal(heal);
    result = `You rest by the fire and recover ${run.hp - before} HP.`;
    fx.number(640, 420, `+${run.hp - before}`, '#8fc25a', { size: 48 });
    fx.embers(640, 520, 160, 40);
    sfx.kindle();
  }
  function temper() {
    if (done) return;
    const pool = run.deck.filter((c) => !c.up);
    if (!pool.length) { sfx.deny(); game.announce('Every card is already tempered.'); fx.number(640, 420, 'Every card is tempered', '#ff9a8a', { size: 26 }); return; }
    game.pickCard(pool, 'Temper a card: choose one to upgrade', (card) => {
      run.upgradeCard(card.uid);
      done = true;
      result = `${run.deckLabel(card)} is tempered.`;
      fx.burst(640, 420, '#9dff8a', 30, 300);
      sfx.ward();
    }, { preview: 'upgrade' });
  }

  scene.update = (dt) => { t += dt; if (Math.random() < dt * 8) fx.embers(640, 540, 120, 1); };
  scene.draw = (ctx) => {
    frame(ctx, game, t, 'A Quiet Hearth', 'A rare warm room. Rest, or work your craft.');
    campfire(ctx, 640, 560, t, 1.2);
    drawFigure(ctx, 'hero', 420, 600, 1, t);
    if (!done) {
      ui.button(ctx, { x: 330, y: 640, w: 280, h: 70 }, `Rest  (heal ${heal})`, rest, { primary: true, sub: `1  ·  HP ${run.hp}/${run.maxHp}`, size: 22 });
      ui.button(ctx, { x: 670, y: 640, w: 280, h: 70 }, 'Temper a card', temper, { sub: '2  ·  upgrade one card', size: 22, color: '#2a6a4a' });
    } else {
      label(ctx, result, 640, 650, { size: 20, align: 'center', family: FONT.title });
      ui.button(ctx, { x: 530, y: 690, w: 220, h: 52 }, 'Continue', () => game.goto('map'), { primary: true, hot: true, sub: 'Enter' });
    }
    fx.draw(ctx);
  };
  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => {
    if (key === '1' && !done) rest();
    else if (key === '2' && !done) temper();
    else if (key === 'Enter' && done) game.goto('map');
  };
  return scene;
}

export function createOmenScene(game) {
  const { run, fx, sfx, ui } = game;
  const omen = run.rollOmen();
  let t = 0;
  let result = null;
  const scene = { name: 'omen' };

  function choose(ch) {
    if (result) return;
    if (ch.can && !ch.can(run)) { sfx.deny(); return; }
    if (ch.pick) {
      const pool = ch.pick === 'upgrade' ? run.deck.filter((c) => !c.up) : run.deck;
      if (!pool.length) { sfx.deny(); game.announce('No card can take that.'); fx.number(640, 420, 'No card can take that', '#ff9a8a', { size: 26 }); return; }
      game.pickCard(pool, ch.pick === 'upgrade' ? 'Choose a card to upgrade' : 'Choose a card to remove', (card) => {
        if (ch.pick === 'upgrade') { run.upgradeCard(card.uid); result = `${run.deckLabel(card)} glows anew.`; }
        else { run.removeCard(card.uid); result = `You leave ${run.deckLabel(card)} on the altar.`; }
        sfx.ward();
      }, { preview: ch.pick });
      return;
    }
    result = ch.apply(run);
    fx.burst(640, 360, '#b48cff', 26, 260);
    sfx.kindle();
  }

  scene.update = (dt) => { t += dt; };
  scene.draw = (ctx) => {
    frame(ctx, game, t, omen.title, 'An Omen');
    panel(ctx, 290, 190, 700, 300, { fill: 'rgba(16,12,22,0.9)', stroke: 'rgba(180,140,255,0.5)' });
    glow(ctx, 640, 300, 160, 'rgba(180,140,255,0.25)');
    if (omen.art === 'moth') drawFigure(ctx, 'moth', 640, 380, 1.3, t);
    else if (omen.art === 'forge' || omen.art === 'font') campfire(ctx, 640, 360, t, 0.8);
    else drawGlyph(ctx, omen.art === 'chapel' ? 'bell' : 'chest', 640, 300, 110, '#c9a25a');
    label(ctx, omen.text, 640, 440, { size: 17, align: 'center', family: FONT.title, color: '#e8d6c0', maxWidth: 660 });
    if (!result) {
      omen.choices.forEach((ch, i) => {
        const ok = !ch.can || ch.can(run);
        ui.button(ctx, { x: 330 + i * 320, y: 530, w: 300, h: 74 }, `${i + 1}. ${ch.label}`, () => choose(ch), { sub: ch.hint, disabled: !ok, size: 20, color: i === 0 ? '#5a3a8a' : '#3a3046' });
      });
    } else {
      label(ctx, result, 640, 560, { size: 20, align: 'center', family: FONT.title, color: '#ffe2a8' });
      ui.button(ctx, { x: 530, y: 610, w: 220, h: 52 }, 'Continue', () => game.goto('map'), { primary: true, hot: true, sub: 'Enter' });
    }
    fx.draw(ctx);
  };
  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => {
    if (!result && /^[1-9]$/.test(key) && omen.choices[Number(key) - 1]) choose(omen.choices[Number(key) - 1]);
    else if (key === 'Enter' && result) game.goto('map');
  };
  return scene;
}

export function createCacheScene(game) {
  const { run, fx, sfx, ui } = game;
  const charm = run.rollCharm();
  const gold = run.rng.loot.int(20, 35);
  let opened = false;
  let t = 0;
  const scene = { name: 'cache' };

  function open() {
    if (opened) return;
    opened = true;
    if (charm) run.gainCharm(charm);
    run.addGold(gold);
    fx.burst(640, 380, COLOR.gold, 40, 360);
    fx.number(640, 300, `+${gold} gold`, COLOR.gold, { size: 30 });
    sfx.coin();
  }

  scene.update = (dt) => { t += dt; };
  scene.draw = (ctx) => {
    frame(ctx, game, t, 'A Hidden Cache', 'Behind a loose stone, something glints.');
    glow(ctx, 640, 400, 200, opened ? 'rgba(245,193,92,0.5)' : 'rgba(245,193,92,0.2)');
    drawGlyph(ctx, 'chest', 640, 420, 170, opened ? '#f5c15c' : '#a07a3a');
    if (opened && charm) {
      const ch = CHARMS[charm];
      drawGlyph(ctx, ch.glyph, 640, 300 + Math.sin(t * 2) * 6, 70, ch.color);
      label(ctx, ch.name, 640, 540, { size: 26, family: FONT.title, align: 'center', color: ch.color });
      label(ctx, ch.desc, 640, 572, { size: 16, align: 'center', color: '#e8d6c0' });
    }
    if (!opened) ui.button(ctx, { x: 530, y: 610, w: 220, h: 58 }, 'Open it', open, { primary: true, hot: true, sub: 'Enter', size: 22 });
    else ui.button(ctx, { x: 530, y: 610, w: 220, h: 52 }, 'Continue', () => game.goto('map'), { primary: true, sub: 'Enter' });
    fx.draw(ctx);
  };
  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => {
    if (key === 'Enter' || key === ' ') { if (!opened) open(); else game.goto('map'); }
  };
  return scene;
}
