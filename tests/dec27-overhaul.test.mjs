import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movePlayer, resolvePlayer, vehicleContact } from '../src/vehicle-collision.ts';
import { createTouchLook, touchZone, analogResponse } from '../src/touch-look.ts';
import { clampDelta, createFrameLoop, createSaveCoalescer } from '../src/frame-safety.ts';
import { HOODS, HOOD_STRUCTURES, hoodDoor, hoodAt } from '../src/hood-layout.ts';
import { INTERIORS } from '../src/interiors.ts';
import { createLootProp } from '../src/procedural-props.ts';
import { aerialCenter, aerialPosition, panAerial, zoomAerial } from '../src/aerial-camera.ts';
import { newCampaign } from '../src/campaign.ts';
import {
  FRONTS, STORY_STEPS, beginEmpireStory, currentStory, storyInteractAt,
  buyFront, tickFronts, collectFrontIncome, launderFront, upgradeFront,
  acceptFavor, completeFavor, storyRank, wallet
} from '../src/empire-story.ts';

test('solid car collision prevents walking through parked or moving cars and slides cleanly', () => {
  const staticWorld = { walkable: () => true, pushOut: () => ({ x: 0, z: 0, hit: false }) };
  const car = { x: 0, z: 0, h: 0, halfWidth: 1.0, halfLength: 2.3 };
  // Attempting to walk straight through the center of a parked car must stop outside its bounds.
  const p1 = { x: 0, z: -3.0 };
  const hit1 = movePlayer(p1, 0, 3.0, 0.42, [car], staticWorld);
  assert.equal(hit1, true);
  assert.ok(p1.z <= -2.3 - 0.42 + 0.05, 'player must not penetrate car front/rear: z=' + p1.z);
  assert.equal(vehicleContact(p1.x, p1.z, 0.42, car), null);
  // Diagonal approach slides cleanly along the car flank instead of clipping inside.
  const p2 = { x: 1.5, z: -2.5 };
  movePlayer(p2, -1.0, 2.0, 0.42, [car], staticWorld);
  assert.equal(vehicleContact(p2.x, p2.z, 0.42, car), null);
  // Resolving a player already overlapping a moving car pushes them cleanly outside.
  const p3 = { x: 0.2, z: 0.2 };
  const hit3 = resolvePlayer(p3, 0.42, [car], staticWorld);
  assert.equal(hit3, true);
  assert.equal(vehicleContact(p3.x, p3.z, 0.42, car), null);
});

test('dual-touch look separates pointer IDs from left-thumb movement and responds smoothly', () => {
  assert.equal(touchZone(80, 390, false), 'move');
  assert.equal(touchZone(300, 390, false), 'look');
  assert.equal(touchZone(80, 390, true), 'look');
  assert.equal(analogResponse(0.5) > 0 && analogResponse(0.5) < 0.5, true);

  const look = createTouchLook();
  // Pointer 1 starts look on right side; pointer 2 (left joystick) must not hijack pointer 1.
  assert.equal(look.begin(1, 300, 400), true);
  assert.equal(look.begin(2, 60, 600), false);
  look.move(2, 120, 600);
  const idle = look.consume(0.016);
  assert.equal(idle.yaw, 0);
  look.move(1, 340, 380);
  const delta = look.consume(0.016);
  assert.ok(Math.abs(delta.yaw) > 0 && Math.abs(delta.pitch) > 0);
  look.end(1);
  assert.equal(look.lookTouchId, null);
});

test('frame-safety clamps iOS spikes and coalesces frequent saves', () => {
  assert.equal(clampDelta(500), 0.05);
  assert.equal(clampDelta(NaN), 0);
  let ran = 0;
  const loop = createFrameLoop(() => { ran++; }, () => 1, () => {});
  loop.start();
  assert.equal(typeof loop.stop, 'function');
  loop.stop();
  let saves = 0;
  const coalescer = createSaveCoalescer(() => { saves++; }, 100);
  coalescer.request();
  coalescer.request();
  assert.equal(coalescer.pending, true);
  coalescer.cancel();
  assert.equal(coalescer.pending, false);
});

test('authentic NOLA hoods add 6 enterable fronts with shotgun houses and realistic loot props', () => {
  assert.ok(HOODS.length >= 6);
  assert.ok(HOOD_STRUCTURES.filter(s => s.kind === 'house').length >= 36);
  for (const id of Object.keys(FRONTS)) {
    const h = HOODS.find(x => x.id === id);
    assert.ok(h, 'missing hood for front ' + id);
    assert.ok(INTERIORS.some(i => i.id === id), 'missing enterable interior for ' + id);
    const door = hoodDoor(id);
    assert.ok(Number.isFinite(door.x) && Number.isFinite(door.z));
    assert.equal(hoodAt(h.x, h.z)?.id, id);
  }
  for (const kind of ['cash', 'crate', 'duffel', 'package', 'register']) {
    const prop = createLootProp(kind);
    assert.ok(prop.children.length > 0, 'loot prop should have multi-part geometry: ' + kind);
  }
});

test('Scarface PS2 Story Mode progresses from dead broke to Crescent City Kingpin', () => {
  const c = newCampaign();
  beginEmpireStory(c);
  assert.equal(wallet(c), 0, 'player starts dead broke');
  assert.equal(storyRank(c), 'Broke Street Runner');
  assert.equal(currentStory(c)?.location, 'hood-bodega');

  // Step 0: Mama Nola's favor pays $60
  const s0 = storyInteractAt(c, 'hood-bodega');
  assert.equal(s0.ok, true);
  assert.equal(wallet(c), 60);

  // Step 1 & 2: pickup package at bodega, deliver to Dryades lounge
  assert.equal(storyInteractAt(c, 'hood-bodega').ok, true);
  assert.equal(storyInteractAt(c, 'hood-barber').ok, true);
  assert.ok(wallet(c) >= FRONTS['hood-bodega'].price);

  // Step 3: Buy first front (Claiborne Corner Bodega)
  const bought = storyInteractAt(c, 'hood-bodega');
  assert.equal(bought.ok, true);
  assert.equal(storyRank(c), 'Rising Hustler');

  // Passive front income & laundering
  tickFronts(c, 60);
  const collected = collectFrontIncome(c);
  assert.ok(collected >= 0);
  c.dirty = 500;
  const clean = launderFront(c, 'hood-bodega');
  assert.ok(clean >= 450);

  // Repeatable street favor & contraband run
  const favMsg = acceptFavor(c, 'hood-bodega');
  assert.ok(favMsg.length > 0);
  const dest = c.empireStory.favor.destination;
  const doneMsg = completeFavor(c, dest);
  assert.ok(doneMsg && doneMsg.includes('completed'));

  // Upgrade front
  c.clean = 1000;
  assert.equal(upgradeFront(c, 'hood-bodega').ok, true);
  assert.equal(STORY_STEPS.length >= 14, true);
});

test('3D aerial map camera centers on live player position and supports pan & zoom bounds', () => {
  const s = aerialCenter(42, -88);
  assert.equal(s.x, 42);
  assert.equal(s.z, -88);
  const pos = aerialPosition(s);
  assert.ok(pos.y > 100, 'aerial camera should sit high above the 3D city');
  panAerial(s, 50, -30, 844);
  assert.ok(s.x !== 42 || s.z !== -88);
  zoomAerial(s, 0.01);
  assert.equal(s.distance, 65);
  zoomAerial(s, 100);
  assert.equal(s.distance, 850);
});
