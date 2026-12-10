/**
 * Memory-safe, compact delta-based trace builders for Optimization Studio.
 * Never copies full DP tables/arrays into every step; reconstructs only
 * the single active frame on demand.
 */

export const MAX_2D_VIS_CELLS = 600;
export const MAX_2D_VIS_CAP = 35;
export const MAX_1D_VIS_STEPS = 1000;
export const MAX_1D_VIS_CAP = 60;

export function build2DTrace(items, capacity) {
  const n = items.length;
  const W = Math.max(0, Math.floor(capacity));
  if (n === 0) {
    return { tooLarge: false, steps: [], finalValue: 0, backtrackSet: new Set() };
  }
  const totalCells = n * (W + 1);
  if (W > MAX_2D_VIS_CAP || totalCells > MAX_2D_VIS_CELLS) {
    return {
      tooLarge: true,
      reason: `2D step animation is limited to W <= ${MAX_2D_VIS_CAP} and <= ${MAX_2D_VIS_CELLS} cells (current: n=${n}, W=${W}). Backend optimization still runs normally.`,
      steps: [],
      finalValue: null,
      backtrackSet: new Set(),
    };
  }

  const dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));
  const steps = [];

  for (let i = 1; i <= n; i++) {
    const item = items[i - 1];
    const w_i = item.weight;
    const u_i = item.value;
    for (let w = 0; w <= W; w++) {
      const skipVal = dp[i - 1][w];
      const canTake = w_i <= w;
      const takeVal = canTake ? dp[i - 1][w - w_i] + u_i : null;
      const took = canTake && takeVal > skipVal;
      dp[i][w] = took ? takeVal : skipVal;

      // Store compact delta only (NO full table snapshot!)
      steps.push({
        i,
        w,
        item,
        skipVal,
        takeVal,
        canTake,
        took,
        chosenVal: dp[i][w],
        prevSubVal: canTake ? dp[i - 1][w - w_i] : null,
      });
    }
  }

  const backtrackSet = new Set();
  let remW = W;
  for (let i = n; i >= 1; i--) {
    backtrackSet.add(`${i}-${remW}`);
    if (dp[i][remW] !== dp[i - 1][remW]) {
      remW -= items[i - 1].weight;
    }
  }
  backtrackSet.add(`0-${remW}`);

  return {
    tooLarge: false,
    steps,
    finalValue: dp[n][W],
    backtrackSet,
  };
}

/** Reconstruct single 2D table frame on demand up to stepIdx. */
export function get2DTableAtStep(n, W, steps, stepIdx) {
  const table = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));
  const limit = Math.min(stepIdx, steps.length - 1);
  for (let k = 0; k <= limit; k++) {
    const s = steps[k];
    table[s.i][s.w] = s.chosenVal;
  }
  return table;
}

export function build1DTrace(items, capacity) {
  const n = items.length;
  const W = Math.max(0, Math.floor(capacity));
  if (n === 0) {
    return { tooLarge: false, steps: [], finalValue: 0 };
  }
  if (W > MAX_1D_VIS_CAP) {
    return {
      tooLarge: true,
      reason: `1D array animation is limited to W <= ${MAX_1D_VIS_CAP} (current: W=${W}). Backend optimization still runs normally.`,
      steps: [],
      finalValue: null,
    };
  }

  const dp = Array(W + 1).fill(0);
  const steps = [];

  for (let i = 0; i < n; i++) {
    const item = items[i];
    if (item.weight > W) continue;
    for (let w = W; w >= item.weight; w--) {
      const prevVal = dp[w];
      const fromW = w - item.weight;
      const takeVal = dp[fromW] + item.value;
      const updated = takeVal > prevVal;
      if (updated) dp[w] = takeVal;

      steps.push({
        itemIndex: i,
        item,
        w,
        fromW,
        prevVal,
        takeVal,
        updated,
        newVal: dp[w],
      });
      if (steps.length > MAX_1D_VIS_STEPS) {
        return {
          tooLarge: true,
          reason: `1D step count exceeded ${MAX_1D_VIS_STEPS} steps. Backend optimization still runs normally.`,
          steps: [],
          finalValue: null,
        };
      }
    }
  }
  return { tooLarge: false, steps, finalValue: dp[W] };
}

/** Reconstruct single 1D array frame on demand up to stepIdx. */
export function get1DArrayAtStep(W, steps, stepIdx) {
  const arr = Array(W + 1).fill(0);
  const limit = Math.min(stepIdx, steps.length - 1);
  for (let k = 0; k <= limit; k++) {
    const s = steps[k];
    arr[s.w] = s.newVal;
  }
  return arr;
}

export function buildBruteForceTree(items, capacity, maxDepth = 4) {
  const limitedItems = items.slice(0, maxDepth);
  const truncated = items.length > maxDepth;
  let idCounter = 1;
  let bestLeafId = null;
  let bestValue = -1;
  let bestWeight = 0;
  let bestPath = [];

  function dfs(idx, currW, currU, path, selectedNames, status, depth) {
    const nodeId = idCounter++;
    const label =
      idx === 0
        ? `Start (w=0, u=0)`
        : `${path[path.length - 1]} | w=${currW}, u=${currU}`;

    const node = {
      id: nodeId,
      depth,
      label,
      currW,
      currU,
      status,
      isOptimalPath: false,
      isWinningLeaf: false,
      children: [],
    };

    if (status === 'pruned') {
      return node;
    }

    if (idx === limitedItems.length) {
      node.status = 'leaf';
      if (currU > bestValue) {
        bestValue = currU;
        bestWeight = currW;
        bestLeafId = nodeId;
        bestPath = selectedNames;
      }
      return node;
    }

    const item = limitedItems[idx];
    node.children.push(
      dfs(idx + 1, currW, currU, [...path, `Skip ${item.name}`], selectedNames, 'feasible', depth + 1)
    );
    const nextW = currW + item.weight;
    if (nextW <= capacity) {
      node.children.push(
        dfs(idx + 1, nextW, currU + item.value, [...path, `Take ${item.name}`], [...selectedNames, item.name], 'feasible', depth + 1)
      );
    } else {
      node.children.push(
        dfs(idx + 1, nextW, currU + item.value, [...path, `Take ${item.name} (>W=${capacity}, INVALID)`], selectedNames, 'pruned', depth + 1)
      );
    }
    return node;
  }

  const root = dfs(0, 0, 0, [], [], 'feasible', 0);

  function markOptimal(node) {
    if (node.id === bestLeafId) {
      node.isWinningLeaf = true;
      node.isOptimalPath = true;
      return true;
    }
    for (const ch of node.children) {
      if (markOptimal(ch)) {
        node.isOptimalPath = true;
        return true;
      }
    }
    return false;
  }
  if (bestLeafId !== null) markOptimal(root);

  return {
    root,
    truncated,
    totalItems: items.length,
    shownDepth: limitedItems.length,
    bestValue: bestValue < 0 ? 0 : bestValue,
    bestWeight,
    bestSelectedNames: bestPath,
  };
}
