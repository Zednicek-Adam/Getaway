import { createGame } from './app/game.js';

const base = import.meta.env.BASE_URL;
const loading = document.getElementById('loading');

createGame({ canvas: document.getElementById('game'), root: document.getElementById('ui'), base }).then((game) => {
    window.game = game; // for tests and the curious
}).catch((error) => {
    console.error(error);
    loading.dataset.error = /WebGL/.test(error.message) ? 'This game needs WebGL 2. Please try a newer browser, or switch on graphics acceleration.' : 'The game could not start. Please reload the page.';
});
