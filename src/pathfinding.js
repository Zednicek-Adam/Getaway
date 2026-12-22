// Grid pathfinding — A* with a binary min-heap open set.

export class MinHeap {
    constructor() {
        this.items = [];
    }

    get size() {
        return this.items.length;
    }

    push(node) {
        this.items.push(node);
        this.bubbleUp(this.items.length - 1);
    }

    pop() {
        const items = this.items;
        if (items.length === 0) return null;

        const top = items[0];
        const last = items.pop();
        if (items.length > 0) {
            items[0] = last;
            this.bubbleDown(0);
        }
        return top;
    }

    bubbleUp(index) {
        const items = this.items;
        const node = items[index];
        while (index > 0) {
            const parentIndex = (index - 1) >> 1;
            if (items[parentIndex].f <= node.f) break;
            items[index] = items[parentIndex];
            index = parentIndex;
        }
        items[index] = node;
    }

    bubbleDown(index) {
        const items = this.items;
        const length = items.length;
        const node = items[index];

        while (true) {
            const left = index * 2 + 1;
            const right = left + 1;
            let smallest = index;

            if (left < length && items[left].f < items[smallest].f) smallest = left;
            if (right < length && items[right].f < items[smallest].f) smallest = right;
            if (smallest === index) break;

            items[index] = items[smallest];
            items[smallest] = node;
            index = smallest;
        }
    }
}

// A* search on a 4-connected grid.
// isWalkable(x, y) => boolean decides traversability.
// Returns the path as [{x, y}, ...] EXCLUDING the start tile, or null if unreachable.
export function findPath(isWalkable, startX, startY, endX, endY, { maxNodes = 1000 } = {}) {
    const heap = new MinHeap();
    const nodes = new Map(); // "x,y" -> best-known node
    const closed = new Set();

    const startNode = {
        x: startX,
        y: startY,
        g: 0,
        h: Math.abs(startX - endX) + Math.abs(startY - endY),
        parent: null,
    };
    startNode.f = startNode.g + startNode.h;

    heap.push(startNode);
    nodes.set(`${startX},${startY}`, startNode);

    let expanded = 0;

    while (heap.size > 0 && expanded < maxNodes) {
        const current = heap.pop();
        const currentKey = `${current.x},${current.y}`;

        // Lazy deletion: skip stale heap entries superseded by a better g
        if (closed.has(currentKey)) continue;
        if (nodes.get(currentKey) !== current) continue;

        expanded++;

        if (current.x === endX && current.y === endY) {
            const path = [];
            let node = current;
            while (node.parent !== null) {
                path.push({ x: node.x, y: node.y });
                node = node.parent;
            }
            return path.reverse();
        }

        closed.add(currentKey);

        const neighbors = [
            { x: current.x, y: current.y - 1 },
            { x: current.x, y: current.y + 1 },
            { x: current.x - 1, y: current.y },
            { x: current.x + 1, y: current.y },
        ];

        for (let n of neighbors) {
            if (!isWalkable(n.x, n.y)) continue;

            const key = `${n.x},${n.y}`;
            if (closed.has(key)) continue;

            const tentativeG = current.g + 1;
            const existing = nodes.get(key);

            if (!existing || tentativeG < existing.g) {
                const neighborNode = {
                    x: n.x,
                    y: n.y,
                    g: tentativeG,
                    h: Math.abs(n.x - endX) + Math.abs(n.y - endY),
                    parent: current,
                };
                neighborNode.f = neighborNode.g + neighborNode.h;
                nodes.set(key, neighborNode);
                heap.push(neighborNode);
            }
        }
    }

    return null; // No path found (or node budget exhausted)
}

// First tile of the route from (startX, startY) to (endX, endY) for a vehicle
// that just came from `behind` ({x, y}, or null). Turning back onto `behind`
// counts as `uturnPenalty` extra tiles, so the vehicle only reverses when the
// way round is that much longer. Without the penalty an AI that replans every
// tile flips back and forth between two tiles whenever its goal moves or sits
// just behind it. Returns {x, y}, or null when unreachable or already there.
export function nextStep(isWalkable, startX, startY, behind, endX, endY, { uturnPenalty = 0, maxNodes } = {}) {
    const shortest = findPath(isWalkable, startX, startY, endX, endY, { maxNodes });
    if (!shortest || shortest.length === 0) return null;

    const first = shortest[0];
    if (!behind || first.x !== behind.x || first.y !== behind.y) return first;

    const notBehind = (x, y) => !(x === behind.x && y === behind.y) && isWalkable(x, y);
    const onward = findPath(notBehind, startX, startY, endX, endY, { maxNodes });
    if (onward && onward.length > 0 && onward.length <= shortest.length + uturnPenalty) {
        return onward[0];
    }
    return first;
}

const STEPS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

// nextStep for icy streets. A car can't turn on ice, so which way it's heading
// matters as much as where it is: the same tile is searched once per heading.
export function nextStepOnIce(isWalkable, isIce, startX, startY, behind, endX, endY, { uturnPenalty = 0, maxNodes = 4000 } = {}) {
    const heap = new MinHeap();
    const best = new Map(); // "x,y,heading" -> cost
    const heading = behind ? STEPS.findIndex(([dx, dy]) => startX - dx === behind.x && startY - dy === behind.y) : -1;
    heap.push({ x: startX, y: startY, d: heading, g: 0, f: 0, first: null });
    for (let n = 0; heap.size > 0 && n < maxNodes; n++) {
        const c = heap.pop();
        if (c.x === endX && c.y === endY) return c.first;
        for (let d = 0; d < 4; d++) {
            const [dx, dy] = STEPS[d];
            const x = c.x + dx, y = c.y + dy;
            if (!isWalkable(x, y)) continue;
            // Straight on is the only way off ice, unless something's in the way
            if (d !== c.d && c.d >= 0 && isIce(c.x, c.y) && isWalkable(c.x + STEPS[c.d][0], c.y + STEPS[c.d][1])) continue;
            const back = c.d >= 0 && dx === -STEPS[c.d][0] && dy === -STEPS[c.d][1];
            const g = c.g + 1 + (back ? uturnPenalty : 0);
            const key = `${x},${y},${d}`;
            if (g >= (best.get(key) ?? Infinity)) continue;
            best.set(key, g);
            heap.push({ x, y, d, g, f: g + Math.abs(x - endX) + Math.abs(y - endY), first: c.first ?? { x, y } });
        }
    }
    return null;
}
