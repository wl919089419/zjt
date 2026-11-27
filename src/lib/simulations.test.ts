import test from 'node:test';
import assert from 'node:assert/strict';

import {
  convertFromDecimal,
  toggleBitAt,
  calculateImageStorage,
  calculateAudioStorage,
  generateBinarySearchSteps,
  generateBubbleSortSteps,
  generateSelectionSortSteps,
  traverseArrayLinkedList,
  insertAfterNode,
  deleteNodeByIndex,
  validateStackPopSequence,
  analyzeBinaryTree,
  calculateSubnet,
  generateLinkedListAlgoSteps,
  traverseNumericChain,
  generateContourTraceSteps,
  LINKED_LIST_ALGO_TEMPLATES,
} from './itSimulations';

import {
  SOLID_PRESETS,
  computeThreeViewProjection,
  evaluateMechanismForces,
  stepControlSystem,
  solveTransistorCircuit,
  solveDiodeCircuit,
  solveDiodeClampGate,
  solveTransistorDetailed,
  solveComplexLevelChain,
  evaluateLogicGate,
  evaluateHysteresisControl,
  solve555Chip,
} from './gtSimulations';

test('IT: Base conversion and bit toggling (197 -> 11000101 -> C5)', () => {
  const res = convertFromDecimal(197);
  assert.equal(res.binary, '11000101');
  assert.equal(res.hex, 'C5');
  assert.equal(res.weightsSum, '2^7 + 2^6 + 2^2 + 2^0');

  // Toggle MSB (index 0, weight 128): 197 - 128 = 69
  assert.equal(toggleBitAt(197, 0), 69);
  // Toggle LSB (index 7, weight 1): 197 - 1 = 196
  assert.equal(toggleBitAt(197, 7), 196);
});

test('IT: Image and audio storage formulas match Zhejiang exam standards', () => {
  const img = calculateImageStorage(1024, 768, 24);
  assert.equal(img.mb, 2.25);

  const audio = calculateAudioStorage(44100, 16, 2, 10);
  assert.equal(audio.totalBytes, 44100 * 2 * 2 * 10);
});

test('IT: Binary search, bubble sort, and selection sort produce valid final states', () => {
  const bSteps = generateBinarySearchSteps([3, 9, 15, 22, 31, 45, 58, 72], 22);
  const lastB = bSteps[bSteps.length - 1];
  assert.equal(lastB.foundIndex, 3);
  assert.equal(lastB.comparisons, 1);

  const notFound = generateBinarySearchSteps([3, 9, 15, 22], 10);
  assert.equal(notFound[notFound.length - 1].foundIndex, null);
  assert.equal(notFound[notFound.length - 1].done, true);

  const bubble = generateBubbleSortSteps([42, 18, 35, 7, 29]);
  assert.deepEqual(bubble[bubble.length - 1].array, [7, 18, 29, 35, 42]);

  const selection = generateSelectionSortSteps([42, 18, 35, 7, 29]);
  assert.deepEqual(selection[selection.length - 1].array, [7, 18, 29, 35, 42]);
});

test('IT: Array-simulated linked list insertion and deletion', () => {
  const initial = {
    head: 0,
    nodes: [
      { data: 'A', next: 1 },
      { data: 'B', next: 2 },
      { data: 'C', next: -1 },
    ],
  };
  const inserted = insertAfterNode(initial, 1, 'X');
  assert.deepEqual(
    traverseArrayLinkedList(inserted).map((idx) => inserted.nodes[idx].data),
    ['A', 'B', 'X', 'C']
  );

  const deleted = deleteNodeByIndex(inserted, 1);
  assert.deepEqual(
    traverseArrayLinkedList(deleted).map((idx) => deleted.nodes[idx].data),
    ['A', 'X', 'C']
  );
});

test('IT: Stack LIFO sequence validator catches invalid pop orders', () => {
  const ok = validateStackPopSequence(['A', 'B', 'C', 'D'], ['C', 'B', 'D', 'A']);
  assert.equal(ok.valid, true);

  const bad = validateStackPopSequence(['A', 'B', 'C', 'D'], ['D', 'B', 'C', 'A']);
  assert.equal(bad.valid, false);
});

test('IT: Binary tree metrics verify n0 = n2 + 1 and traversals', () => {
  //       A(0)
  //     /      \
  //   B(1)     C(2)
  //   /  \
  // D(3) E(4)
  const tree = ['A', 'B', 'C', 'D', 'E', null, null];
  const m = analyzeBinaryTree(tree);
  assert.equal(m.totalNodes, 5);
  assert.equal(m.leafNodes, 3);
  assert.equal(m.degree2Nodes, 2);
  assert.equal(m.leafNodes, m.degree2Nodes + 1);
  assert.equal(m.height, 3);
  assert.equal(m.isComplete, true);
  assert.deepEqual(
    m.preorder.map((i) => tree[i]),
    ['A', 'B', 'D', 'E', 'C']
  );
  assert.deepEqual(
    m.inorder.map((i) => tree[i]),
    ['D', 'B', 'E', 'A', 'C']
  );
  assert.deepEqual(
    m.postorder.map((i) => tree[i]),
    ['D', 'E', 'B', 'C', 'A']
  );
});

test('IT: IPv4 subnet bitwise AND check', () => {
  const res = calculateSubnet('192.168.10.25', '255.255.255.0', '192.168.10.188');
  assert.equal(res.valid, true);
  assert.equal(res.networkAddress, '192.168.10.0');
  assert.equal(res.sameSubnetWithPeer, true);

  const diff = calculateSubnet('192.168.10.25', '255.255.255.0', '192.168.11.25');
  assert.equal(diff.sameSubnetWithPeer, false);
});

test('GT: Three-view orthographic projection preserves alignment invariants and detects hidden lines', () => {
  const backGroove = SOLID_PRESETS.find((p) => p.id === 'back-groove')!;
  const proj = computeThreeViewProjection(backGroove);

  // 长对正 (front.width == top.width), 高平齐 (front.height == left.height), 宽相等 (top.height == left.width)
  assert.equal(proj.front.width, proj.top.width);
  assert.equal(proj.front.height, proj.left.height);
  assert.equal(proj.top.height, proj.left.width);

  // Back groove must have hidden lines in front view
  const frontHidden = proj.front.lines.filter((l) => l.hidden);
  assert.ok(frontHidden.length >= 2, 'Expected hidden lines in front view for back-groove solid');
});

test('GT: Mechanical forces swap tension/compression when load direction reverses', () => {
  const pushDown = evaluateMechanismForces('clamp', 80);
  const pullUp = evaluateMechanismForces('clamp', -80);
  assert.equal(pushDown.find((m) => m.id === 'link')?.forceType, '受压');
  assert.equal(pullUp.find((m) => m.id === 'link')?.forceType, '受拉');
});

test('GT: Closed-loop control responds more strongly to disturbance than open-loop', () => {
  const closed = stepControlSystem({
    mode: 'closed-loop',
    currentValue: 40,
    targetValue: 70,
    disturbance: -5,
  });
  const open = stepControlSystem({
    mode: 'open-loop',
    currentValue: 40,
    targetValue: 70,
    disturbance: -5,
  });
  assert.ok(closed.actuatorPower > open.actuatorPower);
});

test('GT: Transistor circuit switches from cutoff to saturation as NTC temperature rises', () => {
  const cold = solveTransistorCircuit({
    vcc: 6,
    sensorType: 'ntc-thermistor',
    envValue: 5,
    rpKOhm: 3,
    sensorOnUpperBranch: true,
  });
  const hot = solveTransistorCircuit({
    vcc: 6,
    sensorType: 'ntc-thermistor',
    envValue: 85,
    rpKOhm: 3,
    sensorOnUpperBranch: true,
  });
  assert.equal(cold.region, '截止');
  assert.equal(cold.relayEnergized, false);
  assert.equal(hot.region, '饱和导通');
  assert.equal(hot.relayEnergized, true);
});

test('GT: Logic gates and 555 hysteresis dual-threshold control', () => {
  assert.equal(evaluateLogicGate('NAND', 1, 1), 0);
  assert.equal(evaluateLogicGate('NAND', 1, 0), 1);
  assert.equal(evaluateLogicGate('XOR', 1, 0), 1);
  assert.equal(evaluateLogicGate('XOR', 1, 1), 0);

  // Hysteresis window [24, 30]
  assert.equal(evaluateHysteresisControl(32, 24, 30, 0).output, 1);
  assert.equal(evaluateHysteresisControl(27, 24, 30, 1).output, 1); // holds 1
  assert.equal(evaluateHysteresisControl(27, 24, 30, 0).output, 0); // holds 0
  assert.equal(evaluateHysteresisControl(22, 24, 30, 1).output, 0);
});

test('GT: Diode conduction, LED threshold, Zener reverse regulation, and Wired-AND clamping', () => {
  const siRev = solveDiodeCircuit({ kind: 'silicon', sourceV: 5, forwardBiased: false });
  assert.equal(siRev.conducting, false);
  assert.equal(siRev.currentMa, 0);

  const siFwd = solveDiodeCircuit({ kind: 'silicon', sourceV: 5, forwardBiased: true });
  assert.equal(siFwd.conducting, true);
  assert.equal(siFwd.diodeDropV, 0.7);

  const ledLow = solveDiodeCircuit({ kind: 'led', sourceV: 1.5, forwardBiased: true });
  assert.equal(ledLow.conducting, false);

  const zenerReg = solveDiodeCircuit({ kind: 'zener', sourceV: 6, forwardBiased: false });
  assert.equal(zenerReg.conducting, true);
  assert.equal(zenerReg.outputNodeV, 3.3);

  const clampLow = solveDiodeClampGate(1, 0);
  assert.equal(clampLow.logicLevel, '低电平 (0)');
  assert.equal(clampLow.nodePV, 0.7);

  const clampHigh = solveDiodeClampGate(1, 1);
  assert.equal(clampHigh.logicLevel, '高电平 (1)');
  assert.equal(clampHigh.nodePV, 6.0);
});

test('GT: Detailed NPN vs PNP transistor cutoff, active, and saturation regions', () => {
  // NPN: 0.2V -> cutoff (Vc=6V High), 1.5V -> active, 4.5V -> saturation (Vc=0.2V Low)
  const npnCut = solveTransistorDetailed({ polarity: 'NPN', vinBaseV: 0.2 });
  assert.equal(npnCut.region, '截止');
  assert.equal(npnCut.collectorLevel, '高电平 (1)');

  const npnAct = solveTransistorDetailed({ polarity: 'NPN', vinBaseV: 1.5 });
  assert.equal(npnAct.region, '放大');
  assert.equal(npnAct.emitterJunction, '正偏');
  assert.equal(npnAct.collectorJunction, '反偏');

  const npnSat = solveTransistorDetailed({ polarity: 'NPN', vinBaseV: 4.5 });
  assert.equal(npnSat.region, '饱和导通');
  assert.equal(npnSat.collectorLevel, '低电平 (0)');
  assert.equal(npnSat.collectorJunction, '正偏');

  // PNP: 5.8V -> cutoff (Vc=0V Low), 4.5V -> active, 1.0V -> saturation (Vc=5.8V High)
  const pnpCut = solveTransistorDetailed({ polarity: 'PNP', vinBaseV: 5.8 });
  assert.equal(pnpCut.region, '截止');
  assert.equal(pnpCut.collectorLevel, '低电平 (0)');

  const pnpAct = solveTransistorDetailed({ polarity: 'PNP', vinBaseV: 4.5 });
  assert.equal(pnpAct.region, '放大');

  const pnpSat = solveTransistorDetailed({ polarity: 'PNP', vinBaseV: 1.0 });
  assert.equal(pnpSat.region, '饱和导通');
  assert.equal(pnpSat.collectorLevel, '高电平 (1)');
});

test('GT: Complex multi-stage circuit high/low level propagation', () => {
  const cascadeHot = solveComplexLevelChain({
    presetId: 'cascade-npn-pnp',
    sensorHigh: true,
    secondInputHigh: true,
  });
  assert.equal(cascadeHot.nodes.find((n) => n.id === 'A')?.level, '高电平 (1)');
  assert.equal(cascadeHot.nodes.find((n) => n.id === 'B')?.level, '低电平 (0)');
  assert.equal(cascadeHot.nodes.find((n) => n.id === 'D')?.level, '高电平 (1)');
  assert.equal(cascadeHot.loadOn, true);

  const clampBlocked = solveComplexLevelChain({
    presetId: 'diode-clamp-npn',
    sensorHigh: true,
    secondInputHigh: false,
  });
  assert.equal(clampBlocked.nodes.find((n) => n.id === 'C')?.level, '低电平 (0)');
  assert.equal(clampBlocked.nodes.find((n) => n.id === 'D')?.level, '高电平 (1)');
  assert.equal(clampBlocked.loadOn, false);
  assert.equal(clampBlocked.currentPaths.find((p) => p.id === 'clamp-d2')?.active, true);
  assert.equal(clampBlocked.currentPaths.find((p) => p.id === 'npn-led')?.active, false);
});

test('GT: Advanced Zhejiang Gaokao three-view solids generate hidden lines across views', () => {
  const gaokao = SOLID_PRESETS.find((p) => p.id === 'gaokao-composite')!;
  assert.ok(gaokao, 'gaokao-composite preset must exist');
  const proj = computeThreeViewProjection(gaokao);
  assert.ok(proj.front.lines.some((l) => l.hidden), 'Front view must have hidden lines');
  assert.ok(proj.top.lines.some((l) => l.hidden), 'Top view must have hidden lines');
  assert.equal(proj.front.width, proj.top.width);
  assert.equal(proj.front.height, proj.left.height);
  assert.equal(proj.top.height, proj.left.width);
});

test('GT: NE555 chip solver enforces pin 4 reset, 1/3 & 2/3 thresholds, hold memory, and pin 7 discharge', () => {
  // Pin 4 LOW forces output 0 regardless of pin 2 < 1/3 Vcc
  const reset = solve555Chip({ vcc: 6, v2: 0.5, v6: 0.5, pin4ResetHigh: false, prevOut: 1 });
  assert.equal(reset.pin3Out, 0);
  assert.equal(reset.pin7Discharging, true);

  // Pin 2 < 2.0V sets output 1 and Pin 7 cutoff
  const setHigh = solve555Chip({ vcc: 6, v2: 1.5, v6: 1.5, pin4ResetHigh: true, prevOut: 0 });
  assert.equal(setHigh.pin3Out, 1);
  assert.equal(setHigh.pin7Discharging, false);

  // Middle zone 3.0V holds previous output 1
  const hold1 = solve555Chip({ vcc: 6, v2: 3.0, v6: 3.0, pin4ResetHigh: true, prevOut: 1 });
  assert.equal(hold1.pin3Out, 1);

  // Pin 6 > 4.0V resets output 0 and turns Pin 7 discharge ON
  const setLow = solve555Chip({ vcc: 6, v2: 4.5, v6: 4.5, pin4ResetHigh: true, prevOut: 1 });
  assert.equal(setLow.pin3Out, 0);
  assert.equal(setLow.pin7Discharging, true);

  // Pin 5 external control voltage V5 = 3.0V shifts upper ref to 3.0V & lower ref to 1.5V
  const shifted = solve555Chip({ vcc: 6, v2: 3.2, v6: 3.2, pin4ResetHigh: true, v5ControlV: 3.0, prevOut: 1 });
  assert.equal(shifted.vHighRef, 3.0);
  assert.equal(shifted.vLowRef, 1.5);
  assert.equal(shifted.pin3Out, 0);
});

test('IT: All 5 exam linked-list algorithms (insert, delete, dedup, merge, sort) produce exact chains', () => {
  const insSteps = generateLinkedListAlgoSteps('insert');
  const insLast = insSteps[insSteps.length - 1];
  assert.deepEqual(
    traverseNumericChain(insLast.nodes, insLast.heads[0].index).map((i) => insLast.nodes[i].data),
    [12, 25, 32, 40, 58]
  );

  const delSteps = generateLinkedListAlgoSteps('delete');
  const delLast = delSteps[delSteps.length - 1];
  assert.deepEqual(
    traverseNumericChain(delLast.nodes, delLast.heads[0].index).map((i) => delLast.nodes[i].data),
    [15, 28, 50]
  );

  const dedupSteps = generateLinkedListAlgoSteps('dedup');
  const dedupLast = dedupSteps[dedupSteps.length - 1];
  assert.deepEqual(
    traverseNumericChain(dedupLast.nodes, dedupLast.heads[0].index).map((i) => dedupLast.nodes[i].data),
    [10, 20, 35]
  );

  const mergeSteps = generateLinkedListAlgoSteps('merge');
  const mergeLast = mergeSteps[mergeSteps.length - 1];
  assert.deepEqual(
    traverseNumericChain(mergeLast.nodes, mergeLast.heads[0].index).map((i) => mergeLast.nodes[i].data),
    [10, 16, 28, 32, 45, 50]
  );

  const sortSteps = generateLinkedListAlgoSteps('sort');
  const sortLast = sortSteps[sortSteps.length - 1];
  assert.deepEqual(
    traverseNumericChain(sortLast.nodes, sortLast.heads[0].index).map((i) => sortLast.nodes[i].data),
    [15, 24, 38, 42]
  );
});

test('IT: Binary tree contour (划线法) emitted orders exactly match preorder, inorder, and postorder', () => {
  const tree = ['A', 'B', 'C', null, 'E', null, 'G'];
  const metrics = analyzeBinaryTree(tree);

  const preContour = generateContourTraceSteps(tree, 'preorder');
  assert.deepEqual(preContour[preContour.length - 1].emittedSoFar, metrics.preorder);

  const inContour = generateContourTraceSteps(tree, 'inorder');
  assert.deepEqual(inContour[inContour.length - 1].emittedSoFar, metrics.inorder);

  const postContour = generateContourTraceSteps(tree, 'postorder');
  assert.deepEqual(postContour[postContour.length - 1].emittedSoFar, metrics.postorder);
});

test('IT: Linked-list combine merges consecutive identical values into [val, count] and templates use strict ASCII operators', () => {
  const combineSteps = generateLinkedListAlgoSteps('combine');
  const last = combineSteps[combineSteps.length - 1];
  const finalPairs = traverseNumericChain(last.nodes, last.heads[0].index).map((idx) => [
    last.nodes[idx].data,
    last.nodes[idx].count,
  ]);
  // 1,1,1,3,3,5 -> [1,3], [3,2], [5,1]
  assert.deepEqual(finalPairs, [
    [1, 3],
    [3, 2],
    [5, 1],
  ]);

  // Every Python code template line must use strict ASCII != / <= / >= (never typographic ≠ / ≤ / ≥)
  for (const tpl of Object.values(LINKED_LIST_ALGO_TEMPLATES)) {
    const joined = tpl.codeLines.join('\n');
    assert.ok(!/[≠≤≥]/.test(joined), `Template ${tpl.id} must not contain typographic ligature characters`);
    assert.ok(joined.includes('!='), `Template ${tpl.id} should contain strict ASCII !=`);
  }
});

test('GT: Circular three-view solids provide circles/arcs, dash-dot centerlines, hidden lines, and three-view alignment', () => {
  const circularIds = ['cylinder-flange-hole', 'semicircle-lug-hole', 'slotted-cylinder'];
  for (const id of circularIds) {
    const preset = SOLID_PRESETS.find((p) => p.id === id);
    assert.ok(preset, `Circular preset ${id} must exist`);
    assert.equal(preset.category, 'circular');
    const proj = computeThreeViewProjection(preset);
    assert.equal(proj.front.width, proj.top.width, `${id}: 主俯长对正`);
    assert.equal(proj.front.height, proj.left.height, `${id}: 主左高平齐`);
    assert.equal(proj.top.height, proj.left.width, `${id}: 俯左宽相等`);
    const totalCirclesOrArcs =
      (proj.front.circles?.length ?? 0) +
      (proj.front.arcs?.length ?? 0) +
      (proj.top.circles?.length ?? 0) +
      (proj.left.circles?.length ?? 0);
    assert.ok(totalCirclesOrArcs >= 2, `${id} must contain circular projections`);
    const totalCenterlines =
      (proj.front.centerlines?.length ?? 0) +
      (proj.top.centerlines?.length ?? 0) +
      (proj.left.centerlines?.length ?? 0);
    assert.ok(totalCenterlines >= 3, `${id} must contain dash-dot centerlines across views`);
    const totalHidden =
      proj.front.lines.filter((l) => l.hidden).length +
      proj.top.lines.filter((l) => l.hidden).length +
      proj.left.lines.filter((l) => l.hidden).length;
    assert.ok(totalHidden >= 4, `${id} must contain hidden dashed hole/slot lines`);
  }
});

test('GT: Circular 3D axonometric meshes cull backfaces cleanly, generate cylinder silhouettes, and remain finite across all angles', async () => {
  const { buildSolid3DFaces, projectSolid3DFaces } = await import('./gtSimulations');
  const circularIds = ['cylinder-flange-hole', 'semicircle-lug-hole', 'slotted-cylinder'];
  const angles: [number, number][] = [
    [-36, 28],
    [0, 0],
    [0, 85],
    [90, 0],
    [140, 28],
    [-45, -25],
  ];

  for (const id of circularIds) {
    const preset = SOLID_PRESETS.find((p) => p.id === id)!;
    const allFaces = buildSolid3DFaces(preset);
    assert.ok(allFaces.length > 40, `${id} should have rich 3D mesh subdivisions`);

    for (const [yaw, pitch] of angles) {
      const visible = projectSolid3DFaces(preset, yaw, pitch);
      assert.ok(visible.length > 0 && visible.length < allFaces.length, `${id} @ ${yaw}/${pitch} must cull backfaces`);
      for (const f of visible) {
        assert.ok(f.pts.length >= 3);
        for (const pt of f.pts) {
          assert.ok(Number.isFinite(pt.px) && Number.isFinite(pt.py) && Number.isFinite(pt.depth));
        }
      }
    }

    // At axonometric angle (-36, 28), cylinders must produce curved silhouette strokes
    const axo = projectSolid3DFaces(preset, -36, 28);
    const hasSil = axo.some((f) => f.edgeStrokes.some((s) => s === 'silhouette'));
    assert.ok(hasSil, `${id} must compute curved outer silhouette edges at (-36, 28)`);
  }

  // Regression check: slotted-cylinder at vertical pitch = 90° must cover the front/back crescent regions (0, ±1.92) without gaps
  const slotted = SOLID_PRESETS.find((p) => p.id === 'slotted-cylinder')!;
  const topViewFaces = projectSolid3DFaces(slotted, 0, 90);
  const pointInPoly = (x: number, y: number, pts: { px: number; py: number }[]) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].px, yi = pts[i].py;
      const xj = pts[j].px, yj = pts[j].py;
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };
  for (const [qx, qy] of [
    [0, 1.92],
    [0, -1.92],
    [0.55, 1.85],
    [-0.55, -1.85],
  ]) {
    const covered = topViewFaces.some((f) => pointInPoly(qx, qy, f.pts));
    assert.ok(covered, `slotted-cylinder @ 0/90° must cover crescent point (${qx}, ${qy})`);
  }
});
