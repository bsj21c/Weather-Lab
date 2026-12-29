// MapStory의 3D 도시판. three.js로 실제 건물 모양을 세우고 그 위를 비행함.
// 건물: 국토교통부 GIS건물통합정보(2026-12-09). 높이가 없으면 층수, 둘 다 없으면 넓이로 어림.
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import route from './map-story.route.json';
import {ARRIVE, BLUE, FLY, INK, Pin, RED, Title, Total, Traveler, ZOOM, clamp, ease, mix, pointAt, smoothAt} from './map-story.jsx';

const FOV = 48;
const HAZE = '#cfe3f1';
const SUN = new THREE.Vector3(0.5, 0.62, 0.6).normalize();
// 결과가 매번 같도록 정해진 난수 사용
const rand = (n) => {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
};

/* ---------- 카메라 ---------- */

const cameraAt = (frame, width, height, mapSize) => {
	const progress = interpolate(frame, [FLY, ARRIVE], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
	const zoom = interpolate(frame, [ZOOM, FLY], [0, 1], {...clamp, easing: ease});
	const back = interpolate(frame, [ARRIVE + 14, 520], [0, 1], {...clamp, easing: ease});
	const drift = interpolate(frame, [0, ZOOM], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const follow = smoothAt(progress);
	const whole = [2060, 1500];
	const wide = [mapSize.width / 2 + 180, mapSize.height / 2 + 160];
	const [x, z] = [0, 1].map((a) => mix(mix(wide[a], follow[a], zoom), whole[a], back));
	// 거리, 내려다보는 각도(90이면 바로 위), 바라보는 방향(0이면 북쪽)
	const distance = Math.exp(mix(mix(Math.log(mix(1880, 1720, drift)), Math.log(mix(360, 440, progress)), zoom), Math.log(1280), back));
	const tilt = mix(mix(50, 18.5, zoom), 40, back);
	const heading = interpolate(frame, [0, ZOOM, FLY, ARRIVE, 540], [14, 6, -38, -82, -8], {...clamp, easing: Easing.inOut(Easing.sin)});
	const rad = Math.PI / 180;
	const flat = Math.cos(tilt * rad) * distance;
	const camera = new THREE.PerspectiveCamera(FOV, width / height, 5, 9000);
	camera.position.set(x - Math.sin(heading * rad) * flat, Math.sin(tilt * rad) * distance, z + Math.cos(heading * rad) * flat);
	camera.lookAt(x, 0, z);
	camera.updateMatrixWorld();
	const v = new THREE.Vector3();
	const project = ([mx, my]) => {
		v.set(mx, 3, my);
		const f = Math.min(1.1, Math.max(0.55, 560 / v.distanceTo(camera.position)));
		v.project(camera);
		return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, f};
	};
	return {camera, progress, project, target: [x, z], distance};
};

/* ---------- 도시 ---------- */

// 건물 용도별 모형: 0 아파트·연립, 1 업무·숙박, 2 단독주택, 3 상가 등
const glass = (c, x, y, w, h, top, bottom) => {
	const g = c.createLinearGradient(0, y, 0, y + h);
	g.addColorStop(0, top);
	g.addColorStop(1, bottom);
	c.fillStyle = g;
	c.fillRect(x, y, w, h);
};
const KINDS = [
	{floor: 2.95, bay: 4.2, colors: ['#f6f2ea', '#efe9df', '#e9ecee', '#f3e8da', '#e3e0da'], roofs: ['#c9cbc8', '#bfc4c4', '#d3cfc6'], face: (c) => {
		glass(c, 7, 12, 50, 32, '#9db7c9', '#7f9cb1');
		c.fillStyle = '#eef0f0';
		c.fillRect(30, 12, 4, 32);
		c.fillStyle = '#d6d6d2';
		c.fillRect(0, 46, 64, 7);
	}},
	{floor: 4, bay: 3, colors: ['#a9c4d8', '#93b3cb', '#b9ccd8', '#8aa7ba', '#c6d2d8'], roofs: ['#aeb7bd', '#9ea9b1', '#c0c5c8'], face: (c) => {
		glass(c, 3, 4, 58, 44, '#c4dbea', '#86a9c2');
		c.fillStyle = '#7d95a6';
		c.fillRect(0, 50, 64, 14);
	}},
	{floor: 3.1, bay: 4.5, colors: ['#c98f73', '#b97f66', '#d8b795', '#cfa286', '#e2cdb2', '#a9705a'], roofs: ['#7fa58a', '#8fae96', '#b9b6ad', '#a7a59d', '#94a9a0'], face: (c) => {
		glass(c, 17, 18, 30, 26, '#8fa9bb', '#6e8a9e');
		c.fillStyle = '#ece6dc';
		c.fillRect(15, 44, 34, 4);
	}},
	{floor: 3.6, bay: 3.8, colors: ['#f0ebe1', '#e2dfd8', '#d9dfe4', '#e6d8c6', '#cfd6db', '#d9c3ad'], roofs: ['#c4c4be', '#a9b9ae', '#b4b9ba', '#d0cbc0'], face: (c) => glass(c, 6, 13, 52, 36, '#a9c4d8', '#86a5bd')},
];

let cityData = null;
const loadCity = () => {
	cityData ??= fetch(staticFile('gangnam-buildings-real.json')).then((r) => {
		if (!r.ok) throw new Error('건물 자료를 불러오지 못했습니다');
		return r.json();
	}).then(({metre, buildings}) => {
		const walls = KINDS.map(() => ({p: [], n: [], u: [], c: [], i: []}));
		const roof = {p: [], n: [], c: [], i: []};
		const palettes = KINDS.map((k) => k.colors.map((c) => new THREE.Color(c)));
		const roofs = KINDS.map((k) => k.roofs.map((c) => new THREE.Color(c)));
		const addWalls = (wall, pts, y0, y1, rgb, floors, bay) => pts.forEach((p, k) => {
			const q = pts[(k + 1) % pts.length];
			const length = p.distanceTo(q);
			if (length < 0.05) return;
			const s = wall.p.length / 3;
			const [nx, nz] = [(q.y - p.y) / length, -(q.x - p.x) / length];
			// 좁은 벽에는 창문을 넣지 않음
			const bays = length / metre < 2 ? 0 : Math.max(1, Math.round(length / metre / bay));
			wall.p.push(p.x, y0, p.y, q.x, y0, q.y, q.x, y1, q.y, p.x, y1, p.y);
			for (let r = 0; r < 4; r++) {
				wall.n.push(nx, 0, nz);
				wall.c.push(...rgb);
			}
			const v = floors ? floors : 0;
			wall.u.push(0, 0, bays, 0, bays, v, 0, v);
			wall.i.push(s, s + 2, s + 1, s, s + 3, s + 2);
		});
		const addRoof = (outer, holes, h, rgb) => {
			const s = roof.p.length / 3;
			[outer, ...holes].flat().forEach((p) => {
				roof.p.push(p.x, h, p.y);
				roof.n.push(0, 1, 0);
				roof.c.push(...rgb);
			});
			THREE.ShapeUtils.triangulateShape(outer, holes).forEach(([a, bb, c]) => roof.i.push(s + a, s + c, s + bb));
		};
		buildings.forEach(([height, kind, ...rings], index) => {
			const m = height / 10;
			const h = m * metre;
			const style = KINDS[kind];
			const [outer, ...holes] = rings.map((r) => Array.from({length: r.length / 2}, (_, k) => new THREE.Vector2(r[k * 2] / 10, r[k * 2 + 1] / 10)));
			const base = palettes[kind][Math.floor(rand(index) * palettes[kind].length)];
			const shade = 0.92 + rand(index + 0.5) * 0.1;
			const rgb = [base.r * shade, base.g * shade, base.b * shade];
			const top = roofs[kind][Math.floor(rand(index + 0.25) * roofs[kind].length)];
			const floors = Math.max(1, Math.round(m / style.floor));
			for (const ring of [outer, ...holes]) addWalls(walls[kind], ring, 0, h, rgb, floors, style.bay);
			addRoof(outer, holes, h, [top.r * shade, top.g * shade, top.b * shade]);
			// 옥탑: 계단실과 승강기 기계실
			const area = Math.abs(THREE.ShapeUtils.area(outer)) / metre / metre;
			if (m < 7 || area < 60) return;
			const c = outer.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(outer.length);
			const inside = outer.reduce((r, a, k) => {
				const b = outer[(k + 1) % outer.length];
				return a.y > c.y !== b.y > c.y && c.x < ((b.x - a.x) * (c.y - a.y)) / (b.y - a.y) + a.x ? !r : r;
			}, false);
			if (!inside || holes.length) return;
			let e = outer[1].clone().sub(outer[0]);
			outer.forEach((p, k) => {
				const d = outer[(k + 1) % outer.length].clone().sub(p);
				if (d.length() > e.length()) e = d;
			});
			e.normalize();
			const size = Math.min(16, Math.sqrt(area) * 0.3) * metre * 0.5;
			const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => new THREE.Vector2(c.x + (e.x * u * 1.3 - e.y * v) * size, c.y + (e.y * u * 1.3 + e.x * v) * size));
			const up = h + (m > 40 ? 5.5 : 2.8) * metre;
			addWalls(walls[kind], box, h, up, rgb, 0, 1000);
			addRoof(box, [], up, rgb.map((v) => v * 0.92));
		});
		return {walls, roof};
	});
	return cityData;
};

const toGeometry = ({p, n, u, c, i}) => {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
	if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
	g.setIndex(i);
	return g;
};

const paint = (w, h, draw) => {
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	draw(canvas.getContext('2d'));
	const t = new THREE.CanvasTexture(canvas);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

const createWorld = async (canvas, {width, height, map, mapSize}) => {
	const [city, ground] = await Promise.all([loadCity(), new THREE.TextureLoader().loadAsync(staticFile(map))]);
	const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
	renderer.setPixelRatio(1);
	renderer.setSize(width, height, false);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog(HAZE, 1200, 4200);

	const sky = new THREE.Mesh(new THREE.SphereGeometry(7000, 32, 24), new THREE.ShaderMaterial({
		side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {sun: {value: SUN}, haze: {value: new THREE.Color(HAZE)}},
		vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: `varying vec3 v; uniform vec3 sun; uniform vec3 haze;
			void main(){ vec3 d = normalize(v); vec3 c = mix(haze, vec3(0.07, 0.27, 0.66), smoothstep(0.0, 0.5, d.y));
			c += vec3(1.0, 0.85, 0.6) * pow(max(dot(d, sun), 0.0), 60.0) * 0.6; gl_FragColor = vec4(c, 1.0);
			#include <colorspace_fragment>
			}`,
	}));
	scene.add(sky);

	scene.add(new THREE.HemisphereLight('#dcecff', '#cfc9ba', 2.0));
	const sun = new THREE.DirectionalLight('#fff0d6', 2.3);
	sun.castShadow = true;
	sun.shadow.mapSize.set(4096, 4096);
	sun.shadow.bias = -0.0006;
	sun.shadow.normalBias = 0.6;
	scene.add(sun, sun.target);

	ground.colorSpace = THREE.SRGBColorSpace;
	ground.anisotropy = 16;
	const land = new THREE.Mesh(new THREE.PlaneGeometry(mapSize.width, mapSize.height).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({map: ground}));
	land.position.set(mapSize.width / 2, 0, mapSize.height / 2);
	land.receiveShadow = true;
	const beyond = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({color: '#dfe5dd'}));
	beyond.position.set(mapSize.width / 2, -3, mapSize.height / 2);
	scene.add(beyond, land);

	const walls = KINDS.map(({face}, k) => {
		const windows = paint(64, 64, (c) => {
			c.fillStyle = '#fff';
			c.fillRect(0, 0, 64, 64);
			face(c);
		});
		windows.wrapS = windows.wrapT = THREE.RepeatWrapping;
		return new THREE.Mesh(toGeometry(city.walls[k]), new THREE.MeshLambertMaterial({vertexColors: true, map: windows, side: THREE.DoubleSide}));
	});
	const roofs = new THREE.Mesh(toGeometry(city.roof), new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}));
	for (const m of [...walls, roofs]) {
		m.castShadow = true;
		m.receiveShadow = true;
		scene.add(m);
	}

	// 경로: 건물에 가린 부분은 옅게 비쳐 보임
	const N = 900;
	const curve = new THREE.CatmullRomCurve3(Array.from({length: 260}, (_, i) => {
		const [x, z] = pointAt(i / 259);
		return new THREE.Vector3(x, 0, z);
	}));
	const lines = [['#ffffff', 5.2, 1.6], [RED, 3.2, 3]].flatMap(([color, radius, y]) => {
		const g = new THREE.TubeGeometry(curve, N, radius, 8);
		g.scale(1, 0.25, 1);
		return [false, true].map((ghost) => {
			const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color, fog: false, transparent: ghost, opacity: ghost ? 0.4 : 1, depthTest: !ghost, depthWrite: !ghost}));
			mesh.position.y = y;
			mesh.renderOrder = ghost ? 5 : 1;
			mesh.visible = !(ghost && color === '#ffffff');
			scene.add(mesh);
			return mesh;
		});
	});

	const puff = paint(256, 128, (c) => {
		for (let i = 0; i < 26; i++) {
			const x = 50 + rand(i) * 156;
			const y = 74 - rand(i + 40) * 34 * (1 - Math.abs(x - 128) / 110);
			const r = 18 + rand(i + 80) * 26;
			const g = c.createRadialGradient(x, y, 0, x, y, r);
			g.addColorStop(0, 'rgba(255,255,255,.55)');
			g.addColorStop(1, 'rgba(255,255,255,0)');
			c.fillStyle = g;
			c.fillRect(0, 0, 256, 128);
		}
	});
	const clouds = Array.from({length: 46}, (_, i) => {
		const angle = (i / 46) * Math.PI * 2 + rand(i) * 0.1;
		const far = 2500 + rand(i + 9) * 2200;
		const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map: puff, fog: false, transparent: true, opacity: 0.9, depthWrite: false}));
		const size = 600 + rand(i + 20) * 900;
		sprite.scale.set(size, size * 0.42, 1);
		sprite.userData = {x: 1920 + Math.cos(angle) * far, z: 1080 + Math.sin(angle) * far};
		sprite.position.y = 420 + rand(i + 31) * 620;
		scene.add(sprite);
		return sprite;
	});

	return {
		draw: ({camera, progress, target, distance}, frame) => {
			sky.position.copy(camera.position);
			const reach = Math.min(1700, distance * 1.25);
			sun.target.position.set(target[0], 0, target[1]);
			sun.position.copy(sun.target.position).addScaledVector(SUN, 3000);
			Object.assign(sun.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: 500, far: 6000});
			sun.shadow.camera.updateProjectionMatrix();
			// 멀리서 볼 때 지도가 안개에 묻히지 않게 거리에 맞춤
			scene.fog.near = Math.max(900, distance * 1.15);
			scene.fog.far = Math.max(2700, distance * 2.6);
			for (const l of lines) l.geometry.setDrawRange(0, Math.floor(progress * N) * 8 * 6);
			for (const c of clouds) c.position.set(c.userData.x + frame * 0.5, c.position.y, c.userData.z);
			renderer.render(scene, camera);
		},
		dispose: () => {
			scene.traverse((o) => {
				o.geometry?.dispose();
				o.material?.map?.dispose();
				o.material?.dispose();
			});
			sun.shadow.map?.dispose();
			renderer.dispose();
		},
	};
};

const City = ({view, map, mapSize}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const canvas = useRef(null);
	const world = useRef(null);
	const latest = useRef(null);
	latest.current = () => world.current?.draw(view, frame);

	useLayoutEffect(() => {
		let cancelled = false;
		const handle = delayRender('3D 도시 준비', {timeoutInMilliseconds: 90000});
		createWorld(canvas.current, {width, height, map, mapSize}).then((w) => {
			if (cancelled) return w.dispose();
			world.current = w;
			latest.current();
			continueRender(handle);
		}).catch((e) => !cancelled && cancelRender(e));
		return () => {
			cancelled = true;
			continueRender(handle);
			world.current?.dispose();
			world.current = null;
		};
	}, [width, height, map, mapSize.width, mapSize.height, delayRender, continueRender, cancelRender]);

	useLayoutEffect(() => latest.current(), [view, frame]);

	return <canvas ref={canvas} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;
};

export const MapStory3D = ({map, mapSize, start, end, distance, duration, credit}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const view = useMemo(() => cameraAt(frame, width, height, mapSize), [frame, width, height, mapSize.width, mapSize.height]);
	const {progress, project} = view;
	const passed = FLY + Math.round((ARRIVE - FLY) / 2);
	const midOut = interpolate(frame, [passed + 14, passed + 24], [1, 0], clamp);
	return (
		<AbsoluteFill style={{backgroundColor: HAZE, overflow: 'hidden', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
			<City view={view} map={map} mapSize={mapSize} />
			<Traveler progress={progress} project={project} />
			<Pin at={route[0]} delay={ZOOM + 34} color={BLUE} title="출발" text={start} project={project} label={interpolate(frame, [FLY + 6, FLY + 18, ARRIVE + 60, ARRIVE + 74], [1, 0, 0, 1], clamp)} />
			<div style={{opacity: midOut}}><Pin at={pointAt(0.5)} delay={passed - 34} color="#B85C00" title="중간 지점" text={`${(distance / 2).toFixed(1)}km · 도보 ${Math.round(duration / 2)}분`} project={project} /></div>
			<Pin at={route[route.length - 1]} delay={ARRIVE - 4} color={RED} title="도착" text={end} project={project} />
			<Title start={start} end={end} />
			<Total distance={distance} duration={duration} />
			<div style={{position: 'absolute', right: 24, bottom: 20, background: 'rgba(255,255,255,.82)', color: INK, fontSize: 22, padding: '4px 12px', borderRadius: 6}}>{credit}</div>
		</AbsoluteFill>
	);
};
