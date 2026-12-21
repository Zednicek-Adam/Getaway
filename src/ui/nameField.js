import { UI_COLORS, INK } from './ui';
import { RUN_NAME_MAX, filterRunNameInput } from '../bests';
import { touchControlsActive } from './touchControls';

// The text box that names a run on the game-over panel. Phaser has no text
// input, so this is a real <input> laid over the canvas: a keyboard types
// into it, and a phone opens its own keyboard when it's tapped. The panel
// draws the box around it.
//
// `place()` returns where the text line goes: its top-left corner in canvas
// pixels and how many canvas pixels one HUD pixel covers. The input follows
// it every frame, because the panel drops in and a rotating phone (or a
// phone keyboard resizing the page) moves it.
//
// While the input has focus its keys stay out of Phaser, which would
// otherwise swallow the ones the game uses (WASD, space) and restart on
// ENTER. ENTER in the box calls onEnter instead.
export class NameField {
    constructor(scene, { value, width, place, onEnter }) {
        this.scene = scene;
        this.place = place;
        this.onEnter = onEnter;
        // A key held down when the run ended (a WASD key, say) arrives as
        // auto-repeats; those must not type into the box. Typing starts with
        // the first fresh key press.
        this.freshKey = false;

        const input = document.createElement('input');
        input.type = 'text';
        input.value = value;
        input.maxLength = RUN_NAME_MAX;
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.setAttribute('autocapitalize', 'characters');
        input.setAttribute('enterkeyhint', 'done');
        input.setAttribute('aria-label', 'Run name');
        // Drawn at 16px and scaled to fit. Keeping the font size at 16 CSS px
        // stops iOS zooming the page when the box is tapped.
        Object.assign(input.style, {
            position: 'fixed',
            left: '0px',
            top: '0px',
            width: `${width}px`,
            height: '24px',
            margin: '0',
            padding: '0',
            border: '0',
            outline: 'none',
            background: 'transparent',
            color: UI_COLORS.white,
            caretColor: UI_COLORS.gold,
            font: '16px "Press Start 2P", monospace',
            lineHeight: '24px',
            textShadow: `0 2px 0 ${INK}`,
            textTransform: 'uppercase',
            transformOrigin: '0 0',
            zIndex: '10',
        });
        this.input = input;

        this.handlers = {
            input: () => this.clean(),
            keydown: (event) => this.keydown(event),
            focus: () => input.select(),
            // Taps and clicks on the box are for the box, not the game-over
            // panel's tap-to-restart
            pointerdown: (event) => event.stopPropagation(),
            mousedown: (event) => event.stopPropagation(),
            touchstart: (event) => event.stopPropagation(),
        };
        Object.entries(this.handlers).forEach(([type, fn]) => input.addEventListener(type, fn));

        document.body.appendChild(input);
        this.follow();
        scene.events.on('postupdate', this.follow, this);
        scene.events.once('shutdown', this.destroy, this);

        // A keyboard player can type straight away, with the default name
        // selected so typing replaces it. On a touch screen the box waits for
        // a tap: opening the phone keyboard unasked would cover the panel.
        if (!touchControlsActive()) {
            input.focus({ preventScroll: true });
            input.select();
        }
    }

    get value() {
        return this.input ? this.input.value : '';
    }

    follow() {
        if (!this.input) return;
        const canvas = this.scene.game.canvas;
        const rect = canvas.getBoundingClientRect();
        const cssPerPixel = rect.width / this.scene.scale.width;
        const { x, y, scale } = this.place();
        const style = this.input.style;
        style.left = `${rect.left + x * cssPerPixel}px`;
        style.top = `${rect.top + y * cssPerPixel}px`;
        style.transform = `scale(${scale * cssPerPixel})`;
    }

    // Upper case, supported characters only, keeping the caret where it was
    clean() {
        const input = this.input;
        const raw = input.value;
        const clean = filterRunNameInput(raw);
        if (clean === raw) return;
        const caret = Math.max(0, (input.selectionStart ?? raw.length) - (raw.length - clean.length));
        input.value = clean;
        input.setSelectionRange(caret, caret);
    }

    keydown(event) {
        event.stopPropagation();
        if (event.repeat && !this.freshKey) {
            event.preventDefault();
            return;
        }
        this.freshKey = true;
        if (event.key === 'Enter') {
            event.preventDefault();
            this.onEnter();
        } else if (event.key === 'Escape') {
            this.input.blur();
        }
    }

    destroy() {
        if (!this.input) return;
        this.scene.events.off('postupdate', this.follow, this);
        this.scene.events.off('shutdown', this.destroy, this);
        Object.entries(this.handlers).forEach(([type, fn]) => this.input.removeEventListener(type, fn));
        this.input.remove();
        this.input = null;
    }
}
