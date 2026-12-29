(() => {
    'use strict';

    const scene = document.querySelector('.scan-view');
    if (!scene) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1024;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', scene.dataset.description);
    const controls = document.querySelector('.scan-controls');
    const topView = controls.querySelector('[data-top]');
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const radians = Math.PI / 180;
    const start = { yaw: 28, tilt: 30 };
    let { yaw, tilt } = start;
    let points, frame, frameData;

    // Orthographic projection of the 704SDI scan. One fixed-size raster keeps
    // the per-point work independent of the screen's device pixel ratio.
    function draw() {
        frame = 0;
        const sin = Math.sin(yaw * radians), cos = Math.cos(yaw * radians);
        const up = Math.sin(tilt * radians), front = Math.cos(tilt * radians);
        const across = 9.3 * Math.abs(cos) + 6.4 * Math.abs(sin);
        const depth = 6.4 * Math.abs(cos) + 9.3 * Math.abs(sin);
        const scale = Math.min(1530 / (across + .8), 950 / ((depth + .9) * up + 2.5 * front));
        const cx = width / 2, cy = height / 2 + (1.25 * front - .2 * up) * scale;
        const pixels = new Uint32Array(frameData.data.buffer);
        pixels.fill(0);
        for (let i = 0; i < points.length; i += 4) {
            const x = points[i], y = points[i + 1], z = points[i + 2];
            const near = sin * x - cos * y;
            const sx = (cx + scale * (cos * x + sin * y)) | 0;
            const sy = (cy + scale * (up * near - front * z)) | 0;
            if (sx < 0 || sx >= width - 1 || sy < 0 || sy >= height - 1) continue;
            const pos = sy * width + sx;
            const outer = z > .12 && ((cos > .12 && y < -3) || (sin > .12 && x > 4.52) ||
                (sin < -.12 && x < -4.5) || (cos < -.12 && y > 3.07) ||
                (sin > .12 && Math.abs(x + .57) < .12 && y > .2));
            if (outer && (i & 28)) continue;
            const shade = points[i + 3] * (1 + near * .04) * (outer ? .5 : 1);
            const b = Math.min(255, (204 + z * 38) * shade);
            const g = Math.min(255, (137 + z * 40) * shade);
            const r = Math.min(255, (45 + z * 52) * shade);
            const pixel = 0xff000000 | b << 16 | g << 8 | r;
            pixels[pos] = pixels[pos + 1] = pixels[pos + width] = pixels[pos + width + 1] = pixel;
        }
        ctx.putImageData(frameData, 0, 0);

        // A metric reference plane behind the points, following the same camera.
        const project = (x, y) => [cx + scale * (cos * x + sin * y), cy + scale * up * (sin * x - cos * y)];
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        const grid = ctx.createRadialGradient(cx, cy, 100, cx, cy, 820);
        grid.addColorStop(0, 'rgba(133,220,255,.35)');
        grid.addColorStop(1, 'rgba(133,220,255,0)');
        ctx.strokeStyle = grid;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let k = -14; k <= 14; k += .5) {
            ctx.moveTo(...project(-14, k));
            ctx.lineTo(...project(14, k));
            ctx.moveTo(...project(k, -14));
            ctx.lineTo(...project(k, 14));
        }
        ctx.stroke();
        ctx.restore();
        if (yaw === start.yaw && tilt === start.tilt) {
            function dimension(a, b, value) {
                const dx = b[0] - a[0], dy = b[1] - a[1];
                const half = Math.hypot(dx, dy) / 2;
                ctx.save();
                ctx.translate(a[0] + dx / 2, a[1] + dy / 2);
                ctx.rotate(Math.atan2(dy, dx));
                ctx.strokeStyle = '#83c1dc99';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                for (const end of [-half, half]) {
                    ctx.moveTo(end, -9);
                    ctx.lineTo(end, 9);
                    ctx.moveTo(end, 0);
                    ctx.lineTo(Math.sign(end) * 55, 0);
                }
                ctx.stroke();
                ctx.fillStyle = '#a3c4d8';
                ctx.font = '26px Consolas, monospace';
                ctx.textAlign = 'center';
                ctx.fillText(value, 0, 8);
                ctx.restore();
            }
            dimension(project(-4.65, -3.72), project(4.65, -3.72), '9.3 m');
            dimension(project(5.2, -3.2), project(5.2, 3.2), '6.4 m');
        }
    }

    function rotate(angle, pitch) {
        yaw = angle % 360;
        tilt = Math.max(9, Math.min(90, pitch));
        topView.setAttribute('aria-pressed', String(tilt === 90));
        if (!frame) frame = requestAnimationFrame(draw);
    }

    function bindControls() {
        let origin;
        const reset = () => rotate(start.yaw, start.tilt);
        controls.querySelectorAll('button').forEach(button => { button.disabled = false; });
        controls.querySelector('[data-reset]').onclick = reset;
        topView.onclick = () => tilt === 90 ? reset() : rotate(0, 90);
        canvas.addEventListener('pointerdown', e => {
            if (!e.isPrimary || e.button !== 0) return;
            canvas.setPointerCapture(e.pointerId);
            origin = { yaw, tilt, x: e.clientX, y: e.clientY, scale: 180 / canvas.clientWidth };
        });
        canvas.addEventListener('pointermove', e => {
            if (!origin || !canvas.hasPointerCapture(e.pointerId)) return;
            rotate(origin.yaw + (e.clientX - origin.x) * origin.scale,
                origin.tilt + (e.clientY - origin.y) * origin.scale);
        });
        canvas.addEventListener('lostpointercapture', () => { origin = null; });
        canvas.addEventListener('keydown', e => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            switch (e.key) {
                case 'Home': reset(); break;
                case 'ArrowLeft': rotate(yaw - 10, tilt); break;
                case 'ArrowRight': rotate(yaw + 10, tilt); break;
                case 'ArrowUp': rotate(yaw, tilt + 8); break;
                case 'ArrowDown': rotate(yaw, tilt - 8); break;
                default: return;
            }
            e.preventDefault();
        });
    }

    async function mount() {
        const response = await fetch('/static/resources/astrapluscar/704sdi.bin');
        if (!response.ok) return;
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
        const data = new Uint32Array(await new Response(stream).arrayBuffer());
        if (!data.length) return;
        // Each word stores a delta on a 1/32 m voxel grid (9, 8, 7 bits)
        // and a four-bit luminance sample from the anonymised 704SDI model.
        points = new Float32Array(data.length * 4);
        let key = 0;
        for (let i = 0; i < data.length; i++) {
            key += data[i] & 0xffffff;
            const z = (key >> 17) / 32;
            points[4 * i] = (key & 511) / 32 - 4.78;
            points[4 * i + 1] = ((key >> 9) & 255) / 32 - 3.38;
            points[4 * i + 2] = z;
            points[4 * i + 3] = (.35 + (data[i] >> 24) / 13) * (z < .05 ? .5 : 1);
        }
        draw();
        scene.replaceChildren(canvas);
        bindControls();
    }

    if (ctx && window.DecompressionStream) {
        frameData = ctx.createImageData(width, height);
        mount().catch(() => {}); // Keep the static preview on unsupported or offline devices.
    }
})();
