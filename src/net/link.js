// A direct WebRTC connection made by hand: one side's offer and the other's
// answer travel as text the players send each other, so there's no server to
// run. A public STUN server tells each browser its own address; nothing about
// the game goes through it.

const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
const GATHER_MS = 3000;
const CONNECT_MS = 25000;

export const linkSupported = () => typeof RTCPeerConnection !== 'undefined';

async function squeeze(bytes, Stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
}

export async function encodeCode(desc) {
    const bytes = await squeeze(new TextEncoder().encode(JSON.stringify([desc.type, desc.sdp])), CompressionStream);
    return `GA1.${btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

// null for anything that isn't one of our codes
export async function decodeCode(text, want) {
    try {
        const m = /GA1\.([\w-]+)/.exec(text.replace(/\s+/g, ''));
        const bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
        const [type, sdp] = JSON.parse(new TextDecoder().decode(await squeeze(bytes, DecompressionStream)));
        return type === want && typeof sdp === 'string' ? { type, sdp } : null;
    } catch {
        return null;
    }
}

export class Link {
    // on: { open(), message(data), close() }
    constructor(on) {
        this.on = on;
        this.pc = new RTCPeerConnection({ iceServers: ICE });
        // Events must all arrive in order; snapshots only matter while fresh
        this.sure = this.pc.createDataChannel('sure', { negotiated: true, id: 1 });
        this.fast = this.pc.createDataChannel('fast', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 });
        this.sure.onopen = () => { this.opened = true; on.open(); };
        for (const c of [this.sure, this.fast]) c.onmessage = (e) => { try { on.message(JSON.parse(e.data)); } catch (error) { console.error(error); } };
        this.sure.onclose = () => this.lost();
        // A closed tab never says goodbye on its own; a shaky line may recover
        this.pc.onconnectionstatechange = () => {
            // Passing codes about takes people minutes, and until both ends have
            // theirs a browser may well report that it can't get through
            if (!this.opened) return;
            clearTimeout(this.doubt);
            if (this.pc.connectionState === 'failed') this.lost();
            if (this.pc.connectionState === 'disconnected') this.doubt = setTimeout(() => this.lost(), 5000);
        };
        this.bye = () => this.send({ k: 'bye' });
        addEventListener('pagehide', this.bye);
    }

    lost() {
        if (this.closed) return;
        this.close();
        this.on.close();
    }

    async described() {
        await new Promise((done) => {
            if (this.pc.iceGatheringState === 'complete') { done(); return; }
            this.pc.addEventListener('icegatheringstatechange', () => this.pc.iceGatheringState === 'complete' && done());
            setTimeout(done, GATHER_MS);
        });
        // No address to offer: something here blocks WebRTC, and a code would be no use
        const desc = this.pc.localDescription;
        if (!desc || !/a=candidate/.test(desc.sdp)) throw new Error('blocked');
        return encodeCode(desc);
    }

    async invite() {
        await this.pc.setLocalDescription(await this.pc.createOffer());
        return this.described();
    }

    async answer(code) {
        const offer = await decodeCode(code, 'offer');
        if (!offer) return null;
        await this.pc.setRemoteDescription(offer);
        await this.pc.setLocalDescription(await this.pc.createAnswer());
        return this.described();
    }

    async accept(code) {
        const answer = await decodeCode(code, 'answer');
        if (!answer) return false;
        await this.pc.setRemoteDescription(answer);
        // Both ends have what they need now, so this is quick or not at all
        this.doubt = setTimeout(() => { if (!this.opened) this.lost(); }, CONNECT_MS);
        return true;
    }

    send(data) { if (this.sure.readyState === 'open') this.sure.send(JSON.stringify(data)); }

    // Dropped when the line is backed up: a newer one is coming anyway
    stream(data) { if (this.fast.readyState === 'open' && this.fast.bufferedAmount < 60000) this.fast.send(JSON.stringify(data)); }

    close() {
        if (this.closed) return;
        this.bye();
        removeEventListener('pagehide', this.bye);
        clearTimeout(this.doubt);
        this.closed = true;
        // Let the goodbye leave before the line goes down
        setTimeout(() => this.pc.close(), 120);
    }
}
