/* Three.js r180, MIT (vendor/three/LICENSE).
   The menu is one locally rendered shot. The still under the canvas is the
   same composition and takes over if WebGL is unavailable. */
(() => {
    const canvas = document.getElementById('cinematic');
    if (!canvas) return;

    const portrait = matchMedia('(max-width: 700px) and (orientation: portrait)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let active = true;
    let frame = 0;
    let renderer;
    let scene;
    let camera;
    let elapsed = 0;
    let previousTime = 0;
    let width = 0;
    let height = 0;

    function stop() {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = 0;
    }

    function refresh() {
        stop();
        if (!active || document.hidden || !renderer || canvas.dataset.state === 'fallback') return;
        draw(performance.now());
    }

    window.chessScene = {
        setActive(value) {
            active = value;
            refresh();
        }
    };

    function fallback() {
        stop();
        canvas.dataset.state = 'fallback';
    }

    // Use a fixed seed so the walnut grain and backdrop match the poster.
    let seed = 421;
    function random() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    }

    function texture(w, h, paint) {
        const image = document.createElement('canvas');
        image.width = w;
        image.height = h;
        paint(image.getContext('2d'), w, h);
        const map = new THREE.CanvasTexture(image);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
    }

    function studio() {
        // The overhead softbox and two strips give the lacquer its edge reflections.
        const map = texture(1024, 512, (ctx, w, h) => {
            ctx.fillStyle = '#1e1818';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#4c3730';
            ctx.fillRect(0, 0, w, 104);
            for (const [x, y, size, color] of [
                [15, 94, 46, '#d6b188'], [180, 108, 140, '#ffe6c8'],
                [490, 68, 44, '#d8e5ff'], [640, 132, 20, '#ffeece'],
                [877, 50, 77, '#f6ad63']
            ]) {
                ctx.fillStyle = color;
                ctx.fillRect(x, y, size, 222 - y / 2);
            }
        });
        map.mapping = THREE.EquirectangularReflectionMapping;
        return map;
    }

    function backdrop() {
        return texture(1024, 512, (ctx, w, h) => {
            const light = ctx.createRadialGradient(w * .79, h * .42, 0, w * .79, h * .42, w * .48);
            light.addColorStop(0, '#67432c');
            light.addColorStop(.5, '#271e19');
            light.addColorStop(1, '#0d0e10');
            ctx.fillStyle = light;
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 36; i++) {
                const x = w * (.48 + random() * .55);
                const y = h * (.13 + random() * .35);
                const r = 4 + random() * 21;
                const bokeh = ctx.createRadialGradient(x, y, 0, x, y, r);
                bokeh.addColorStop(0, 'rgba(255,194,119,.18)');
                bokeh.addColorStop(.62, 'rgba(255,196,137,.13)');
                bokeh.addColorStop(1, 'rgba(255,177,84,0)');
                ctx.fillStyle = bokeh;
                ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
            }
        });
    }

    function boardMap() {
        return texture(2048, 2048, (ctx, w) => {
            const size = w / 8;
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    ctx.fillStyle = (row + col) % 2 ? '#ac8058' : '#39221a';
                    ctx.fillRect(col * size, row * size, size, size);
                    ctx.strokeStyle = '#130e0b55';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(col * size, row * size, size, size);
                }
            }
            for (let i = 0; i < 5000; i++) {
                const y = random() * w;
                const x = random() * w;
                const length = 30 + random() * 900;
                const slope = random() * 10 - 5;
                ctx.strokeStyle = random() < .5 ? '#ffdb9716' : '#0a010018';
                ctx.lineWidth = .5 + random() * 2;
                ctx.beginPath();
                ctx.moveTo(x - length, y);
                ctx.bezierCurveTo(x - 80, y + slope, x - 20, y - slope, x + length, y);
                ctx.stroke();
            }
        });
    }

    function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
        const object = new THREE.Mesh(geometry, material);
        object.position.set(x, y, z);
        parent.add(object);
        return object;
    }

    function makeBoard() {
        const surface = new THREE.MeshStandardMaterial({
            map: boardMap(), roughness: .36, metalness: .08
        });
        const board = mesh(scene, new THREE.PlaneGeometry(9.6, 9.6), surface, -.6, 0, -.6);
        board.rotation.x = -Math.PI / 2;
        board.receiveShadow = true;
        const edge = new THREE.MeshStandardMaterial({ color: 0x29180f, roughness: .32 });
        mesh(scene, new THREE.BoxGeometry(10.15, .3, 10.15), edge, -.6, -.155, -.6);
        const line = new THREE.MeshStandardMaterial({ color: 0xb6874f, metalness: .75, roughness: .25 });
        for (const sign of [-1, 1]) {
            mesh(scene, new THREE.BoxGeometry(9.8, .01, .025), line, -.6, 0, -.6 + sign * 4.89);
            mesh(scene, new THREE.BoxGeometry(.025, .01, 9.8), line, -.6 + sign * 4.89, 0, -.6);
        }
    }

    function makePieces() {
        const ivory = new THREE.MeshStandardMaterial({ color: 0xfff0d9, roughness: .23, metalness: .09 });
        const ebony = new THREE.MeshStandardMaterial({ color: 0x232327, roughness: .19, metalness: .48 });
        const brass = new THREE.MeshStandardMaterial({ color: 0xe4a757, roughness: .22, metalness: .72 });
        const shadowMap = texture(128, 128, ctx => {
            const shadow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
            shadow.addColorStop(0, '#000');
            shadow.addColorStop(.54, '#000e');
            shadow.addColorStop(.7, '#0006');
            shadow.addColorStop(1, '#0000');
            ctx.fillStyle = shadow;
            ctx.fillRect(0, 0, 128, 128);
        });
        const contact = new THREE.MeshBasicMaterial({
            map: shadowMap, transparent: true, opacity: .91, depthWrite: false
        });

        // Profiles are radii and heights for a turned Staunton-style set.
        const base = [
            [0, 0], [.45, 0], [.485, .012], [.501, .038], [.501, .075], [.49, .095],
            [.466, .11], [.461, .124], [.475, .136], [.485, .162], [.48, .187],
            [.46, .22], [.418, .249], [.353, .28], [.325, .309], [.318, .334],
            [.337, .346], [.344, .361], [.334, .383], [.298, .395]
        ];
        const shaft = [
            [.285, .41], [.25, .47], [.217, .57], [.192, .69], [.168, .88],
            [.158, 1.08], [.162, 1.19], [.18, 1.29], [.22, 1.37], [.273, 1.426],
            [.352, 1.465], [.362, 1.485], [.354, 1.513], [.317, 1.531],
            [.247, 1.542], [.236, 1.565], [.258, 1.579], [.275, 1.596], [.27, 1.616],
            [.25, 1.63], [.184, 1.646]
        ];
        const profiles = {
            king: [...base, ...shaft, [.209, 1.695], [.27, 1.76], [.315, 1.84], [.335, 1.91],
                [.335, 1.968], [.32, 1.994], [.289, 2.013], [.19, 2.022], [.182, 2.046],
                [.159, 2.062], [.09, 2.079], [.083, 2.115], [0, 2.115]],
            queen: [...base, ...shaft, [.193, 1.73], [.233, 1.81], [.313, 1.926],
                [.331, 1.961], [.324, 1.978], [.249, 1.969], [.17, 1.94], [0, 1.924]],
            rook: [...base, [.29, .43], [.275, .61], [.267, .82], [.28, 1.04],
                [.305, 1.115], [.365, 1.143], [.377, 1.171], [.367, 1.188],
                [.394, 1.228], [.4, 1.39], [.389, 1.405], [0, 1.405]],
            pawn: [...base, [.26, .435], [.193, .562], [.158, .722], [.162, .84],
                [.188, .89], [.252, .927], [.267, .95], [.259, .976], [.201, 1], [0, 1.01]]
        };
        const forms = {};
        for (const [type, profile] of Object.entries(profiles)) {
            forms[type] = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 64);
        }
        // Flared cross with rounded edges catches the key light on the crown.
        const crossOutline = new THREE.Shape();
        crossOutline.moveTo(-.062, 0);
        for (const [x, y] of [
            [.062, 0], [.04, .226], [.179, .213], [.179, .31], [.04, .296],
            [.056, .42], [-.056, .42], [-.04, .296], [-.179, .31], [-.179, .213],
            [-.04, .226], [-.062, 0]
        ]) {
            crossOutline.lineTo(x, y);
        }
        const cross = new THREE.ExtrudeGeometry(crossOutline, {
            depth: .064, bevelThickness: .015, bevelSize: .011, bevelSegments: 4
        });
        const footBand = new THREE.TorusGeometry(.464, .012, 8, 64);
        const collarBand = new THREE.TorusGeometry(.238, .012, 8, 64);
        const shadowPlane = new THREE.PlaneGeometry(1.68, 1.68);
        const pawnHead = new THREE.SphereGeometry(.292, 36, 24);
        const merlon = new THREE.BoxGeometry(.162, .17, .109);
        const pearl = new THREE.SphereGeometry(.046, 14, 12);

        function piece(type, material, column, row, size = 1) {
            const group = new THREE.Group();
            group.position.set(column * 1.2, 0, row * 1.2);
            group.scale.setScalar(size);
            scene.add(group);
            mesh(group, forms[type], material);
            mesh(group, footBand, brass, 0, .121).rotation.x = Math.PI / 2;
            if (type === 'king' || type === 'queen') {
                mesh(group, collarBand, brass, 0, 1.56).rotation.x = Math.PI / 2;
            }
            if (type === 'king') {
                group.rotation.y = .13;
                mesh(group, cross, material, 0, 2.103, -.032);
            } else if (type === 'pawn') {
                mesh(group, pawnHead, material, 0, 1.229);
            } else if (type === 'rook') {
                for (let i = 0; i < 8; i++) {
                    const angle = i * Math.PI / 4;
                    mesh(group, merlon, material, .34 * Math.sin(angle), 1.48, .34 * Math.cos(angle)).rotation.y = angle;
                }
            } else if (type === 'queen') {
                mesh(group, new THREE.SphereGeometry(.167, 30, 18), material, 0, 1.964);
                mesh(group, pearl, brass, 0, 2.15);
                for (let i = 0; i < 10; i++) {
                    const angle = i * Math.PI / 5;
                    mesh(group, pearl, material, .304 * Math.sin(angle), 1.994, .304 * Math.cos(angle));
                }
            }
            group.children.forEach(part => { part.castShadow = true; });
            mesh(group, shadowPlane, contact, 0, .003).rotation.x = -Math.PI / 2;
        }

        piece('king', ivory, 0, 0, 1.1);
        piece('queen', ebony, -2, 0);
        piece('rook', ebony, 1, -1);
        piece('pawn', ebony, -1, 1, .79);
        piece('pawn', ivory, 2, 2, .79);
        piece('pawn', ebony, -3, -2, .79);
        piece('rook', ivory, -4, -1, .95);
        piece('pawn', ivory, -2, -2, .74);
        piece('queen', ebony, 2, -3);
        piece('pawn', ivory, 2, -2, .79);
        piece('pawn', ebony, 3, -1, .79);
    }

    function illuminate() {
        const key = new THREE.DirectionalLight(0xffeadd, 2.1);
        key.position.set(-2, 5, 5);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .1, far: 19 });
        key.shadow.normalBias = .016;
        key.shadow.bias = -.0007;
        scene.add(key);
        const rim = new THREE.PointLight(0xffad59, 94, 10);
        rim.position.set(1.6, 3.1, -3.1);
        scene.add(rim);
        const fill = new THREE.PointLight(0xd7e5ff, 32, 10);
        fill.position.set(4.8, 3.5, 1.9);
        scene.add(fill);
        scene.add(new THREE.HemisphereLight(0xfff7ed, 0x673b20, .56));
    }

    function draw(time) {
        if (!motion.matches) frame = requestAnimationFrame(draw);
        if (previousTime && time - previousTime < 1000 / 30 - 1) return;
        if (previousTime) elapsed += Math.min(time - previousTime, 90) / 1000;
        previousTime = time;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w < 1 || h < 1) return;
        if (width !== w || height !== h) {
            width = w;
            height = h;
            renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2250000 / (w * h))));
            renderer.setSize(w, h, false);
            camera.setViewOffset(w, h, portrait.matches ? 0 : -.19 * w, 0, w, h);

            // Crop the studio lights instead of stretching them on narrow screens.
            const coverage = Math.min(1, w / (2 * h));
            scene.background.repeat.x = coverage;
            scene.background.offset.x = Math.min(1 - coverage, .69 - (portrait.matches ? .5 : .69) * coverage);
            scene.background.updateMatrix();
        }
        const theta = .455 + .075 * Math.sin(elapsed * .16);
        const distance = 7.75 + .12 * Math.sin(elapsed * .19);
        camera.position.set(Math.sin(theta) * distance, 3.36 + .08 * Math.sin(elapsed * .21), Math.cos(theta) * distance);
        camera.lookAt(0, 1.14, 0);
        renderer.render(scene, camera);
        if (canvas.dataset.state !== 'ready') canvas.dataset.state = 'ready';
    }

    function initialize() {
        if (!window.THREE) return fallback();
        const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
        if (!context) return fallback();
        renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = .88;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;

        scene = new THREE.Scene();
        scene.background = backdrop();
        scene.environment = studio();
        scene.environmentIntensity = .86;
        scene.fog = new THREE.FogExp2(0x211a16, .033);
        camera = new THREE.PerspectiveCamera(30, 1, .1, 48);
        makeBoard();
        makePieces();
        illuminate();
        canvas.addEventListener('webglcontextlost', fallback);
        document.addEventListener('visibilitychange', refresh);
        motion.addEventListener('change', refresh);
        new ResizeObserver(refresh).observe(canvas);
        refresh();
    }

    try {
        initialize();
    } catch (error) {
        console.warn('Chess scene unavailable. Showing the still image.', error);
        fallback();
    }
})();
