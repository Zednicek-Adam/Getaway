import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import './ui/style.css';
import { App } from './app/app';

const root = document.querySelector('#app');

// The first frame of the board is made of letters: have the font ready
document.fonts.load('16px "Press Start 2P"').finally(() => {
    try {
        const app = new App(root, document.querySelector('#view'));
        if (import.meta.env.DEV) window.app = app;
    } catch (error) {
        // No WebGL, most likely
        console.error(error);
        root.classList.add('broken');
    }
});
