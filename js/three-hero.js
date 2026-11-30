/* three-hero.js — lazy WebGL hero: kuromi plane + clearcoat trinkets, mouse camera, scroll dolly, raycast pops ✦
   falls back to the CSS hero when WebGL is missing or calm mode is on */
import { $, rand, pick, clamp, reduce, noGL, mobile, ptr, scr, tick, burst, toast, blip, emit } from './core.js';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';

function hasWebGL() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
    catch { return false; }
}

export const hero3d = { ready: false, popped: 0, trinkets: 0 };

export async function initThreeHero() {
    const canvas = $('.hero-gl'), hero = $('.hero');
    if (!canvas || reduce || noGL || !hasWebGL()) return false;
    let THREE;
    try { THREE = await import(THREE_URL); } catch (e) { console.info('three.js unavailable, keeping the css hero ♡'); return false; }

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile(), alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x100b18, 8, 22);
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
    cam.position.set(0, 0, 9);

    scene.add(new THREE.AmbientLight(0xd7a7ff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 6); scene.add(key);
    const rim = new THREE.PointLight(0xff9acb, 30, 20); rim.position.set(-4, -2, 3); scene.add(rim);

    /* kuromi on an alpha-tested plane + soft glow sprite */
    const tex = await new THREE.TextureLoader().loadAsync('kuromi-512.webp');
    tex.colorSpace = THREE.SRGBColorSpace;
    const aspect = tex.image.height / tex.image.width;
    const kPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2 * aspect),
        new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.4, transparent: true }));
    kPlane.position.set(mobile() ? 0 : 2.6, mobile() ? -1.2 : 0, -1.5);
    scene.add(kPlane);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128;
    const g = gc.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, '#ff9acbaa'); grd.addColorStop(0.5, '#a75ce044'); grd.addColorStop(1, '#0000');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), depthWrite: false, transparent: true }));
    glow.scale.set(6, 6, 1); glow.position.copy(kPlane.position).z -= 0.4;
    scene.add(glow);

    /* trinket geometries built in code */
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.25);
    heartShape.bezierCurveTo(0, 0.5, -0.5, 0.55, -0.5, 0.2);
    heartShape.bezierCurveTo(-0.5, -0.1, -0.15, -0.3, 0, -0.5);
    heartShape.bezierCurveTo(0.15, -0.3, 0.5, -0.1, 0.5, 0.2);
    heartShape.bezierCurveTo(0.5, 0.55, 0, 0.5, 0, 0.25);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3, curveSegments: 10 });
    heartGeo.center();
    const starShape = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 0.16 : 0.5, a = i / 8 * Math.PI * 2 + Math.PI / 2;
        i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
    starGeo.center();
    const sphereGeo = new THREE.SphereGeometry(0.38, 12, 10);
    const jawGeo = new THREE.BoxGeometry(0.42, 0.2, 0.32);
    const eyeGeo = new THREE.SphereGeometry(0.09, 8, 6);
    const torusGeo = new THREE.TorusGeometry(0.22, 0.08, 8, 20);
    const knotGeo = new THREE.SphereGeometry(0.1, 10, 8);

    const COLORS = [0xd7a7ff, 0xff9acb, 0x7a3fa8, 0xffc4e1];
    const mat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1025 });
    const makers = {
        heart: c => new THREE.Mesh(heartGeo, mat(c)),
        star: c => new THREE.Mesh(starGeo, mat(c)),
        skull: () => {
            const gp = new THREE.Group(), m = mat(0xfff4fb);
            gp.add(new THREE.Mesh(sphereGeo, m));
            const jaw = new THREE.Mesh(jawGeo, m); jaw.position.y = -0.3; gp.add(jaw);
            for (const x of [-0.13, 0.13]) { const e = new THREE.Mesh(eyeGeo, dark); e.position.set(x, 0, 0.32); gp.add(e); }
            return gp;
        },
        bow: c => {
            const gp = new THREE.Group(), m = mat(c);
            for (const s of [-1, 1]) { const t = new THREE.Mesh(torusGeo, m); t.scale.set(1, 0.6, 0.6); t.position.x = s * 0.22; t.rotation.z = s * 0.3; gp.add(t); }
            gp.add(new THREE.Mesh(knotGeo, m));
            return gp;
        }
    };
    const kinds = Object.keys(makers);
    const COUNT = mobile() ? 9 : 18;
    hero3d.trinkets = COUNT;
    const trinkets = [];
    const spawn = (t) => {
        t.obj.position.set(rand(-6, 6), rand(-3.2, 3.2), rand(-4, 3.5));
        t.base = t.obj.position.y; t.dead = false; t.obj.visible = true; t.obj.scale.setScalar(0.001); t.grow = 0;
    };
    for (let i = 0; i < COUNT; i++) {
        const kind = kinds[i % kinds.length];
        const obj = makers[kind](pick(COLORS));
        obj.rotation.set(rand(0, 6), rand(0, 6), 0);
        obj.traverse(o => { o.userData.root = obj; });
        scene.add(obj);
        const t = { obj, kind, spin: rand(0.2, 0.6) * (Math.random() < 0.5 ? -1 : 1), phase: rand(0, 6), size: rand(0.7, 1.25) };
        spawn(t);
        trinkets.push(t);
    }

    /* sizing */
    const resize = () => {
        const w = hero.clientWidth, h = hero.clientHeight;
        renderer.setSize(w, h, false);
        cam.aspect = w / h; cam.updateProjectionMatrix();
    };
    resize();
    addEventListener('resize', resize);

    /* raycast pops */
    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
    canvas.addEventListener('pointerdown', e => {
        const r = canvas.getBoundingClientRect();
        v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
        ray.setFromCamera(v2, cam);
        const live = trinkets.filter(t => !t.dead).map(t => t.obj);
        const hit = ray.intersectObjects(live, true)[0];
        if (!hit) return;
        const t = trinkets.find(x => x.obj === hit.object.userData.root);
        t.dead = true; t.obj.visible = false;
        burst(e.clientX, e.clientY, 14, t.kind === 'skull' ? [':skull:', '✦', ':heart:'] : ['♡', '✦', ':bow:', '✧'], 40, 110);
        blip('pop');
        hero3d.popped++;
        toast(pick([`pop! ${t.kind} #${hero3d.popped} ✦`, 'boop ♡', 'it\'ll grow back, promise :bow:']));
        emit('trinket-pop', hero3d.popped);
        setTimeout(() => spawn(t), rand(4000, 8000));
    });
    canvas.style.cursor = 'pointer';

    /* render only while the hero is on screen */
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
    document.documentElement.classList.add('gl-on');
    hero3d.ready = true;

    tick((t) => {
        if (!visible) return;
        const s = t / 1000, hp = clamp(scr.y / scr.vh, 0, 1.2);
        for (const tr of trinkets) {
            if (tr.dead) continue;
            tr.grow = Math.min(1, tr.grow + 0.03);
            tr.obj.scale.setScalar(tr.size * (1 - Math.pow(1 - tr.grow, 3)));
            tr.obj.rotation.y += tr.spin * 0.01;
            tr.obj.rotation.x += tr.spin * 0.004;
            tr.obj.position.y = tr.base + Math.sin(s * 1.2 + tr.phase) * 0.25;
        }
        kPlane.position.y += ((mobile() ? -1.2 : 0) + Math.sin(s * 1.5) * 0.15 - kPlane.position.y) * 0.1;
        glow.material.opacity = 0.75 + Math.sin(s * 2) * 0.2;
        /* mouse camera + dolly forward through the trinkets on scroll */
        const ox = ptr.sx - 0.5, oy = ptr.sy - 0.5;
        cam.position.x += (ox * 2.2 - cam.position.x) * 0.06;
        cam.position.y += (-oy * 1.4 - cam.position.y) * 0.06;
        cam.position.z = 9 - hp * 9.5;
        cam.lookAt(0, 0, cam.position.z - 9);
        canvas.style.opacity = (1 - clamp((hp - 0.6) * 2.5, 0, 1)).toFixed(3);
        renderer.render(scene, cam);
    });
    return true;
}
