// The combat rules: piles, energy, the damage pipeline, statuses, card play and the enemy turn. Pure logic with
// no drawing: every change also pushes an event (hit, ward, status, death, draw, ...) that the combat scene
// turns into numbers, shakes and sounds. The scene paces the enemy turn by calling enemyAct one enemy at a time.

import { CARDS, cardCost, cardExhausts, cardValues, cardName } from '../data/cards.js';
import { ENEMIES, intentKind } from '../data/enemies.js';
import { CHARMS } from '../data/charms.js';
import { RUN } from '../core/config.js';

const MAX_HAND = 10;
const MAX_ENEMIES = 4;

/** A fight between the run's warden and the given enemies. */
export function createCombat(run, enemyIds, rng) {
  const c = {
    rng,
    run,
    turn: 0,
    phase: 'start',
    player: { kind: 'player', name: 'Wickwarden', hp: run.hp, maxHp: run.maxHp, block: 0, st: {}, energy: 0, maxEnergy: RUN.energy },
    enemies: [],
    draw: [],
    hand: [],
    discard: [],
    exhaust: [],
    events: [],
    log: [],
    stats: { dealt: 0, taken: 0, played: 0, biggest: 0, turns: 0 },
    firstAttackDone: false,
    charms: run.charms.map((id) => CHARMS[id]),
  };

  const emit = (event) => c.events.push(event);
  const note = (line) => { c.log.push(line); if (c.log.length > 6) c.log.shift(); };
  const living = () => c.enemies.filter((e) => e.alive);

  function makeEnemy(id, slot) {
    const def = ENEMIES[id];
    const hp = rng.int(def.hp[0], def.hp[1]);
    return { kind: 'enemy', id, def, name: def.name, hp, maxHp: hp, block: 0, st: {}, alive: true, slot, turns: 0, last: null, intent: null, intentKey: null, born: 0 };
  }

  function chooseIntent(e) {
    e.intentKey = e.def.pattern(e, e.turns, rng);
    e.intent = e.def.moves[e.intentKey];
  }

  // ---- the damage pipeline ----
  /** What one hit of `base` from src to tgt deals after Fervor, Dim and Brittle (before Ward). */
  function attackDamage(src, tgt, base) {
    let v = base + (src.st.fervor || 0);
    if (src.st.dim) v = Math.floor(v * 0.75);
    if (tgt.st.brittle) v = Math.floor(v * 1.5);
    return Math.max(0, v);
  }

  function loseHp(unit, amount, source) {
    if (amount <= 0 || unit.hp <= 0) return 0;
    const lost = Math.min(unit.hp, amount);
    unit.hp -= lost;
    if (unit.kind === 'player') c.stats.taken += lost;
    else c.stats.dealt += lost;
    emit({ type: 'hp', unit, amount: lost, source });
    checkDeath(unit);
    return lost;
  }

  function dealHit(src, tgt, base, extra = 0) {
    if (!tgt.alive && tgt.kind === 'enemy') return 0;
    if (tgt.hp <= 0) return 0;
    const v = attackDamage(src, tgt, base) + extra;
    const blocked = Math.min(tgt.block, v);
    tgt.block -= blocked;
    const lost = Math.min(tgt.hp, v - blocked);
    tgt.hp -= lost;
    if (tgt.kind === 'player') c.stats.taken += lost;
    else { c.stats.dealt += lost; c.stats.biggest = Math.max(c.stats.biggest, v); }
    emit({ type: 'hit', unit: tgt, from: src, amount: v, lost, blocked, broke: blocked > 0 && tgt.block === 0 });
    checkDeath(tgt);
    // A snuffed foe's thorns no longer prick.
    if (tgt.st.bristle && tgt.hp > 0 && src.hp > 0) loseHp(src, tgt.st.bristle, 'bristle');
    return lost;
  }

  function checkDeath(unit) {
    if (unit.hp > 0) return;
    if (unit.kind === 'enemy' && unit.alive) {
      unit.alive = false;
      unit.block = 0;
      emit({ type: 'death', unit });
      note(`${unit.name} is snuffed out.`);
      if (living().length === 0) c.phase = 'won';
    } else if (unit.kind === 'player' && c.phase !== 'lost') {
      c.phase = 'lost';
      emit({ type: 'death', unit });
    }
  }

  function gainWard(unit, n) {
    if (n <= 0) return;
    unit.block += n;
    emit({ type: 'ward', unit, amount: n });
  }

  function applyStatus(unit, id, n, raw = false) {
    if (n <= 0 || unit.hp <= 0) return;
    if (id === 'scorch' && unit.kind === 'enemy' && !raw && c.player.st.emberpact) n += c.player.st.emberpact;
    unit.st[id] = (unit.st[id] || 0) + n;
    emit({ type: 'status', unit, id, amount: n });
  }

  function gainKindle(n) {
    if (n <= 0) return;
    applyStatus(c.player, 'kindle', n);
    for (const charm of c.charms) if (charm.kindleGained) charm.kindleGained(c, n);
  }

  function heal(unit, n) {
    const healed = Math.min(n, unit.maxHp - unit.hp);
    if (healed <= 0) return;
    unit.hp += healed;
    emit({ type: 'heal', unit, amount: healed });
  }

  /** Scorch at the start of its owner's turn: HP loss ignoring Ward, then one stack fades. */
  function tickScorch(unit) {
    const s = unit.st.scorch || 0;
    if (s <= 0) return;
    const bonus = unit.kind === 'enemy' ? c.charms.reduce((sum, ch) => sum + (ch.scorchBonus || 0), 0) : 0;
    emit({ type: 'scorch', unit, amount: s + bonus });
    loseHp(unit, s + bonus, 'scorch');
    unit.st.scorch = s - 1;
  }

  function decay(unit) {
    for (const id of ['brittle', 'dim']) if (unit.st[id]) unit.st[id] -= 1;
  }

  // ---- piles ----
  function drawCards(n) {
    for (let i = 0; i < n; i += 1) {
      if (c.hand.length >= MAX_HAND) return;
      if (c.draw.length === 0) {
        if (c.discard.length === 0) return;
        c.draw = rng.shuffle(c.discard.splice(0));
        emit({ type: 'reshuffle', count: c.draw.length });
      }
      const card = c.draw.pop();
      c.hand.push(card);
      emit({ type: 'draw', card });
    }
  }

  // ---- turns ----
  function start() {
    c.draw = rng.shuffle(run.deck.map((card) => ({ ...card })));
    for (const e of c.enemies) chooseIntent(e);
    note(`${c.enemies.map((e) => e.name).join(', ')} block${c.enemies.length === 1 ? 's' : ''} the way.`);
    note(`You draw ${RUN.handSize} from a deck of ${c.draw.length}.`);
    for (const charm of c.charms) if (charm.combatStart) charm.combatStart(c);
    startPlayerTurn();
  }

  function startPlayerTurn() {
    if (c.phase === 'won' || c.phase === 'lost') return;
    c.turn += 1;
    c.stats.turns = c.turn;
    if (c.player.st.steady) c.player.st.steady -= 1;
    else c.player.block = 0;
    tickScorch(c.player);
    if (c.phase === 'lost') return;
    c.player.energy = c.player.maxEnergy;
    if (c.player.st.hearthfire) gainKindle(c.player.st.hearthfire);
    for (const charm of c.charms) if (charm.turnStart) charm.turnStart(c);
    drawCards(RUN.handSize);
    c.phase = 'player';
    emit({ type: 'turn', who: 'player', turn: c.turn });
  }

  /** Ends the player's turn: end-of-turn powers, discard the hand, then Ward and Scorch for the enemies. */
  function endPlayerTurn() {
    if (c.phase !== 'player') return [];
    const p = c.player;
    if (p.st.lanternshell && p.st.kindle) gainWard(p, 2 * p.st.lanternshell * p.st.kindle);
    if (p.st.pyrecrown) for (const e of living()) applyStatus(e, 'scorch', p.st.pyrecrown);
    c.discard.push(...c.hand.splice(0));
    decay(p);
    c.phase = 'enemy';
    emit({ type: 'turn', who: 'enemy', turn: c.turn });
    for (const e of living()) {
      e.block = 0;
      tickScorch(e);
    }
    return living();
  }

  /** One enemy carries out its intent. */
  function enemyAct(e) {
    if (!e.alive || c.phase !== 'enemy') return;
    const move = e.intent;
    const p = c.player;
    emit({ type: 'act', unit: e, move });
    if (move.dmg) {
      const hits = move.hits || 1;
      for (let i = 0; i < hits && p.hp > 0 && e.alive; i += 1) dealHit(e, p, move.dmg);
      note(`${e.name}: ${move.name} for ${attackDamage(e, p, move.dmg)}${hits > 1 ? ` x${hits}` : ''}.`);
    } else note(`${e.name}: ${move.name}.`);
    if (!e.alive || c.phase === 'lost') return;
    if (move.block) gainWard(e, move.block);
    if (move.self) for (const [id, n] of Object.entries(move.self)) applyStatus(e, id, n);
    if (move.allies) for (const ally of living()) for (const [id, n] of Object.entries(move.allies)) applyStatus(ally, id, n);
    if (move.foe) for (const [id, n] of Object.entries(move.foe)) applyStatus(p, id, n);
    if (move.heal) {
      const hurt = living().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      heal(hurt, move.heal);
    }
    if (move.summon) summon(move.summon, move.count || 1);
    e.last = e.intentKey;
  }

  function summon(id, count) {
    for (let i = 0; i < count; i += 1) {
      if (living().length >= MAX_ENEMIES) return;
      const used = new Set(living().map((e) => e.slot));
      let slot = 0;
      while (used.has(slot)) slot += 1;
      const fresh = makeEnemy(id, slot);
      fresh.born = 1;
      c.enemies = c.enemies.filter((e) => e.alive || e.slot !== slot);
      c.enemies.push(fresh);
      chooseIntent(fresh);
      emit({ type: 'summon', unit: fresh });
    }
  }

  /** After every enemy acted: their debuffs fade, Rite grows Fervor, new intents are shown, the player's turn starts. */
  function endEnemyTurn() {
    if (c.phase === 'lost' || c.phase === 'won') return;
    for (const e of living()) {
      decay(e);
      if (e.st.rite) applyStatus(e, 'fervor', e.st.rite);
      // One summoned this turn already rolled its intent when it arrived.
      if (e.born) { e.born = 0; continue; }
      e.turns += 1;
      chooseIntent(e);
    }
    startPlayerTurn();
  }

  // ---- cards ----
  function effectiveCost(card) {
    const def = CARDS[card.id];
    if (def.zeroCostWhen && def.zeroCostWhen(probeOps())) return 0;
    return cardCost(card);
  }

  function needsTarget(card) {
    return CARDS[card.id].target === 'enemy';
  }

  function canPlay(card) {
    if (c.phase !== 'player') return false;
    return effectiveCost(card) <= c.player.energy;
  }

  /** The ops a card's play() calls, bound to this fight, the card and its target. */
  function cardOps(card, target) {
    const def = CARDS[card.id];
    const p = c.player;
    const ops = {
      hit(dmg, hits = 1, who = 'target') {
        let total = 0;
        let extra = 0;
        if (def.type === 'attack' && !c.firstAttackDone) {
          extra = c.charms.reduce((sum, ch) => sum + (ch.firstAttackBonus || 0), 0);
          c.firstAttackDone = true;
        }
        for (let i = 0; i < hits; i += 1) {
          const targets = who === 'all' ? living() : who === 'random' ? [rng.pick(living())] : [target];
          for (const t of targets) if (t && t.alive) total += dealHit(p, t, dmg, i === 0 ? extra : 0);
          if (who === 'target' && (!target || !target.alive)) break;
        }
        return total;
      },
      flare(base, per, who = 'target') {
        const n = p.st.kindle || 0;
        p.st.kindle = 0;
        emit({ type: 'flare', unit: p, amount: n });
        return ops.hit(base + per * n, 1, who);
      },
      ward: (n) => gainWard(p, n),
      apply(who, id, n, raw = false) {
        const units = who === 'self' ? [p] : who === 'all' ? living() : target ? [target] : [];
        for (const u of units) applyStatus(u, id, n, raw);
      },
      draw: (n) => drawCards(n),
      energy: (n) => { p.energy += n; emit({ type: 'energy', amount: n }); },
      kindle: (n) => gainKindle(n),
      kindleCount: () => p.st.kindle || 0,
      wardAmount: () => p.block,
      statusOf: (who, id) => ((who === 'self' ? p : target)?.st[id] || 0),
      heal: (n) => heal(p, n),
    };
    return ops;
  }

  /** Read-only ops for previews (costs, card numbers). */
  function probeOps() {
    return { kindleCount: () => c.player.st.kindle || 0, wardAmount: () => c.player.block };
  }

  /** Play the card at handIndex at the enemy at enemyIndex (ignored for untargeted cards). True when played. */
  function play(handIndex, enemyIndex) {
    const card = c.hand[handIndex];
    if (!card || !canPlay(card)) return false;
    const def = CARDS[card.id];
    let target = null;
    if (def.target === 'enemy') {
      target = c.enemies[enemyIndex];
      if (!target || !target.alive) return false;
    }
    c.player.energy -= effectiveCost(card);
    c.hand.splice(handIndex, 1);
    c.stats.played += 1;
    emit({ type: 'play', card, target });
    note(`${cardName(card)}${target ? ` at ${target.name}` : ''}.`);
    def.play(cardOps(card, target), cardValues(card));
    if (def.type === 'skill' && c.player.st.waxen) gainWard(c.player, c.player.st.waxen);
    if (def.type === 'power') emit({ type: 'power', card });
    else if (cardExhausts(card)) { c.exhaust.push(card); emit({ type: 'exhaust', card }); }
    else c.discard.push(card);
    return true;
  }

  // ---- previews for the view ----
  /** What an enemy's intent will do to the player right now: kind, per-hit damage, hits and total. */
  function previewIntent(e) {
    const move = e.intent;
    if (!move) return null;
    const kind = intentKind(move);
    const per = move.dmg ? attackDamage(e, c.player, move.dmg) : 0;
    const hits = move.hits || 1;
    return { kind, move, per, hits, total: per * hits };
  }

  /** The total damage every intent will deal this enemy turn, and what gets through the player's Ward. */
  function incoming() {
    let total = 0;
    for (const e of living()) {
      const pv = previewIntent(e);
      if (pv && pv.per) total += pv.total;
    }
    const scorch = c.player.st.scorch || 0;
    return { total, through: Math.max(0, total - c.player.block), ward: c.player.block, scorch };
  }

  /** The damage a card would deal to an enemy if played now (for the number shown on the card). */
  /** An attack's per-hit damage from the card itself (Kindle spent, Ward, Scorch on the target), before Fervor, Dim, Brittle and charms. */
  function previewCardBase(card, e) {
    const def = CARDS[card.id];
    if (def.type !== 'attack') return null;
    const v = cardValues(card);
    const k = c.player.st.kindle || 0;
    let base = v.dmg ?? 0;
    if (card.id === 'ash_ram') base = c.player.block + v.bonus;
    if (def.tags?.includes('flare')) base = v.dmg + v.per * k;
    if (card.id === 'molten_edge' && e && e.st.scorch) base += v.bonus;
    return base;
  }

  /** What each hit of the attack deals now, after Fervor, Dim and Brittle. */
  function previewCardDamage(card, e) {
    const base = previewCardBase(card, e);
    if (base === null) return null;
    return attackDamage(c.player, e || { st: {} }, base);
  }

  /** Extra damage the attack's first hit only would add now (an unspent first-attack charm). */
  function previewFirstBonus(card) {
    if (CARDS[card.id].type !== 'attack' || c.firstAttackDone) return 0;
    return c.charms.reduce((sum, ch) => sum + (ch.firstAttackBonus || 0), 0);
  }

  /** How many times an attack hits if played now. */
  function previewHits(card) {
    if (card.id === 'twin_wicks') return 2;
    if (card.id === 'flicker_volley') return 3 + Math.floor((c.player.st.kindle || 0) / 2);
    return 1;
  }

  Object.assign(c, {
    start, startPlayerTurn, endPlayerTurn, enemyAct, endEnemyTurn, play, canPlay, effectiveCost, needsTarget,
    previewIntent, incoming, previewCardDamage, previewCardBase, previewHits, previewFirstBonus, living, drawCards, gainWard, applyStatus, gainKindle, attackDamage,
  });
  c.enemies = enemyIds.map((id, slot) => makeEnemy(id, slot));
  return c;
}
