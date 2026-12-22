// UI text in every supported language, plus the current-language switch.
// Pure and Phaser-free; storage is injected (same shape as storage.js) so this
// is unit-testable.
//
// Every string must stay inside Latin-1 (U+0020..U+00FF): Press Start 2P has
// no em dashes, curly quotes or arrows, which would render as blank boxes. Its
// accented capitals (Á É Í Ó Ú) are squashed into the 8px cell and read as
// lower case, so Spanish drops the acute accent on capitals, as arcade-era
// Spanish text did. Ñ, ¡ and ¿ render fine and stay. test/i18n.test.js
// enforces both rules.
//
// Strings are laid out against fixed pixel positions (16px per character at
// size 16, 24px at size 24), so a translation has to fit the same space as the
// English it replaces.

import { radioText } from './radioText';
import { guideText } from './guide';

export const LANG_KEY = 'getaway-lang';
export const LANGUAGES = ['en', 'es'];
const DEFAULT_LANGUAGE = 'en';

export const STRINGS = {
    en: {
        ...radioText('en'),
        ...guideText('en'),
        'lang.name': 'ENGLISH',
        'boot.loading': 'LOADING',

        'menu.subtitle': 'PIXEL REMAKE',
        'menu.start': 'START',
        'menu.instructions': 'INSTRUCTIONS',
        'menu.credits': 'CREDITS',
        'menu.bestRuns': 'BEST RUNS',
        'menu.language': 'LANG: {name}',
        'menu.bestRun': 'BEST RUN {amount}',
        'menu.sound': 'SOUND: {mode}',
        'sound.on': 'ON',
        'sound.sfx': 'SFX ONLY',
        'sound.off': 'OFF',

        'pause.title': 'PAUSED',
        'pause.resume': 'RESUME',
        'pause.restart': 'RESTART',
        'pause.mainMenu': 'MAIN MENU',
        'pause.hintKeys': 'ESC TO RESUME',
        'pause.hintPad': 'START TO RESUME',
        'pause.hintTouch': 'TAP AN OPTION',

        'hud.bank': 'BANK',
        'hud.carry': 'CARRY',
        'hud.wanted': 'WANTED',
        'hud.next': 'NEXT',

        'toast.garageKeys': 'PRESS G FOR GARAGE',
        'toast.garagePad': 'PRESS Y FOR GARAGE',
        'toast.garageTouch': 'TAP GARAGE FOR UPGRADES',
        'toast.banked': '+{amount} BANKED',
        'toast.diamond': 'DIAMOND! +{amount}',
        'toast.nitro': 'NITRO!',
        'toast.nitroKeys': 'PRESS R FOR NITRO',
        'toast.nitroPad': 'PRESS RB FOR NITRO',
        'toast.life': '+1 LIFE',
        'toast.onRails': 'ON THE RAILS',
        'toast.bullionTrain': 'BULLION TRAIN INBOUND',
        'toast.vaultOpen': 'VAULT OPEN AT THE STATION',
        'toast.hitByTrain': 'HIT BY THE TRAIN',
        'toast.railPass': 'TURN AT A CROSSING TO RIDE',
        'toast.dryKeys': 'OUT OF GAS! TAP Q TO PUSH',
        'toast.dryPad': 'OUT OF GAS! TAP LB TO PUSH',
        'toast.dryTouch': 'OUT OF GAS! TAP PUSH FAST',
        'toast.nitroTouch': 'TAP THE BOLT FOR NITRO',
        'toast.pumpArmed': 'STOPPING AT THE NEXT PUMP',
        'toast.noCash': 'NO CASH, NO GAS',

        'touch.stop': 'STOP',
        'touch.go': 'GO',
        'touch.push': 'PUSH',
        'touch.pump': 'PUMP',
        'touch.garage': 'GARAGE',

        'pickup.bomb': '+1 BOMB',
        'pickup.repair': '+1 ARMOR',
        'pickup.life': '+1 LIFE',
        'pickup.nitro': '+1 NITRO',
        'pickup.rocket': '+1 ROCKET',
        'pickup.railPass': 'RAIL PASS',

        'gameOver.title': 'GAME OVER',
        'gameOver.busted': 'BUSTED!',
        'gameOver.hitByTrain': 'HIT BY A TRAIN!',
        'gameOver.restart': 'RESTART',
        'gameOver.hintKeys': 'PRESS ENTER',
        'gameOver.hintPad': 'PRESS A',
        'gameOver.hintTouch': 'TAP TO RESTART',
        'gameOver.run': 'RUN',
        'gameOver.best': 'BEST',
        'gameOver.newBest': 'NEW BEST',
        'gameOver.topRun': 'BEST RUN #{rank}',
        'gameOver.name': 'NAME',

        'runs.title': 'BEST RUNS',
        'runs.ranking': 'YOUR TOP 5, RANKED BY MONEY BANKED',
        'runs.banked': 'BANKED',
        'runs.chase': 'CHASE',
        'runs.police': 'POLICE',
        'runs.diamonds': 'DIAMONDS',
        'runs.time': 'TIME',
        'runs.name': 'NAME',
        'runs.defaultName': 'RUN {n}',
        'runs.empty': 'NO RUNS YET',
        'runs.emptyHint': 'BANK MONEY IN A RUN TO MAKE THE LIST',

        'stats.banked': 'BANKED',
        'stats.biggestDeposit': 'BIGGEST DEPOSIT',
        'stats.longestChase': 'LONGEST CHASE',
        'stats.timeAtFiveStars': 'TIME AT 5 STARS',
        'stats.policeDestroyed': 'POLICE DESTROYED',
        'stats.diamondsStolen': 'DIAMONDS STOLEN',
        'stats.timeSurvived': 'TIME SURVIVED',

        'garage.title': 'GARAGE',
        'garage.bank': 'BANK {amount}',
        'garage.max': 'MAX',
        'garage.hintKeys': 'ENTER BUY    ESC CLOSE',
        'garage.hintPad': 'A BUY    B CLOSE',
        'garage.hintTouch': 'TAP AN UPGRADE TO BUY IT',
        'garage.engine': 'ENGINE',
        'garage.fuelTank': 'FUEL TANK',
        'garage.armor': 'ARMOR',
        'garage.bombBay': 'BOMB BAY',
        'garage.rocketRack': 'ROCKETS',
        'garage.railPass': 'RAIL LICENCE',
        'garage.passesSpawn': 'FREE PASS EACH LEG',
        'garage.rideTracks': 'PERMANENT  +  1 TICKET',
        'garage.owned': 'OWNED',

        'help.title': 'HOW TO PLAY',
        'help.back': 'BACK',
        'help.job': 'THE JOB',
        'help.goal1': 'GRAB CASH OFF THE STREETS AND BANK IT AT THE SAFEHOUSE',
        'help.goal2': 'CARRIED CASH IS LOST IF THE COPS BUST YOU - BANK IT OFTEN',
        'help.goal3': '3 LIVES. NO ARMOR? ONE RAM COSTS A LIFE',
        'help.controls': 'CONTROLS',
        'help.keySteer': 'ARROWS/WASD',
        'help.keyBomb': 'SPACE / B',
        'help.steer': 'STEER',
        'help.brake': 'BRAKE/REFUEL',
        'help.push': 'PUSH (EMPTY TANK)',
        'help.bomb': 'DROP BOMB',
        'help.rocket': 'FIRE ROCKET',
        'help.useNitro': 'FIRE NITRO',
        'help.garage': 'GARAGE (BASE)',
        'help.pause': 'PAUSE',
        'help.pickups': 'PICKUPS',
        'help.cash': 'CASH',
        'help.repair': 'ARMOR',
        'help.nitro': 'NITRO',
        'help.rocketName': 'ROCKET',
        'help.bombName': 'BOMB',
        'help.life': 'LIFE',
        'help.railPass': 'RAIL PASS',
        'help.cashEffect': '+$100',
        'help.repairEffect': 'SOAKS 1 RAM',
        'help.nitroEffect': '4S BOOST',
        'help.ammoEffect': '+1 AMMO',
        'help.lifeEffect': '+1 LIFE',
        'help.railPassEffect': 'RIDE RAILS',
        'help.note1': 'YOUR CAR DRIVES ITSELF - YOU ONLY CHOOSE THE TURNS',
        'help.note2': 'QUEUE UP TO 2 TURNS AHEAD - DOUBLE-TAP BACK TO U-TURN',
        'help.note3': 'RAM THE DIAMOND CAR FOR $1000 - IT COSTS YOU 2 STARS',
        'help.note4': 'PUMPS TAKE CASH, THEN THE BANK. OUT OF GAS? PUSH TO CASH OR A PUMP',
        'help.note5': 'COPS STOP AT LOWERED BARRIERS - YOU CAN BEAT THE TRAIN',
        'help.note6': 'RAIL PASS (GARAGE UNLOCK): TURN AT A CROSSING TO RIDE',
        'help.heat': 'HEAT',
        'help.heat1': 'EVERY PICKUP RAISES YOUR WANTED STARS',
        'help.heat2': '1-3 PATROLS HUNT   4 SWAT + ROADBLOCKS   5 HELICOPTER',

        'credits.title': 'CREDITS',
        'credits.by': 'A GAME BY',
        'credits.design': 'DESIGN AND MUSIC',
        'credits.languages': 'LANGUAGES',
        'credits.thanks': 'SPECIAL THANKS',
        'credits.thanksWho': 'YOU, FOR PLAYING',
        'credits.engine': 'BUILT WITH',
        'credits.source': 'SOURCE CODE',
        'credits.disclaimer': 'NO REAL POLICE CARS WERE HARMED IN THE MAKING OF THIS GAME',
        'credits.github': 'VIEW ON GITHUB',
    },

    es: {
        ...radioText('es'),
        ...guideText('es'),
        'lang.name': 'ESPAÑOL',
        'boot.loading': 'CARGANDO',

        'menu.subtitle': 'REMAKE EN PIXELES',
        'menu.start': 'JUGAR',
        'menu.instructions': 'INSTRUCCIONES',
        'menu.credits': 'CREDITOS',
        'menu.bestRuns': 'MEJORES PARTIDAS',
        'menu.language': 'IDIOMA: {name}',
        'menu.bestRun': 'MEJOR PARTIDA {amount}',
        'menu.sound': 'AUDIO: {mode}',
        'sound.on': 'SI',
        'sound.sfx': 'SIN MUSICA',
        'sound.off': 'NO',

        'pause.title': 'PAUSA',
        'pause.resume': 'CONTINUAR',
        'pause.restart': 'REINICIAR',
        'pause.mainMenu': 'MENU PRINCIPAL',
        'pause.hintKeys': 'ESC PARA CONTINUAR',
        'pause.hintPad': 'START PARA CONTINUAR',
        'pause.hintTouch': 'TOCA UNA OPCION',

        'hud.bank': 'BANCO',
        'hud.carry': 'BOTIN',
        'hud.wanted': 'BUSCADO',
        'hud.next': 'LUEGO',

        'toast.garageKeys': 'PULSA G PARA IR AL TALLER',
        'toast.garagePad': 'PULSA Y PARA IR AL TALLER',
        'toast.garageTouch': 'TOCA TALLER PARA MEJORAR',
        'toast.banked': '+{amount} AL BANCO',
        'toast.diamond': '¡DIAMANTE! +{amount}',
        'toast.nitro': '¡NITRO!',
        'toast.nitroKeys': 'PULSA R PARA EL NITRO',
        'toast.nitroPad': 'PULSA RB PARA EL NITRO',
        'toast.life': '+1 VIDA',
        'toast.onRails': 'SOBRE LOS RIELES',
        'toast.bullionTrain': 'LLEGA EL TREN DEL ORO',
        'toast.vaultOpen': 'BOVEDA ABIERTA EN LA ESTACION',
        'toast.hitByTrain': '¡ARROLLADO POR EL TREN!',
        'toast.railPass': 'GIRA EN UN CRUCE PARA SUBIR',
        'toast.dryKeys': '¡SIN GASOLINA! PULSA Q PARA EMPUJAR',
        'toast.dryPad': '¡SIN GASOLINA! PULSA LB PARA EMPUJAR',
        'toast.dryTouch': '¡SIN GASOLINA! TOCA EMPUJAR RAPIDO',
        'toast.nitroTouch': 'TOCA EL RAYO PARA EL NITRO',
        'toast.pumpArmed': 'PARADA EN EL PROXIMO SURTIDOR',
        'toast.noCash': 'SIN DINERO NO HAY GASOLINA',

        'touch.stop': 'FRENAR',
        'touch.go': 'SEGUIR',
        'touch.push': 'EMPUJAR',
        'touch.pump': 'SURTIDOR',
        'touch.garage': 'TALLER',

        'pickup.bomb': '+1 BOMBA',
        'pickup.repair': '+1 BLINDAJE',
        'pickup.life': '+1 VIDA',
        'pickup.nitro': '+1 NITRO',
        'pickup.rocket': '+1 COHETE',
        'pickup.railPass': 'PASE TREN',

        'gameOver.title': 'FIN DEL JUEGO',
        'gameOver.busted': '¡ATRAPADO!',
        'gameOver.hitByTrain': '¡ARROLLADO POR UN TREN!',
        'gameOver.restart': 'REINICIAR',
        'gameOver.hintKeys': 'PULSA ENTER',
        'gameOver.hintPad': 'PULSA A',
        'gameOver.hintTouch': 'TOCA PARA REINICIAR',
        'gameOver.run': 'PARTIDA',
        'gameOver.best': 'RECORD',
        'gameOver.newBest': '¡RECORD!',
        'gameOver.topRun': 'MEJOR PARTIDA #{rank}',
        'gameOver.name': 'NOMBRE',

        'runs.title': 'MEJORES PARTIDAS',
        'runs.ranking': 'TUS 5 MEJORES, POR DINERO DEPOSITADO',
        'runs.banked': 'DEPOSITADO',
        'runs.chase': 'PERSECUCION',
        'runs.police': 'POLICIAS',
        'runs.diamonds': 'DIAMANTES',
        'runs.time': 'TIEMPO',
        'runs.name': 'NOMBRE',
        'runs.defaultName': 'PARTIDA {n}',
        'runs.empty': 'AUN NO HAY PARTIDAS',
        'runs.emptyHint': 'DEPOSITA DINERO PARA ENTRAR EN LA LISTA',

        'stats.banked': 'DEPOSITADO',
        'stats.biggestDeposit': 'MAYOR DEPOSITO',
        'stats.longestChase': 'MAYOR PERSECUCION',
        'stats.timeAtFiveStars': 'TIEMPO A 5 ESTRELLAS',
        'stats.policeDestroyed': 'POLICIAS DESTRUIDOS',
        'stats.diamondsStolen': 'DIAMANTES ROBADOS',
        'stats.timeSurvived': 'TIEMPO SOBREVIVIDO',

        'garage.title': 'TALLER',
        'garage.bank': 'BANCO {amount}',
        'garage.max': 'MAX',
        'garage.hintKeys': 'ENTER COMPRAR    ESC CERRAR',
        'garage.hintPad': 'A COMPRAR    B CERRAR',
        'garage.hintTouch': 'TOCA UNA MEJORA PARA COMPRARLA',
        'garage.engine': 'MOTOR',
        'garage.fuelTank': 'DEPOSITO',
        'garage.armor': 'BLINDAJE',
        'garage.bombBay': 'BOMBAS',
        'garage.rocketRack': 'COHETES',
        'garage.railPass': 'LICENCIA DE TREN',
        'garage.passesSpawn': 'PASE EN CADA ZONA',
        'garage.rideTracks': 'PERMANENTE  +  1 PASE',
        'garage.owned': 'TUYO',

        'help.title': 'COMO JUGAR',
        'help.back': 'VOLVER',
        'help.job': 'EL GOLPE',
        'help.goal1': 'RECOGE DINERO EN LAS CALLES Y GUARDALO EN EL ESCONDITE',
        'help.goal2': 'SI LA POLICIA TE ATRAPA, PIERDES LO QUE LLEVAS - GUARDALO',
        'help.goal3': '3 VIDAS. ¿SIN BLINDAJE? UN CHOQUE = UNA VIDA',
        'help.controls': 'CONTROLES',
        'help.keySteer': 'FLECHAS/WASD',
        'help.keyBomb': 'ESPACIO / B',
        'help.steer': 'GIRAR',
        'help.brake': 'FRENAR/REPOSTAR',
        'help.push': 'EMPUJAR (SIN GASOLINA)',
        'help.bomb': 'SOLTAR BOMBA',
        'help.rocket': 'LANZAR COHETE',
        'help.useNitro': 'USAR NITRO',
        'help.garage': 'TALLER (BASE)',
        'help.pause': 'PAUSA',
        'help.pickups': 'OBJETOS',
        'help.cash': 'DINERO',
        'help.repair': 'BLINDAJE',
        'help.nitro': 'NITRO',
        'help.rocketName': 'COHETE',
        'help.bombName': 'BOMBA',
        'help.life': 'VIDA',
        'help.railPass': 'PASE TREN',
        'help.cashEffect': '+$100',
        'help.repairEffect': '+1 BLINDAJE',
        'help.nitroEffect': 'TURBO 4S',
        'help.ammoEffect': '+1 MUNICION',
        'help.lifeEffect': '+1 VIDA',
        'help.railPassEffect': 'POR LA VIA',
        'help.note1': 'TU COCHE AVANZA SOLO - TU SOLO ELIGES LOS GIROS',
        'help.note2': 'ENCADENA HASTA 2 GIROS - DOBLE TOQUE ATRAS: MEDIA VUELTA',
        'help.note3': 'CHOCA CON EL COCHE DIAMANTE: +$1000, PERO +2 ESTRELLAS',
        'help.note4': 'LA GASOLINA SE PAGA: BOTIN Y LUEGO BANCO. ¿DEPOSITO VACIO? EMPUJA',
        'help.note5': 'LA POLICIA PARA EN LAS BARRERAS - GANALE AL TREN',
        'help.note6': 'PASE TREN (TALLER): GIRA EN UN CRUCE PARA SUBIR',
        'help.heat': 'NIVEL DE BUSQUEDA',
        'help.heat1': 'CADA OBJETO RECOGIDO SUBE TUS ESTRELLAS',
        'help.heat2': '1-3 PATRULLAS CAZAN   4 SWAT + BARRICADAS   5 HELICOPTERO',

        'credits.title': 'CREDITOS',
        'credits.by': 'UN JUEGO DE',
        'credits.design': 'DISEÑO Y MUSICA',
        'credits.languages': 'IDIOMAS',
        'credits.thanks': 'AGRADECIMIENTOS',
        'credits.thanksWho': 'A TI, POR JUGAR',
        'credits.engine': 'HECHO CON',
        'credits.source': 'CODIGO FUENTE',
        'credits.disclaimer': 'NINGUN PATRULLERO REAL SUFRIO DAÑOS EN ESTE JUEGO',
        'credits.github': 'VER EN GITHUB',
    },
};

let current = DEFAULT_LANGUAGE;

export function getLanguage() {
    return current;
}

// Look up `key` in the current language, falling back to English, then to the
// key itself so a missing string shows up on screen instead of crashing.
// `{name}` placeholders are filled from `params`.
export function t(key, params) {
    const text = STRINGS[current][key] ?? STRINGS[DEFAULT_LANGUAGE][key] ?? key;
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

// Pick the starting language: a saved choice wins, then the browser's own
// language ("es-MX" -> "es"), then English.
export function initLanguage(storage, browserLanguage) {
    let saved = null;
    try {
        saved = storage.getItem(LANG_KEY);
    } catch {
        // unreadable storage — fall through to the browser language
    }
    const browser = String(browserLanguage || '').toLowerCase().split('-')[0];
    current = [saved, browser].find((lang) => LANGUAGES.includes(lang)) || DEFAULT_LANGUAGE;
    return current;
}

// Switch language and remember the choice. Unknown codes are ignored.
export function setLanguage(storage, lang) {
    if (!LANGUAGES.includes(lang)) return current;
    current = lang;
    try {
        storage.setItem(LANG_KEY, lang);
    } catch {
        // quota exceeded / private mode — persistence best-effort, swallow
    }
    return current;
}

// The language after the current one, wrapping round (drives the menu toggle)
export function nextLanguage() {
    return LANGUAGES[(LANGUAGES.indexOf(current) + 1) % LANGUAGES.length];
}
