import { DIRECTIONS } from '../constants';

const { UP, DOWN, LEFT, RIGHT } = DIRECTIONS;
export const DIRS = [UP, DOWN, LEFT, RIGHT];
export const DX = { [UP]: 0, [DOWN]: 0, [LEFT]: -1, [RIGHT]: 1 };
export const DY = { [UP]: -1, [DOWN]: 1, [LEFT]: 0, [RIGHT]: 0 };

// Direction of a one-tile step
export function dirOf(dx, dy) {
    if (dx > 0) return RIGHT;
    if (dx < 0) return LEFT;
    return dy > 0 ? DOWN : UP;
}
