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

test('IT: Python slicing, negative // & %, Caesar shift, dict freq, set ops, matrix, control flow, and recursion stacks match Python 3 semantics', async () => {
  const py = await import('./pythonSimulations');

  // 1. Slicing (forward, negative indices, negative step, empty, step=0 error)
  const chars = 'ZheJiang2026'.split('');
  assert.equal(py.evaluatePythonSlice(chars, 1, 5, 1).resultDisplay, '"heJi"');
  assert.equal(py.evaluatePythonSlice(chars, null, null, -1).resultDisplay, '"6202gnaiJehZ"');
  assert.equal(py.evaluatePythonSlice(chars, 1, -1, 1).resultDisplay, '"heJiang202"');
  assert.equal(py.evaluatePythonSlice(chars, 6, 2, 1).resultDisplay, '""');
  assert.ok(py.evaluatePythonSlice(chars, 0, 4, 0).error);

  // 2. Python arithmetic (-7 // 2 == -4, -7 % 2 == 1; 7 // -2 == -4, 7 % -2 == -1)
  const negA = py.evaluatePythonArithmetic(-7, 2);
  assert.equal(negA.floorDiv, '-4');
  assert.equal(negA.modulo, '1');
  const negB = py.evaluatePythonArithmetic(7, -2);
  assert.equal(negB.floorDiv, '-4');
  assert.equal(negB.modulo, '-1');
  assert.equal(py.evaluatePythonArithmetic(5, 0).floorDiv, 'ZeroDivisionError');

  // 3. Caesar shift wrap-around ('Y' + 3 -> 'B', 'a' - 1 -> 'z')
  assert.equal(py.evaluateCaesarChar('Y', 3).outputChar, 'B');
  assert.equal(py.evaluateCaesarChar('a', -1).outputChar, 'z');

  // 4. Dict frequency counter & Set operations
  const freqSteps = py.buildDictFrequencySteps('ababa');
  assert.deepEqual(freqSteps[freqSteps.length - 1].counts, { a: 3, b: 2 });
  const setRes = py.evaluateSetOps(['A', 'B', 'B', 'C'], ['B', 'C', 'D']);
  assert.deepEqual(setRes.union, ['A', 'B', 'C', 'D']);
  assert.deepEqual(setRes.intersection, ['B', 'C']);
  assert.deepEqual(setRes.diffAB, ['A']);

  // 5. Matrix row-major vs col-major traversal
  const mat = [
    [1, 2],
    [3, 4],
  ];
  const rowSteps = py.generateMatrixTraversalSteps(mat, 'row-major');
  const colSteps = py.generateMatrixTraversalSteps(mat, 'col-major');
  assert.deepEqual(
    rowSteps.map((s) => s.value),
    [1, 2, 3, 4]
  );
  assert.deepEqual(
    colSteps.map((s) => s.value),
    [1, 3, 2, 4]
  );

  // 6. Control flow: range, branch comparison, break vs continue, list comprehension
  assert.deepEqual(py.generateRangeValues(1, 10, 2).values, [1, 3, 5, 7, 9]);
  assert.deepEqual(py.generateRangeValues(6, 0, -2).values, [6, 4, 2]);
  assert.ok(py.generateRangeValues(0, 5, 0).error);

  const branch92 = py.evaluateBranchComparison(92);
  assert.equal(branch92.elifResult, '优秀');
  assert.equal(branch92.multiIfResult, '及格');
  assert.equal(branch92.differs, true);

  assert.deepEqual(py.generateBreakContinueTrace([10, 20, 30, 40], 30, 'break').output, [10, 20]);
  assert.deepEqual(
    py.generateBreakContinueTrace([10, 20, 30, 40], 30, 'continue').output,
    [10, 20, 40]
  );
  assert.deepEqual(py.evaluateListComprehension([1, 2, 3, 4, 5], 'odd', 'double').output, [2, 6, 10]);

  // 7. Recursion call stacks: fac(4)=24, fib(5)=5, dec2bin(13)="1101"
  const facSteps = py.generateRecursionSteps('fac', 4);
  assert.equal(facSteps[facSteps.length - 1].finalResult, '24');
  const fibSteps = py.generateRecursionSteps('fib', 5);
  assert.equal(fibSteps[fibSteps.length - 1].finalResult, '5');
  const binSteps = py.generateRecursionSteps('dec2bin', 13);
  assert.equal(binSteps[binSteps.length - 1].finalResult, '"1101"');
});

test('Assessment: Every lab has 6 progressive practice questions (2 basic/2 intermediate/2 challenge) and mastery engine classifies tiers accurately', async () => {
  const { SYLLABUS_MODULES } = await import('./syllabusData');
  const { LAB_PRACTICE_QUESTIONS } = await import('./practiceData');
  const { evaluateLabMastery, evaluateOverallPracticeSummary } = await import('./practiceEngine');

  assert.equal(SYLLABUS_MODULES.length, 15);
  const tieredLabs = SYLLABUS_MODULES.filter((m) => !m.isSkeleton);
  const skeletonLabs = SYLLABUS_MODULES.filter((m) => m.isSkeleton);
  assert.equal(tieredLabs.length, 15);
  assert.equal(skeletonLabs.length, 0);
  assert.ok(SYLLABUS_MODULES.some((m) => m.id === 'python'));
  assert.ok(SYLLABUS_MODULES.some((m) => m.id === 'pandas'));

  const seenIds = new Set<string>();
  for (const mod of tieredLabs) {
    const qs = LAB_PRACTICE_QUESTIONS.filter((q) => q.labId === mod.id);
    assert.equal(qs.length, 6, `Lab ${mod.id} must have 6 progressive questions`);
    assert.equal(qs.filter((q) => q.tier === 'basic').length, 2, `${mod.id} basic count`);
    assert.equal(qs.filter((q) => q.tier === 'intermediate').length, 2, `${mod.id} intermediate count`);
    assert.equal(qs.filter((q) => q.tier === 'challenge').length, 2, `${mod.id} challenge count`);

    for (const q of qs) {
      assert.ok(!seenIds.has(q.id), `Duplicate question ID ${q.id}`);
      seenIds.add(q.id);
      assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, `${q.id} valid correctIndex`);
      if (q.code) {
        assert.ok(!/[≠≤≥]/.test(q.code), `${q.id} code must use strict ASCII operators`);
      }
    }
  }

  // Test mastery progression on 'python' lab
  const pyQs = LAB_PRACTICE_QUESTIONS.filter((q) => q.labId === 'python');
  const emptyReport = evaluateLabMastery('python', LAB_PRACTICE_QUESTIONS, {});
  assert.equal(emptyReport.level, 'unstarted');
  assert.equal(emptyReport.masteryPercent, 0);

  // Only basic wrong -> needs-work
  const wrongAns: Record<string, number> = {
    [pyQs[0].id]: (pyQs[0].correctIndex + 1) % 4,
  };
  const needsWork = evaluateLabMastery('python', LAB_PRACTICE_QUESTIONS, wrongAns);
  assert.equal(needsWork.level, 'needs-work');
  assert.deepEqual(needsWork.wrongQuestionIds, [pyQs[0].id]);

  // Basic both right -> basic-passed
  const basicOnly: Record<string, number> = {
    [pyQs[0].id]: pyQs[0].correctIndex,
    [pyQs[1].id]: pyQs[1].correctIndex,
  };
  const basicPassed = evaluateLabMastery('python', LAB_PRACTICE_QUESTIONS, basicOnly);
  assert.equal(basicPassed.level, 'basic-passed');
  assert.equal(basicPassed.weightedScore, 2);

  // All 6 right -> mastered (100%)
  const allRight: Record<string, number> = {};
  for (const q of pyQs) allRight[q.id] = q.correctIndex;
  const mastered = evaluateLabMastery('python', LAB_PRACTICE_QUESTIONS, allRight);
  assert.equal(mastered.level, 'mastered');
  assert.equal(mastered.masteryPercent, 100);

  const overall = evaluateOverallPracticeSummary(LAB_PRACTICE_QUESTIONS, allRight);
  assert.equal(overall.masteredLabCount, 1);
  assert.equal(overall.totalCorrect, 6);
  assert.equal(overall.totalQuestions, 90);
});

test('Real Exam Lab Engine: maps all 8 exam_lab_data.json modules with full visualization linkage, parses all 24 questions, grades accurately, and summarizes progress', async () => {
  const { SYLLABUS_MODULES } = await import('./syllabusData');
  const exam = await import('./examLabEngine');

  assert.equal(exam.EXAM_LAB_DATA.modules.length, 8);
  const allQs = exam.getAllExamQuestions();
  assert.equal(allQs.length, 152);

  const validLabIds = new Set(SYLLABUS_MODULES.map((m) => m.id));
  let visualizedCount = 0;

  for (const mod of exam.EXAM_LAB_DATA.modules) {
    const mapping = exam.EXAM_MODULE_MAPPING[mod.id];
    assert.ok(mapping, `Missing mapping for ${mod.id}`);
    assert.ok(validLabIds.has(mapping.labId), `Mapped labId ${mapping.labId} must exist in SYLLABUS_MODULES`);
    if (mapping.hasVisualization) visualizedCount += 1;
    assert.ok(mod.core_principles.length >= 3, `${mod.id} must have core_principles`);
  }

  assert.equal(visualizedCount, 8);

  // Every single one of the 152 questions must have a unique ID, non-empty stem, strict ASCII operators in code,
  // valid options/blanks, and grade correctly with its expected answer
  const seenIds = new Set<string>();
  for (const q of allQs) {
    assert.ok(!seenIds.has(q.id), `Duplicate exam question id: ${q.id}`);
    seenIds.add(q.id);
    assert.ok(q.summary_stem.trim().length >= 10, `Question ${q.id} must have a complete stem`);
    assert.ok(
      !/[≠≤≥]/.test(q.code_snippet ?? ''),
      `Question ${q.id} code_snippet must use strict ASCII operators (!=, <=, >=)`
    );
    const spec = exam.parseQuestionInputSpec(q);
    if (spec.kind === 'choice') {
      assert.ok(
        Array.isArray(q.options) && q.options.length === 4 && q.options.every((o) => o.trim().length > 0),
        `Choice question ${q.id} must provide 4 non-empty A/B/C/D options`
      );
      const right = exam.gradeExamAnswer(q, { selectedOption: spec.expectedLetter, inputs: [''] });
      assert.equal(right.isCorrect, true, `Choice question ${q.id} must grade right for ${spec.expectedLetter}`);
      const wrongLetter = spec.expectedLetter === 'A' ? 'B' : 'A';
      const wrong = exam.gradeExamAnswer(q, { selectedOption: wrongLetter, inputs: [''] });
      assert.equal(wrong.isCorrect, false, `Choice question ${q.id} must grade wrong for ${wrongLetter}`);
    } else if (spec.kind === 'multi_choice') {
      assert.ok(
        Array.isArray(q.options) && q.options.length === 4 && q.options.every((o) => o.trim().length > 0),
        `Multi-choice question ${q.id} must provide 4 non-empty options`
      );
      const exactAns = spec.expectedLetters.join('');
      const right = exam.gradeExamAnswer(q, { selectedOption: exactAns, inputs: [''] });
      assert.equal(right.isCorrect, true, `Multi-choice ${q.id} must grade right for ${exactAns}`);
      const partial = exam.gradeExamAnswer(q, { selectedOption: spec.expectedLetters[0], inputs: [''] });
      assert.equal(partial.isCorrect, false, `Multi-choice ${q.id} must grade partial selection as incorrect`);
    } else {
      assert.ok(spec.blanks.length >= 1, `Fill-in question ${q.id} must extract blanks`);
      const combinedPrompt = `${q.summary_stem}\n${q.code_snippet ?? ''}`;
      assert.ok(
        /____[^_\n]+____|___|______/.test(combinedPrompt),
        `Fill-in question ${q.id} must mark explicit blank positions in stem or code`
      );
      const right = exam.gradeExamAnswer(q, {
        inputs: spec.blanks.map((b) => b.expected.split(/\s+或\s+/)[0]),
      });
      assert.equal(right.isCorrect, true, `Fill-in question ${q.id} must pass with expected blanks`);
    }
  }

  // Multi-select question check (2023-01-T13: BD)
  const qMulti = allQs.find((q) => q.id === '2023-01-T13')!;
  assert.equal(exam.parseQuestionInputSpec(qMulti).kind, 'multi_choice');
  assert.equal(exam.gradeExamAnswer(qMulti, { selectedOption: 'DB', inputs: [''] }).isCorrect, true);
  assert.equal(exam.gradeExamAnswer(qMulti, { selectedOption: 'B', inputs: [''] }).isCorrect, false);

  // Alternative official answer ("或") check (2025-01-T13: cnt == 0 或 a[t] <= 90)
  const qAlt = allQs.find((q) => q.id === '2025-01-T13')!;
  assert.equal(exam.gradeExamAnswer(qAlt, { inputs: ['2', 'a[i] > 90', 't = i', 'a[t] <= 90'] }).isCorrect, true);
  assert.equal(exam.gradeExamAnswer(qAlt, { inputs: ['2', 'a[i] > 90', 't = i', 'cnt == 0'] }).isCorrect, true);

  // Repaired original question check: 2026-06-T11 options must not leak answer explanations
  const qLeakCheck = allQs.find((q) => q.id === '2026-06-T11')!;
  assert.deepEqual(qLeakCheck.options, ['0', '1', '2', '3']);

  // Whitespace normalization & Python augmented assignment equivalence check (2026-01-T15)
  const q15 = allQs.find((q) => q.id === '2026-01-T15')!;
  const gradeEquiv = exam.gradeExamAnswer(q15, {
    inputs: ['206', 'idx=idx+1', 'num>=need and num<bestnum', 'lst[p][0] = lst[p][0] + need'],
  });
  assert.equal(gradeEquiv.isCorrect, true);

  // Conclusion-only grading on choice question (2026-06-T7: C（R）)
  const qTree = allQs.find((q) => q.id === '2026-06-T7')!;
  assert.equal(exam.gradeExamAnswer(qTree, { inputs: ['R'] }).isCorrect, true);

  // Progress summarizer
  const summary = exam.summarizeExamProgress({
    '2026-06-T7': { status: 'mastered', selectedOption: 'C', inputs: [''], submitted: true, isAutoCorrect: true, updatedAt: 1 },
    '2024-06-T8': { status: 'review', selectedOption: 'A', inputs: [''], submitted: true, isAutoCorrect: false, updatedAt: 2 },
  });
  assert.equal(summary.total, 152);
  assert.equal(summary.mastered, 1);
  assert.equal(summary.review, 1);
  assert.equal(summary.unattempted, 150);
});

test('Advanced Exam Interactive Simulations: all 12 engines match Zhejiang Gaokao/Xuekao ground truths', async () => {
  const adv = await import('./advancedExamSimulations');

  // 1. 2026-01-T15-2: 60-minute sliding window exceeds m=20 at s=25
  const w60 = adv.generateSlidingWindow60Steps(
    [
      [6, 1],
      [19, 13],
      [35, 3],
      [70, 2],
      [75, 7],
    ],
    20,
    60
  );
  const w60Last = w60[w60.length - 1];
  assert.equal(w60Last.exceeded, true);
  assert.equal(w60Last.s, 25);

  // 2. 2025-06-T15-3: Reservation timeline conflict detection (m=2 -> #3 conflicts, #4 succeeds)
  const resSteps = adv.generateReservationTimelineSteps(
    [
      { id: 1, start: '0800', end: '0820' },
      { id: 2, start: '0810', end: '0840' },
      { id: 3, start: '0815', end: '0830' },
      { id: 4, start: '0830', end: '0835' },
    ],
    2
  );
  assert.deepEqual(resSteps[resSteps.length - 1].outcomes, ['accepted', 'accepted', 'conflict', 'accepted']);

  // 3. 2026-07-T9: Greedy interval selection with c=-1 trap -> selects 4, final c=3
  const greedy = adv.generateGreedyIntervalsSteps(
    [
      [1, 2.5],
      [2, 5],
      [3, 5],
      [5, 6],
      [7, 9],
    ],
    -1
  );
  const gLast = greedy[greedy.length - 1];
  assert.equal(gLast.selectedIndices.length, 4);
  assert.equal(gLast.c, 3);

  // 4. Fixed sliding window O(1) sum
  const fixed = adv.generateFixedWindowSteps([4, 2, 8, 1, 9, 3, 7, 5], 3);
  assert.equal(fixed[fixed.length - 1].maxSum, 19); // [9,3,7]

  // 5. 2023-01-T11: Branching recursion rf(5) -> 7 total calls, return value 5
  const recTree = adv.generateRecursionTreeSteps(5);
  assert.equal(recTree.totalCalls, 7);
  assert.equal(recTree.returnValue, 5);

  // 6. Recursion backtracking reverse string == iterative head prepend
  const recStr = adv.generateRecursionVsIterStringSteps('ABCDEFG');
  const rsLast = recStr[recStr.length - 1];
  assert.equal(rsLast.recResult, 'GECA');
  assert.equal(rsLast.iterHeadResult, 'GECA');
  assert.equal(rsLast.iterTailWrongResult, 'ACEG');

  // 7. 2026-06-T11: Tournament method with [10,3,9,8,7,4,6,11,12,13] -> r=6, only a[6]<a[7] holds
  const tNums = [10, 3, 9, 8, 7, 4, 6, 11, 12, 13];
  const tSteps = adv.generateTournamentSteps(tNums);
  const tLast = tSteps[tSteps.length - 1];
  assert.equal(tLast.r, 6);
  const checks = adv.evaluateTournamentInequalities(tNums, tLast.r);
  assert.equal(checks[0].holds, false); // a[0] < a[6] is false
  assert.equal(checks[1].holds, false); // a[6] < a[5] is false
  assert.equal(checks[2].holds, true); // a[6] < a[7] is ALWAYS true

  // 8. 2026-01-T14: Sensor debounce state machine -> 2 triggers at indices 2 and 8
  const debSteps = adv.generateDebounceSteps([0, 0, 0, 2, 0, 0, 1, 1, 1, 0], 3, 1);
  const debLast = debSteps[debSteps.length - 1];
  assert.equal(debLast.sendCount, 2);
  assert.deepEqual(debLast.sentIndices, [2, 8]);

  // 9. 2024-06-T15: segs + reverse in-place encryption expands by 3 and writes markers 129/130/129
  const revSim = adv.generateSegsReverseEncryptSteps(
    [3, 5, 1, 6, 3, 8, 7, 5, 1, 8, 7],
    adv.parsePatternRules('5,1;3,8,7')
  );
  assert.equal(revSim.matchedCount, 3);
  assert.equal(revSim.finalArray.length, 14);
  assert.deepEqual(revSim.finalArray, [3, 129, 7, 3, 6, 130, 6, 11, 10, 129, 7, 3, 8, 7]);

  // 10. 2025-07-T11: Fixed-length sliding word frequency skips spaces and ranks "鲜美" (2)
  const wfSim = adv.generateWordFreqSteps('红烧肉甜咸适中 鱼汤鲜美 新鲜蔬菜鲜美', 2, 2);
  assert.equal(wfSim.finalCounts['鲜美'], 2);
  assert.equal(wfSim.topRankGroups[0].freq, 2);
  assert.ok(wfSim.topRankGroups[0].words.includes('鲜美'));

  // 11. Mod-256 reversible encryption/decryption roundtrip
  const cryptoRes = adv.generateModCryptoSteps([0, 65, 120, 240, 255], 37);
  for (const item of cryptoRes) {
    assert.equal(item.decrypted, item.plain);
  }

  // 12. 2023-01-T14: Pandas PM2.5 City A threshold 34.6 -> exact 5 exceeding months
  const air = adv.computeAirQualityStats('PM2.5', '城市A', 34.6);
  assert.equal(air.exceedingCount, 5);
  assert.deepEqual(air.exceedingMonths, [1, 2, 3, 11, 12]);
});

test('Animated Explanation Visualizer: builds multi-step domain visual sequences for all 152 real exam questions and all 84 lab practice questions', async () => {
  const { EXAM_LAB_DATA } = await import('./examLabEngine');
  const { LAB_PRACTICE_QUESTIONS } = await import('./practiceData');
  const viz = await import('./explanationVisualizer');

  let examCount = 0;
  const examKinds = new Set<string>();
  for (const mod of EXAM_LAB_DATA.modules) {
    for (const q of mod.typical_questions) {
      examCount += 1;
      const seq = viz.buildExamExplanationSequence(q, mod.id);
      assert.ok(seq.themeTitle.length > 0, `Exam ${q.id} must have themeTitle`);
      assert.ok(seq.steps.length >= 2, `Exam ${q.id} must have >= 2 visual steps`);
      for (const s of seq.steps) {
        assert.ok(s.title.length > 0 && s.caption.length > 0);
        assert.ok(!/[≠≤≥]/.test(s.formula ?? ''), `Exam ${q.id} formula must use strict ASCII operators`);
        examKinds.add(s.visual.kind);
      }
    }
  }
  assert.equal(examCount, 152);
  assert.ok(examKinds.has('linked_list'));
  assert.ok(examKinds.has('stack_queue'));
  assert.ok(examKinds.has('binary_tree'));
  assert.ok(examKinds.has('array_pointers'));
  assert.ok(examKinds.has('timeline_bars'));

  // Spot-check exact visual kinds on signature real exam questions
  const q12 = EXAM_LAB_DATA.modules[0].typical_questions.find((q) => q.id === '2026-06-T12')!;
  assert.equal(viz.buildExamExplanationSequence(q12, 'linked_list').steps[0].visual.kind, 'linked_list');
  const qTree = EXAM_LAB_DATA.modules[2].typical_questions.find((q) => q.id === '2026-06-T7')!;
  assert.equal(viz.buildExamExplanationSequence(qTree, 'binary_tree').steps[0].visual.kind, 'binary_tree');

  // All 90 lab practice questions across all 15 labs
  assert.equal(LAB_PRACTICE_QUESTIONS.length, 90);
  const practiceKinds = new Set<string>();
  for (const pq of LAB_PRACTICE_QUESTIONS) {
    const seq = viz.buildPracticeExplanationSequence(pq);
    assert.ok(seq.steps.length >= 2, `Practice ${pq.id} must have >= 2 visual steps`);
    for (const s of seq.steps) {
      assert.ok(s.title.length > 0 && s.caption.length > 0);
      practiceKinds.add(s.visual.kind);
    }
  }
  assert.ok(practiceKinds.has('bits_storage'));
  assert.ok(practiceKinds.has('memory_refs'));
  assert.ok(practiceKinds.has('geometry_force'));
  assert.ok(practiceKinds.has('circuit_signal'));
  assert.ok(practiceKinds.has('linked_list'));
  assert.ok(practiceKinds.has('binary_tree'));
  assert.ok(examKinds.has('python_exec'));
});

test('Python Execution Visualizer: traces real exam Python code step-by-step and eliminates generic flowchart fallback boxes', async () => {
  const { EXAM_LAB_DATA } = await import('./examLabEngine');
  const viz = await import('./explanationVisualizer');
  const { tracePythonExecution } = await import('./pythonTracer');

  const findQ = (id: string) => {
    for (const mod of EXAM_LAB_DATA.modules) {
      const hit = mod.typical_questions.find((q) => q.id === id);
      if (hit) return { mod, q: hit };
    }
    throw new Error(`Question ${id} not found`);
  };

  // 1. No exam question should ever fall back to generic "流程图 · 分步图解" circuit boxes
  for (const mod of EXAM_LAB_DATA.modules) {
    for (const q of mod.typical_questions) {
      const seq = viz.buildExamExplanationSequence(q, mod.id);
      assert.ok(
        !(seq.steps[0]?.visual.kind === 'circuit_signal' && seq.themeTitle.includes('分步图解')),
        `Exam ${q.id} must not use generic circuit_signal flowchart fallback`
      );
    }
  }

  // 2. 2024-07-T9 ("流程图"): s = 80 fails both 60 <= s < 80 and s > 80 -> prints "参与奖"
  const q202407 = findQ('2024-07-T9');
  const seq202407 = viz.buildExamExplanationSequence(q202407.q, q202407.mod.id);
  assert.equal(seq202407.steps[0].visual.kind, 'python_exec');
  const last202407 = seq202407.steps[seq202407.steps.length - 1].visual;
  assert.equal(last202407.kind, 'python_exec');
  if (last202407.kind === 'python_exec') {
    assert.deepEqual(last202407.stdout, ['参与奖']);
  }

  // 3. 2024-06-T7 ("流程图"): n = 10 triggers n <= 20 (z=0) AND n <= 50 (z=1 overwrite bug!)
  const q202406 = findQ('2024-06-T7');
  const seq202406 = viz.buildExamExplanationSequence(q202406.q, q202406.mod.id);
  const last202406 = seq202406.steps[seq202406.steps.length - 1].visual;
  assert.equal(last202406.kind, 'python_exec');
  if (last202406.kind === 'python_exec') {
    const zVar = last202406.variables.find((v) => v.name === 'z');
    assert.equal(zVar?.value, '1');
  }

  // 4. 2026-01-T7 ("冒泡排序、流程图、数组操作"): prints 4 and tracks arrayPreview with index pointers
  const q202601 = findQ('2026-01-T7');
  const seq202601 = viz.buildExamExplanationSequence(q202601.q, q202601.mod.id);
  const last202601 = seq202601.steps[seq202601.steps.length - 1].visual;
  assert.equal(last202601.kind, 'python_exec');
  if (last202601.kind === 'python_exec') {
    assert.deepEqual(last202601.stdout, ['4']);
    assert.ok(last202601.arrayPreview && last202601.arrayPreview.items.length === 8);
  }

  // 5. 2024-01-T10 ("二分查找、流程图、数组操作"): binary search prints 1
  const q202401 = findQ('2024-01-T10');
  const seq202401 = viz.buildExamExplanationSequence(q202401.q, q202401.mod.id);
  const last202401 = seq202401.steps[seq202401.steps.length - 1].visual;
  assert.equal(last202401.kind, 'python_exec');
  if (last202401.kind === 'python_exec') {
    assert.deepEqual(last202401.stdout, ['1']);
  }

  // 6. 2025-01-T7 ("流程图" with permutation choice B ③④①②): resolves all 4 blanks and executes live loop
  const q202501 = findQ('2025-01-T7');
  const seq202501 = viz.buildExamExplanationSequence(q202501.q, q202501.mod.id);
  assert.ok(seq202501.steps.length >= 8);
  assert.equal(seq202501.steps[0].visual.kind, 'python_exec');

  // 7. Recursive function tracing records multi-frame callStack and exact return value
  const recTrace = tracePythonExecution(
    `def fac(n):\n    if n <= 1:\n        return 1\n    return n * fac(n - 1)\nans = fac(4)\nprint(ans)`
  );
  assert.equal(recTrace.error, undefined);
  assert.deepEqual(recTrace.stdout, ['24']);
  assert.ok(recTrace.steps.some((st) => st.callStack.length >= 4));
});

test('Exam Figures: all 27 bespoke question diagrams have valid IDs, connected graphs, non-empty tables/charts, and strict ASCII operators', async () => {
  const { EXAM_LAB_DATA } = await import('./examLabEngine');
  const { EXAM_QUESTION_FIGURES, getExamQuestionFigure, getAllExamFigureIds } = await import('./examFigures');

  const validQuestionIds = new Set(
    EXAM_LAB_DATA.modules.flatMap((m) => m.typical_questions.map((q) => q.id))
  );
  const figureIds = getAllExamFigureIds();
  assert.ok(figureIds.length >= 27, `Expected >= 27 exam figures, got ${figureIds.length}`);

  const kindsSeen = new Set<string>();

  for (const id of figureIds) {
    assert.ok(validQuestionIds.has(id), `Figure ID ${id} must exist in exam_lab_data.json`);
    const spec = getExamQuestionFigure(id);
    assert.ok(spec && spec === EXAM_QUESTION_FIGURES[id]);
    assert.ok(spec.parts.length >= 1, `Figure ${id} must have at least 1 part`);

    for (const part of spec.parts) {
      kindsSeen.add(part.kind);
      if (part.kind === 'flowchart') {
        const nodeIds = new Set(part.nodes.map((n) => n.id));
        assert.ok(part.nodes.length >= 3, `${id} flowchart must have >= 3 nodes`);
        for (const n of part.nodes) {
          assert.ok(!/[≠≤≥]/.test(n.label), `${id} flowchart node "${n.label}" must use ASCII operators`);
        }
        for (const e of part.edges) {
          assert.ok(nodeIds.has(e.from), `${id} flowchart edge.from "${e.from}" missing`);
          assert.ok(nodeIds.has(e.to), `${id} flowchart edge.to "${e.to}" missing`);
        }
      } else if (part.kind === 'binary_tree') {
        const trees = [
          ...(part.mainTree ? [part.mainTree] : []),
          ...(part.optionTrees ?? []),
        ];
        assert.ok(trees.length >= 1, `${id} binary_tree must have at least one tree`);
        for (const t of trees) {
          const nodeIds = new Set(t.nodes.map((n) => n.id));
          assert.ok(t.nodes.length >= 3, `${id} tree must have >= 3 nodes`);
          for (const e of t.edges) {
            assert.ok(nodeIds.has(e.from), `${id} tree edge.from "${e.from}" missing`);
            assert.ok(nodeIds.has(e.to), `${id} tree edge.to "${e.to}" missing`);
          }
        }
      } else if (part.kind === 'data_table') {
        assert.ok(part.tables.length >= 1, `${id} data_table must have >= 1 table`);
        for (const tbl of part.tables) {
          assert.ok(tbl.headers.length >= 2, `${id} table "${tbl.title}" must have >= 2 columns`);
          assert.ok(tbl.rows.length >= 1, `${id} table "${tbl.title}" must have >= 1 row`);
        }
      } else if (part.kind === 'line_chart') {
        assert.ok(part.points.length >= 3, `${id} chart must have >= 3 points`);
      } else if (part.kind === 'linked_graph') {
        assert.ok(part.lanes.length >= 1, `${id} linked_graph must have >= 1 lane`);
        for (const lane of part.lanes) {
          const nodeIds = new Set(lane.nodes.map((n) => n.id));
          assert.ok(lane.nodes.length >= 2, `${id} graph lane must have >= 2 nodes`);
          for (const e of lane.edges) {
            assert.ok(nodeIds.has(e.from), `${id} graph edge.from "${e.from}" missing`);
            assert.ok(nodeIds.has(e.to), `${id} graph edge.to "${e.to}" missing`);
          }
        }
      }
    }
  }

  assert.ok(kindsSeen.has('flowchart'));
  assert.ok(kindsSeen.has('binary_tree'));
  assert.ok(kindsSeen.has('data_table'));
  assert.ok(kindsSeen.has('line_chart'));
  assert.ok(kindsSeen.has('linked_graph'));
});

test('Pandas Lab Engine: slicing traps, boolean filters, groupby/sort, data cleaning actions, and matplotlib code match Pandas semantics', async () => {
  const pd = await import('./pandasLabEngine');

  // 1. Dataset integrity
  assert.equal(Object.keys(pd.PANDAS_DATASETS).length, 3);
  const air = pd.PANDAS_DATASETS.air_quality.table;
  const scores = pd.PANDAS_DATASETS.exam_scores.table;
  assert.equal(air.rows.length, 8);
  assert.equal(scores.rows.length, 8);

  // 2. df[1:3] vs df.loc[1:3]
  const sliceCmp = pd.comparePandasRowSlicing(scores, 1, 3);
  assert.equal(sliceCmp.ilocSliceRows.length, 2);
  assert.equal(sliceCmp.locSliceRows.length, 3);
  assert.deepEqual(
    sliceCmp.ilocSliceRows.map((r) => r.index),
    [1, 2]
  );
  assert.deepEqual(
    sliceCmp.locSliceRows.map((r) => r.index),
    [1, 2, 3]
  );

  // 3. Compound boolean mask (&): 高三1班 & 信息 >= 45 -> 林舟(46), 沈言(48)
  const filterRes = pd.applyBooleanFilter(
    scores,
    { column: '班级', op: '==', value: '高三1班' },
    { logic: '&', clause: { column: '信息', op: '>=', value: '45' } }
  );
  assert.equal(filterRes.matchedCount, 2);
  assert.equal(filterRes.filteredRows.length, 2);
  assert.ok(filterRes.fullCode.includes('&'));
  assert.ok(!/[≠≤≥]/.test(filterRes.fullCode));

  // 4. GroupBy + Sort descending + TopN
  const groupRes = pd.runGroupByAndSort(scores, '班级', '信息', 'mean', false, false, 2);
  assert.equal(groupRes.buckets.length, 2);
  assert.ok(groupRes.buckets[0].aggValue >= groupRes.buckets[1].aggValue);
  assert.ok(groupRes.pythonCode.includes('as_index=False'));
  assert.ok(groupRes.pythonCode.includes('ascending=False'));

  // 5. Data cleaning pipeline: drop_duplicates, fillna_mean, dropna, add_total_col, drop_col
  const dirty0 = pd.DIRTY_CLEANING_INITIAL_TABLE;
  const dedup = pd.applyCleanAction(dirty0, { type: 'drop_duplicates' });
  assert.equal(dedup.table.rows.length, dirty0.rows.length - 1);

  const droppedNa = pd.applyCleanAction(dedup.table, { type: 'dropna' });
  assert.ok(droppedNa.table.rows.length < dedup.table.rows.length);
  for (const r of droppedNa.table.rows) {
    for (const c of droppedNa.table.columns) {
      assert.notEqual(r.cells[c], null);
    }
  }

  const filledMean = pd.applyCleanAction(dedup.table, { type: 'fillna_mean' });
  for (const r of filledMean.table.rows) {
    assert.notEqual(r.cells['信息'], null);
    assert.notEqual(r.cells['通用'], null);
  }

  const withTotal = pd.applyCleanAction(filledMean.table, { type: 'add_total_col' });
  assert.ok(withTotal.table.columns.includes('总分'));
  const droppedCol = pd.applyCleanAction(withTotal.table, { type: 'drop_col', column: '学号' });
  assert.ok(!droppedCol.table.columns.includes('学号'));
  assert.ok(droppedCol.pythonLine.includes('axis=1'));

  // 6. Matplotlib code generator
  const mplCode = pd.buildMatplotlibCode({
    chartType: 'bar',
    title: '各班信息平均分对比',
    xLabel: '班级',
    yLabel: '信息平均分',
    showThreshold: true,
    threshold: 42,
    showLegend: true,
    seriesLabel: '信息均分',
  });
  assert.ok(mplCode.includes('plt.bar('));
  assert.ok(mplCode.includes('plt.axhline(y=42'));
});

test('IoT & B/S Flow Simulation: computes 10-bit ADC, generates 6 closed-loop stages, enforces threshold fan command, and appends SQLite rows cleanly', async () => {
  const iot = await import('./iotFlowSimulation');

  // 1. ADC sampling at 25.0℃ (mid-scale of 0..50℃ -> 1.65V, ~512)
  const adcMid = iot.computeAdcSample(25.0);
  assert.equal(adcMid.voltageV, 1.65);
  assert.equal(adcMid.adcInt, 512);
  assert.equal(adcMid.adcBinary, '1000000000');

  // 2. Threshold boundary: strictly temp > threshold triggers FAN_ON
  assert.equal(iot.evaluateFanCommand(30.5, 30.0), 'FAN_ON');
  assert.equal(iot.evaluateFanCommand(30.0, 30.0), 'FAN_OFF');
  assert.equal(iot.evaluateFanCommand(25.0, 30.0), 'FAN_OFF');

  // 3. 6-stage closed loop payloads & directions
  const hotStages = iot.buildIoTFlowStages(31.5, 30.0, '192.168.10.25');
  assert.equal(hotStages.length, 6);
  assert.equal(hotStages[0].direction, 'uplink');
  assert.equal(hotStages[3].direction, 'internal');
  assert.equal(hotStages[5].direction, 'downlink');
  assert.ok(hotStages[1].packetPayload.includes('http://192.168.10.25:5000/upload?temp=31.5'));
  assert.ok(hotStages[3].packetPayload.includes('FAN_ON'));
  assert.ok(hotStages[5].packetBadge.includes('FAN_ON'));

  const coolStages = iot.buildIoTFlowStages(25.0, 30.0, '192.168.10.25');
  assert.ok(coolStages[5].packetBadge.includes('FAN_OFF'));

  // 4. SQLite rolling table appends and respects maxRows
  let rows = iot.buildInitialSqliteRecords(30.0);
  assert.equal(rows.length, 2);
  rows = iot.appendSqliteRecord(rows, 31.5, 30.0, 4);
  assert.equal(rows.length, 3);
  assert.equal(rows[2].temp, 31.5);
  assert.equal(rows[2].fanCmd, 'FAN_ON');
  rows = iot.appendSqliteRecord(rows, 24.0, 30.0, 4);
  rows = iot.appendSqliteRecord(rows, 35.0, 30.0, 4);
  assert.equal(rows.length, 4);
  assert.equal(rows[3].id, 5);

  // 5. Flask code lines strictly use ASCII operators
  const joinedCode = iot.FLASK_CODE_LINES.join('\n');
  assert.ok(!/[≠≤≥]/.test(joinedCode));
});
