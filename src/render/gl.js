// The few WebGL2 chores every pass needs

export function compile(gl, name, vs, fs) {
    const make = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src.trim());
        gl.compileShader(s);
        return s;
    };
    const p = gl.createProgram();
    const v = make(gl.VERTEX_SHADER, vs);
    const f = make(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    // Asked for once everything is linking, so the driver can compile in parallel
    const finish = () => {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
            const log = [gl.getShaderInfoLog(v), gl.getShaderInfoLog(f), gl.getProgramInfoLog(p)].filter(Boolean).join('\n');
            throw new Error(`shader ${name}: ${log}`);
        }
        const loc = {};
        const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        const units = [];
        for (let i = 0; i < n; i++) {
            const info = gl.getActiveUniform(p, i);
            const key = info.name.replace('[0]', '');
            loc[key] = gl.getUniformLocation(p, info.name);
            if ([gl.SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D].includes(info.type)) units.push(key);
        }
        gl.useProgram(p);
        units.forEach((key, i) => gl.uniform1i(loc[key], i));
        prog.loc = loc;
        prog.units = units;
        return prog;
    };
    const prog = { p, name, loc: null, units: null, finish };
    return prog;
}

// Everything a pass reads, set in one go: numbers, arrays of 2..4, Float32Arrays, textures
export function use(gl, prog, values) {
    gl.useProgram(prog.p);
    for (const key in values) {
        const at = prog.loc[key];
        if (at === undefined) continue;
        const v = values[key];
        const unit = prog.units.indexOf(key);
        if (unit >= 0) {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, v);
        } else if (typeof v === 'number') gl.uniform1f(at, v);
        else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
        else if (v.length === 4) gl.uniform4f(at, v[0], v[1], v[2], v[3]);
        else if (v.length === 81) gl.uniform1fv(at, v);
        else gl.uniform4fv(at, v);
    }
}

export function texture(gl, { w, h, internal, format, type, data = null, filter, wrap }) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    const f = filter ?? gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ?? gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap ?? gl.CLAMP_TO_EDGE);
    return t;
}

export function imageTexture(gl, image) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
}

export function framebuffer(gl, textures, depth = null) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    return f;
}

// A growing list of same-sized records, uploaded once a frame and drawn as instanced quads.
// layout: [[location, floats], ...] in order
export function instances(gl, layout) {
    const stride = layout.reduce((s, [, n]) => s + n, 0);
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    let data = new Float32Array(stride * 256);
    let room = 0;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let at = 0;
    for (const [loc, n] of layout) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, at * 4);
        gl.vertexAttribDivisor(loc, 1);
        at += n;
    }
    gl.bindVertexArray(null);
    return {
        n: 0,
        stride,
        clear() { this.n = 0; },
        // Returns the offset to write the next record at
        push() {
            if ((this.n + 1) * stride > data.length) {
                const bigger = new Float32Array(data.length * 2);
                bigger.set(data);
                data = bigger;
                this.data = data;
            }
            return stride * this.n++;
        },
        data,
        upload() {
            if (!this.n) return;
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            if (room < data.length) {
                room = data.length;
                gl.bufferData(gl.ARRAY_BUFFER, room * 4, gl.DYNAMIC_DRAW);
            }
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, this.n * stride);
        },
        draw(first = 0, count = this.n - first) {
            if (count <= 0) return;
            gl.bindVertexArray(vao);
            if (first) {
                // No base instance in WebGL2: shift the pointers instead
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                let o = first * stride;
                for (const [loc, n] of layout) { gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }
            }
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
            if (first) {
                let o = 0;
                for (const [loc, n] of layout) { gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }
            }
        },
    };
}
