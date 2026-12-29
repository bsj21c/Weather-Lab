// MapStory의 자전거 시점판. 하늘에서 내려와 자전거를 타고 경로를 달린 뒤 다시 하늘로 올라감.
// 건물: 국토교통부 GIS건물통합정보(2026-12-09). 높이가 없으면 층수, 둘 다 없으면 넓이로 어림.
// 노면, 가로수, 가로등, 가게 앞면은 꾸민 것. 경로 자료는 map-story.ride.json(1m 간격).
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import ride from './map-story.ride.json';
import {BLUE, INK, Pin, RED, Title, clamp, ease, mix} from './map-story.jsx';

const HAZE = '#cfe3f1';
const SUN = new THREE.Vector3(0.5, 0.62, 0.6).normalize();
const M = 0.45774; // 1m = 지도 몇 px
// 결과가 매번 같도록 정해진 난수 사용
const rand = (n) => {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
};

/* ---------- 장면 시각(프레임) ---------- */
const DIVE = 78;
const RIDE = 156;
const MID = 606;
const STOP = 1060;
const RISE = 1105;
const DONE = 1180;
export const BIKE_FRAMES = 1260;

/* ---------- 주행 ---------- */
const N = ride.path.length / 2;
const roadAt = (m) => {
	const d = Math.min(N - 1.001, Math.max(0, m));
	const i = Math.floor(d);
	const k = d - i;
	return [0, 1].map((a) => ride.path[i * 2 + a] * (1 - k) + ride.path[i * 2 + 2 + a] * k);
};
// 출발·중간·도착에서는 실제처럼 달리고, 그 사이는 빨리 감기
const SLOW = 8;
const bump = (f, a, b) => {
	const up = Math.min(1, Math.max(0, (f - a) / 50));
	const down = Math.min(1, Math.max(0, (b - f) / 50));
	const e = (x) => x * x * x * (x * (x * 6 - 15) + 10);
	return e(up) * e(down);
};
const FAST = [[RIDE + 75, MID - 40], [MID + 50, STOP - 120]];
const slowSpeed = (f) => SLOW * interpolate(f, [RIDE, RIDE + 30, STOP - 45, STOP], [0, 1, 1, 0], clamp);
const travel = (() => {
	const at = [0];
	for (let f = 1; f <= BIKE_FRAMES; f++) at.push(at[f - 1] + slowSpeed(f) / 30);
	const half = [(N - 1) / 2 - at[MID], (N - 1) / 2 - (at[BIKE_FRAMES] - at[MID])];
	const sums = FAST.map(([a, b]) => Array.from({length: BIKE_FRAMES + 1}, (_, f) => bump(f, a, b)).reduce((x, y) => x + y, 0));
	let extra = 0;
	return at.map((v, f) => {
		FAST.forEach(([a, b], k) => { extra += (bump(f, a, b) * half[k]) / sums[k]; });
		return v + extra;
	});
})();
const distanceAt = (f) => {
	const c = Math.min(BIKE_FRAMES, Math.max(0, f));
	const i = Math.min(BIKE_FRAMES - 1, Math.floor(c));
	return mix(travel[i], travel[i + 1], c - i);
};
const speedAt = (f) => (distanceAt(f + 0.5) - distanceAt(f - 0.5)) * 30;
const hyper = (f) => Math.max(...FAST.map(([a, b]) => bump(f, a, b)));

// 방향은 앞뒤 시간의 평균이라 모퉁이에서 급히 꺾이지 않음
const rawHeading = (f) => {
	const s = distanceAt(f);
	const look = 5 + speedAt(f) * 0.12;
	const a = roadAt(Math.min(s, N - 8) - 2);
	const b = roadAt(Math.min(s, N - 8) + look);
	return [b[0] - a[0], b[1] - a[1]];
};
const headingAt = (f) => {
	let x = 0;
	let z = 0;
	const w = 4 + hyper(f) * 15;
	for (let k = -32; k <= 32; k++) {
		const g = Math.exp(-(k * k) / (2 * w * w));
		const [dx, dz] = rawHeading(f + k);
		const l = Math.hypot(dx, dz) || 1;
		x += (dx / l) * g;
		z += (dz / l) * g;
	}
	return Math.atan2(x, -z);
};

const turn = new THREE.Vector3();
const pose = (position, target) => {
	const o = new THREE.PerspectiveCamera();
	o.position.copy(position);
	o.lookAt(target);
	return {p: o.position, q: o.quaternion};
};
const skyPose = (frame) => {
	const end = frame > STOP;
	const drift = interpolate(frame, [0, RIDE], [0, 1], clamp);
	const [x, z, distance, tilt, heading] = end ? [2060, 1500, 1330, 42, interpolate(frame, [RISE, BIKE_FRAMES], [-14, -6], clamp)] : [2100, 1240, mix(1880, 1660, drift), 50, mix(14, 4, drift)];
	const rad = Math.PI / 180;
	const flat = Math.cos(tilt * rad) * distance;
	return pose(new THREE.Vector3(x - Math.sin(heading * rad) * flat, Math.sin(tilt * rad) * distance, z + Math.cos(heading * rad) * flat), new THREE.Vector3(x, 0, z));
};
const ridePose = (frame) => {
	const s = distanceAt(frame);
	const [cx, cz] = roadAt(s);
	const calm = 1 - hyper(frame);
	const moving = Math.min(1, speedAt(frame) / SLOW);
	const yaw = headingAt(frame);
	// 도착하면 강 쪽으로 고개를 돌림
	const gaze = interpolate(frame, [STOP - 50, STOP + 20], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
	const river = -0.42;
	const swing = Math.atan2(Math.sin(river - yaw), Math.cos(river - yaw));
	const head = yaw + swing * gaze;
	const lean = Math.max(-0.12, Math.min(0.12, (headingAt(frame + 6) - headingAt(frame - 6)) * 0.35)) || 0;
	const pedal = frame * 0.24;
	const height = (1.62 + Math.sin(pedal * 2) * 0.012 * calm * moving) * M;
	const side = (0.72 + Math.sin(pedal) * 0.03 * calm * moving) * M;
	const p = new THREE.Vector3(cx + Math.cos(yaw) * side, height, cz + Math.sin(yaw) * side);
	turn.set(p.x + Math.sin(head) * 10, height - 0.95 + gaze * 0.75, p.z - Math.cos(head) * 10);
	const o = pose(p, turn);
	o.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -lean + Math.sin(pedal) * 0.006 * calm * moving));
	return {...o, yaw, lean, gaze};
};

const cameraAt = (frame, width, height) => {
	const down = interpolate(frame, [DIVE, RIDE], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const up = interpolate(frame, [RISE, DONE], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const k = down * (1 - up);
	const r = ridePose(frame);
	const a = skyPose(frame);
	const camera = new THREE.PerspectiveCamera(mix(48, 66, k), width / height, 0.08, 9000);
	// 높이는 비율로 줄여 땅에 가까울수록 천천히 내려앉음
	const y = Math.exp(mix(Math.log(a.p.y), Math.log(r.p.y), k));
	const h = 1 - Math.min(1, (y - r.p.y) / (a.p.y - r.p.y));
	camera.position.set(mix(a.p.x, r.p.x, h), y, mix(a.p.z, r.p.z, h));
	camera.quaternion.slerpQuaternions(a.q, r.q, k ** 1.6);
	camera.updateMatrixWorld();
	const v = new THREE.Vector3();
	const project = ([mx, my]) => {
		v.set(mx, 0, my);
		const f = Math.min(1.1, Math.max(0.5, 560 / v.distanceTo(camera.position)));
		const behind = v.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.5;
		v.project(camera);
		return {x: behind ? -4000 : ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, f};
	};
	const s = distanceAt(frame);
	return {camera, project, ride: k, high: 1 - h, s, r, target: [mix(a.p.x, r.p.x, h), mix(1300, r.p.z, h)], frame};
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
		const shops = {p: [], n: [], u: [], c: [], i: []};
		const cells = new Set();
		for (let k = 0; k < N; k += 8) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) cells.add(`${Math.floor(ride.path[k * 2] / 16) + a},${Math.floor(ride.path[k * 2 + 1] / 16) + b}`);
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
			if (ride.skip.includes(index)) return;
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
			if ((kind === 1 || kind === 3) && m > 3.5 && cells.has(`${Math.floor(outer[0].x / 16)},${Math.floor(outer[0].y / 16)}`)) {
				const c0 = outer.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(outer.length);
				const front = outer.map((p) => p.clone().add(p.clone().sub(c0).normalize().multiplyScalar(0.12 * M)));
				const from = shops.u.length;
				addWalls(shops, front, 0, 3.5 * M, [1, 1, 1], 1, 4);
				const shift = Math.floor(rand(index + 0.7) * 8);
				for (let q = from; q < shops.u.length; q += 2) shops.u[q] = (shops.u[q] + shift) / 8;
			}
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
		return {walls, roof, shops};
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

/* ---------- 길가 ---------- */

// 가게 앞면 8종을 가로로 이어 붙임 (간판에는 글자 없음)
const shopTexture = () => {
	const signs = ['#c8452f', '#23614a', '#1f4f8f', '#e0a526', '#3a3a3f', '#8a3d62', '#2f8291', '#b8622d'];
	const t = paint(2048, 256, (c) => {
		signs.forEach((sign, i) => {
			c.save();
			c.translate(i * 256, 0);
			c.fillStyle = '#d5d1c8';
			c.fillRect(0, 0, 256, 256);
			c.fillStyle = sign;
			c.fillRect(6, 14, 244, 52);
			c.fillStyle = 'rgba(255,255,255,.85)';
			for (let k = 0; k < 3 + (i % 3); k++) c.fillRect(40 + k * 34, 30, 22, 20);
			glass(c, 12, 78, 232, 162, i % 2 ? '#f3dfb2' : '#9fbccb', i % 2 ? '#b99a68' : '#5b7889');
			c.fillStyle = 'rgba(40,50,60,.55)';
			for (let k = 0; k < 5; k++) c.fillRect(22 + k * 30, 190 - rand(i * 9 + k) * 40, 20, 50 + rand(i * 9 + k) * 40);
			c.fillStyle = '#39434b';
			c.fillRect(168, 78, 8, 162);
			c.fillRect(12, 76, 232, 6);
			c.fillRect(182, 160, 5, 34);
			if (i % 3 === 0) {
				for (let k = 0; k < 8; k++) {
					c.fillStyle = k % 2 ? '#fff' : sign;
					c.fillRect(8 + k * 30, 70, 30, 26);
				}
			}
			c.restore();
		});
	});
	t.wrapS = THREE.RepeatWrapping;
	return t;
};

const normalAt = (i) => {
	const a = Math.max(0, i - 2);
	const b = Math.min(N - 1, i + 2);
	const dx = ride.path[b * 2] - ride.path[a * 2];
	const dz = ride.path[b * 2 + 1] - ride.path[a * 2 + 1];
	const l = Math.hypot(dx, dz) || 1;
	return [-dz / l, dx / l];
};
// 경로를 따라 까는 띠. 건물이 가까우면 폭이 좁아짐
const ribbon = (half, y, repeat, texture) => {
	const p = [];
	const u = [];
	const n = [];
	const idx = [];
	for (let i = 0; i < N; i++) {
		const [nx, nz] = normalAt(i);
		const w = Math.min(half, Math.max(1, ride.clear[i] - 0.4)) * M;
		for (const s of [-1, 1]) {
			p.push(ride.path[i * 2] + nx * w * s, y * M, ride.path[i * 2 + 1] + nz * w * s);
			u.push((s + 1) / 2, i / repeat);
			n.push(0, 1, 0);
		}
		if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
	g.setIndex(idx);
	texture.wrapT = THREE.RepeatWrapping;
	texture.anisotropy = 16;
	const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({map: texture, side: THREE.DoubleSide}));
	mesh.receiveShadow = true;
	return mesh;
};

const speckle = (c, w, h, count, light, dark) => {
	for (let i = 0; i < count; i++) {
		c.fillStyle = rand(i) > 0.5 ? light : dark;
		c.fillRect(rand(i + 0.3) * w, rand(i + 0.6) * h, 1.5 + rand(i + 0.9) * 2, 1.5 + rand(i + 0.8) * 2);
	}
};

const createStreet = (image, mapSize) => {
	const group = new THREE.Group();
	// 보도블록 (폭 7m, 길이 3.5m)
	group.add(ribbon(3.7, 0.03, 3.5, paint(1024, 512, (c) => {
		c.fillStyle = '#a7a39b';
		c.fillRect(0, 0, 1024, 512);
		for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) {
			const v = 158 + rand(x * 17 + y * 31) * 34;
			c.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
			c.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 29);
		}
		c.fillStyle = '#c9c6bf';
		c.fillRect(0, 0, 18, 512);
		c.fillRect(1006, 0, 18, 512);
	})));
	// 자전거도로 (폭 3m, 길이 24m)
	group.add(ribbon(1.55, 0.06, 24, paint(512, 4096, (c) => {
		c.fillStyle = '#8d4a3c';
		c.fillRect(0, 0, 512, 4096);
		speckle(c, 512, 4096, 26000, 'rgba(225,160,140,.28)', 'rgba(40,16,12,.28)');
		c.fillStyle = '#f1efe8';
		c.fillRect(16, 0, 16, 4096);
		c.fillRect(480, 0, 16, 4096);
		c.fillStyle = '#f2c230';
		for (let k = 0; k < 6; k++) c.fillRect(249, k * 683 + 80, 14, 360);
		// 오른쪽 차로의 자전거 표시와 화살표 (달리는 방향이 위쪽)
		c.save();
		c.translate(372, 1900);
		c.strokeStyle = c.fillStyle = '#f1efe8';
		c.lineWidth = 9;
		c.scale(1, 2);
		for (const x of [-34, 34]) {
			c.beginPath();
			c.arc(x, 20, 25, 0, 7);
			c.stroke();
		}
		c.beginPath();
		c.moveTo(-34, 20);
		c.lineTo(-14, -20);
		c.lineTo(22, -20);
		c.lineTo(0, 20);
		c.lineTo(-34, 20);
		c.moveTo(0, 20);
		c.lineTo(-18, -32);
		c.moveTo(34, 20);
		c.lineTo(20, -38);
		c.lineTo(36, -38);
		c.stroke();
		c.beginPath();
		c.moveTo(0, -170);
		c.lineTo(34, -120);
		c.lineTo(10, -120);
		c.lineTo(10, -76);
		c.lineTo(-10, -76);
		c.lineTo(-10, -120);
		c.lineTo(-34, -120);
		c.fill();
		c.restore();
	})));

	// 지도 색을 읽어 물 위나 차도 위에는 나무를 심지 않음
	const canvas = document.createElement('canvas');
	[canvas.width, canvas.height] = [mapSize.width, mapSize.height];
	const ctx = canvas.getContext('2d', {willReadFrequently: true});
	ctx.drawImage(image, 0, 0, mapSize.width, mapSize.height);
	const px = ctx.getImageData(0, 0, mapSize.width, mapSize.height).data;
	const ok = (x, z) => {
		const o = (Math.round(z) * mapSize.width + Math.round(x)) * 4;
		const [r, g, b] = [px[o], px[o + 1], px[o + 2]];
		return !(b > r + 25 || r > b + 30 || Math.min(r, g, b) > 248);
	};
	const trees = ride.trees.filter(([x, z]) => ok(x, z));
	const dummy = new THREE.Object3D();
	const color = new THREE.Color();
	const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.16, 1, 7).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({color: '#6d5644'}), trees.length);
	// 울퉁불퉁한 잎 덩어리
	const blob = new THREE.IcosahedronGeometry(1, 3);
	const pos = blob.attributes.position;
	for (let i = 0; i < pos.count; i++) {
		const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
		const k = 1 + 0.13 * Math.sin(x * 7 + y * 5) * Math.cos(z * 6 - y * 4) + 0.09 * Math.sin(x * 17 + z * 13) * Math.sin(y * 15);
		pos.setXYZ(i, x * k, y * k, z * k);
	}
	// 면이 각져 보이지 않도록 둥근 법선 사용
	for (let i = 0; i < pos.count; i++) {
		const l = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i));
		blob.attributes.normal.setXYZ(i, pos.getX(i) / l, pos.getY(i) / l, pos.getZ(i) / l);
	}
	const leafMap = paint(256, 256, (c) => {
		c.fillStyle = '#b9c4a6';
		c.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 2600; i++) {
			const v = 120 + rand(i) * 135;
			c.fillStyle = `rgba(${v},${v},${v * 0.8},.75)`;
			c.beginPath();
			c.ellipse(rand(i + 0.2) * 256, rand(i + 0.4) * 256, 5, 2.6, rand(i + 0.6) * 6, 0, 7);
			c.fill();
		}
	});
	leafMap.wrapS = leafMap.wrapT = THREE.RepeatWrapping;
	leafMap.repeat.set(4, 3);
	const leaves = new THREE.InstancedMesh(blob, new THREE.MeshLambertMaterial({map: leafMap}), trees.length * 4);
	trees.forEach(([x, z, h], i) => {
		dummy.rotation.set(0, rand(i) * 6, 0);
		dummy.position.set(x, 0, z);
		dummy.scale.set(M * h * 0.16, M * h * 0.6, M * h * 0.16);
		dummy.updateMatrix();
		trunk.setMatrixAt(i, dummy.matrix);
		for (let k = 0; k < 4; k++) {
			const a = k * 2.1 + rand(i + k) * 1.5;
			const off = k ? h * 0.13 : 0;
			const size = h * (k ? 0.17 : 0.22) * (0.9 + rand(i * 4 + k) * 0.25);
			dummy.position.set(x + Math.cos(a) * off * M, (h * (k ? 0.6 + 0.06 * k : 0.76)) * M, z + Math.sin(a) * off * M);
			dummy.rotation.set(rand(i + k * 3) * 3, rand(i * 2 + k) * 6, 0);
			dummy.scale.set(size * M, size * 0.92 * M, size * M);
			dummy.updateMatrix();
			leaves.setMatrixAt(i * 4 + k, dummy.matrix);
			leaves.setColorAt(i * 4 + k, color.setHSL(0.25 + rand(i) * 0.06, 0.42, 0.33 + rand(i + k * 7) * 0.1));
		}
	});
	const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.08, 6, 8).translate(0, 3, 0), new THREE.MeshLambertMaterial({color: '#4a545c'}), ride.lamps.length);
	const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.09, 0.26).translate(0.65, 6, 0), new THREE.MeshLambertMaterial({color: '#59636b'}), ride.lamps.length);
	ride.lamps.forEach(([x, z, s, i], k) => {
		const [nx, nz] = normalAt(i);
		dummy.position.set(x, 0, z);
		dummy.rotation.set(0, Math.atan2(-nz * s, nx * s), 0);
		dummy.scale.setScalar(M);
		dummy.updateMatrix();
		pole.setMatrixAt(k, dummy.matrix);
		lamp.setMatrixAt(k, dummy.matrix);
	});
	for (const m of [trunk, leaves, pole, lamp]) {
		m.castShadow = true;
		m.receiveShadow = m !== leaves;
		m.frustumCulled = false;
		group.add(m);
	}
	return group;
};

/* ---------- 자전거 손잡이와 손 (눈 위치 기준, 단위 m) ---------- */
const createCockpit = (image, mapSize, aspect) => {
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(66, aspect, 0.05, 10);
	scene.add(new THREE.HemisphereLight('#dcecff', '#8f8578', 2.2));
	const key = new THREE.DirectionalLight('#fff0d6', 2.6);
	key.position.set(0.8, 1.6, 0.7);
	scene.add(key);
	const mat = (color, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
	const black = mat('#1b1e22', 0.55);
	const rubber = mat('#2a2d31', 0.95);
	const metal = mat('#aab2b8', 0.35, 0.6);
	const glove = mat('#26313d', 0.9);
	const glovePad = mat('#FFD43B', 0.8);
	const sleeve = mat('#1F5FD6', 0.95);
	const skin = mat('#e6b592', 0.8);
	const rig = new THREE.Group();
	scene.add(rig);
	const bars = new THREE.Group();
	bars.position.set(0, -0.405, -0.62);
	rig.add(bars);
	const add = (geometry, material, parent = bars) => {
		const m = new THREE.Mesh(geometry, material);
		parent.add(m);
		return m;
	};
	const v = (x, y, z) => new THREE.Vector3(x, y, z);
	const tube = (pts, radius, material, parent) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, radius, 12), material, parent);
	tube([v(-0.34, 0.02, 0.06), v(-0.2, 0.018, 0.02), v(-0.08, 0, 0), v(0.08, 0, 0), v(0.2, 0.018, 0.02), v(0.34, 0.02, 0.06)], 0.0135, black);
	tube([v(0, -0.01, 0), v(0, -0.03, 0.07), v(0, -0.05, 0.13)], 0.022, black);
	add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 20), metal).position.set(0, -0.05, 0.13);
	// 브레이크 줄
	for (const s of [-1, 1]) {
		tube([v(s * 0.2, 0.01, -0.02), v(s * 0.15, 0.05, -0.12), v(s * 0.06, 0, -0.17), v(s * 0.02, -0.2, -0.13)], 0.0032, black);
		add(new THREE.CylinderGeometry(0.0185, 0.0185, 0.13, 18).rotateZ(Math.PI / 2), rubber).position.set(s * 0.285, 0.02, 0.043);
		tube([v(s * 0.19, 0.012, -0.005), v(s * 0.22, 0.006, -0.05), v(s * 0.33, -0.004, -0.035)], 0.006, metal);
		// 손: 손등, 손가락 넷, 엄지, 소매
		const hand = new THREE.Group();
		hand.position.set(s * 0.28, 0.02, 0.04);
		hand.rotation.y = s * -0.22;
		bars.add(hand);
		const back = add(new THREE.SphereGeometry(1, 28, 20), glove, hand);
		back.scale.set(0.047, 0.026, 0.05);
		back.position.set(0, 0.026, 0.022);
		const pad = add(new THREE.SphereGeometry(1, 20, 14), glovePad, hand);
		pad.scale.set(0.03, 0.01, 0.026);
		pad.position.set(0, 0.047, 0.022);
		for (let k = 0; k < 4; k++) {
			const x = -0.036 + k * 0.024;
			tube([v(x, 0.034, 0), v(x, 0.034, -0.024), v(x, 0.016, -0.036)], 0.0118, glove, hand);
			tube([v(x, 0.016, -0.036), v(x, -0.004, -0.031), v(x, -0.014, -0.014)], 0.0098, skin, hand);
		}
		tube([v(-s * 0.03, 0.022, 0.03), v(-s * 0.055, 0.012, 0.012), v(-s * 0.06, -0.004, -0.008)], 0.0125, glove, hand);
		tube([v(0, 0.022, 0.05), v(s * 0.02, 0.02, 0.12)], 0.027, glove, hand);
		tube([v(s * 0.014, 0.02, 0.1), v(s * 0.05, 0.03, 0.24), v(s * 0.1, 0.07, 0.42)], 0.041, sleeve, hand);
	}
	add(new THREE.SphereGeometry(0.018, 20, 14, 0, 7, 0, 1.6), metal).position.set(0.135, 0.02, 0.005);
	// 앞바퀴
	const wheel = new THREE.Group();
	wheel.position.set(0, -0.72, -0.42);
	bars.add(wheel);
	add(new THREE.TorusGeometry(0.33, 0.022, 14, 72).rotateY(Math.PI / 2), rubber, wheel);
	add(new THREE.TorusGeometry(0.305, 0.01, 8, 72).rotateY(Math.PI / 2), metal, wheel);
	for (const s of [-1, 1]) tube([v(s * 0.05, -0.12, -0.02), v(s * 0.055, -0.3, -0.12), v(s * 0.05, -0.72, -0.42)], 0.013, sleeve);

	// 손잡이에 단 휴대폰 지도
	const screen = document.createElement('canvas');
	[screen.width, screen.height] = [512, 900];
	const c = screen.getContext('2d');
	const tex = new THREE.CanvasTexture(screen);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	const phone = new THREE.Group();
	phone.position.set(0, 0.052, -0.035);
	phone.rotation.x = -0.75;
	bars.add(phone);
	const shape = new THREE.Shape();
	const [w, h, q] = [0.049, 0.084, 0.012];
	shape.moveTo(-w + q, -h).lineTo(w - q, -h).quadraticCurveTo(w, -h, w, -h + q).lineTo(w, h - q).quadraticCurveTo(w, h, w - q, h).lineTo(-w + q, h).quadraticCurveTo(-w, h, -w, h - q).lineTo(-w, -h + q).quadraticCurveTo(-w, -h, -w + q, -h);
	add(new THREE.ExtrudeGeometry(shape, {depth: 0.008, bevelEnabled: false}), black, phone);
	const glassFace = add(new THREE.PlaneGeometry(0.09, 0.158), new THREE.MeshBasicMaterial({map: tex, toneMapped: false}), phone);
	glassFace.position.z = 0.0085;

	const drawPhone = (distance, yaw) => {
		const [x, z] = roadAt(distance);
		const zoom = 1.9;
		c.fillStyle = '#e6eae5';
		c.fillRect(0, 0, 512, 900);
		c.save();
		c.translate(256, 470);
		c.rotate(-yaw);
		c.scale(zoom, zoom);
		c.drawImage(image, x - 330, z - 330, 660, 660, -330, -330, 660, 660);
		for (const [from, to, col, lw] of [[0, N - 1, '#1F5FD6', 9], [0, distance, '#9aa7b8', 9]]) {
			c.beginPath();
			for (let i = Math.max(from, Math.floor(distance) - 1100); i <= Math.min(to, distance + 1100); i += 4) c.lineTo(ride.path[i * 2 | 0] - x, ride.path[(i | 0) * 2 + 1] - z);
			c.strokeStyle = col;
			c.lineWidth = lw;
			c.lineJoin = c.lineCap = 'round';
			c.stroke();
		}
		c.restore();
		c.beginPath();
		c.moveTo(256, 420);
		c.lineTo(296, 512);
		c.lineTo(256, 490);
		c.lineTo(216, 512);
		c.closePath();
		c.fillStyle = '#FFD43B';
		c.strokeStyle = INK;
		c.lineWidth = 10;
		c.stroke();
		c.fill();
		c.fillStyle = INK;
		c.fillRect(0, 0, 512, 190);
		c.fillStyle = '#fff';
		c.textAlign = 'center';
		c.font = '900 118px "Noto Sans KR", "Malgun Gothic", sans-serif';
		c.fillText(`${((distance / (N - 1)) * 4.2).toFixed(1)}km`, 256, 138);
		tex.needsUpdate = true;
	};

	return {
		scene, camera,
		update: ({frame, distance, lean, gaze, show, yaw = 0}) => {
			drawPhone(distance, yaw);
			// 고개를 돌리면 손잡이는 반대쪽으로 보임
			rig.rotation.set(0.095, 0, 0);
			rig.position.set(Math.sin(frame * 0.24) * 0.004, -(1 - show) * 0.4 - gaze * 0.05, 0);
			bars.rotation.y = -lean * 0.9 + Math.sin(frame * 0.12) * 0.008;
			bars.rotation.z = -lean * 0.4;
			wheel.rotation.x = -distance * 3;
		},
		dispose: () => scene.traverse((o) => {
			o.geometry?.dispose();
			o.material?.map?.dispose();
			o.material?.dispose();
		}),
	};
};

const createWorld = async (canvas, {width, height, map, mapSize}) => {
	const [city, ground] = await Promise.all([loadCity(), new THREE.TextureLoader().loadAsync(staticFile(map))]);
	const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true});
	renderer.setPixelRatio(1);
	renderer.setSize(width, height, false);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog(HAZE, 1200, 4200);

	const sky = new THREE.Mesh(new THREE.SphereGeometry(7000, 32, 24), new THREE.ShaderMaterial({
		side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: {sun: {value: SUN}, haze: {value: new THREE.Color(HAZE)}},
		vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: `varying vec3 v; uniform vec3 sun; uniform vec3 haze;
			void main(){ vec3 d = normalize(v); vec3 c = mix(haze, vec3(0.07, 0.27, 0.66), smoothstep(0.0, 0.5, d.y));
			c += vec3(1.0, 0.85, 0.6) * pow(max(dot(d, sun), 0.0), 60.0) * 0.6; gl_FragColor = vec4(c, 1.0);
			#include <colorspace_fragment>
			}`,
	}));
	sky.renderOrder = -10;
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
	// 지도 색 위에 흙·보도 알갱이를 얹어 가까이서도 바닥처럼 보임
	land.material.onBeforeCompile = (sh) => {
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;');
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			varying vec3 vGround;
			float gh(vec2 p){ return fract(sin(dot(mod(p, 1000.0), vec2(12.9898, 78.233))) * 43758.5453); }
			float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
			.replace('#include <map_fragment>', `#include <map_fragment>
			float gd = distance(vGround, cameraPosition);
			float near = 1.0 - smoothstep(20.0, 160.0, gd);
			vec3 g0 = diffuseColor.rgb;
			float green = smoothstep(0.03, 0.12, g0.g - max(g0.r, g0.b));
			float blue = smoothstep(0.1, 0.3, g0.b - g0.r);
			vec3 soil = mix(vec3(0.42, 0.42, 0.4) * (0.7 + 0.5 * dot(g0, vec3(0.33))), vec3(0.17, 0.32, 0.1), green);
			float grain = gn(vGround.xz * 3.0) * 0.5 + gn(vGround.xz * 14.0) * 0.3 * (1.0 - smoothstep(4.0, 30.0, gd)) + gn(vGround.xz * 0.6) * 0.3;
			diffuseColor.rgb = mix(g0, mix(soil, vec3(0.1, 0.33, 0.5), blue) * (0.62 + 0.72 * grain), near * 0.92);`);
	};
	land.position.set(mapSize.width / 2, 0, mapSize.height / 2);
	land.receiveShadow = true;
	const beyond = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({color: '#dfe5dd'}));
	beyond.position.set(mapSize.width / 2, -3, mapSize.height / 2);
	scene.add(beyond, land);

	const walls = KINDS.map(({face}, k) => {
		const windows = paint(256, 256, (c) => {
			c.scale(4, 4);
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

	const shopFronts = new THREE.Mesh(toGeometry(city.shops), new THREE.MeshLambertMaterial({map: shopTexture(), side: THREE.DoubleSide}));
	shopFronts.receiveShadow = true;
	scene.add(shopFronts);
	const street = createStreet(ground.image, mapSize);
	scene.add(street);

	// 하늘에서 보는 경로선: 땅에 가까워지면 사라짐
	const NL = 1400;
	const curve = new THREE.CatmullRomCurve3(Array.from({length: 420}, (_, i) => {
		const [x, z] = roadAt((i / 419) * (N - 1));
		return new THREE.Vector3(x, 0, z);
	}));
	const lines = [['#ffffff', 5.6, 1.6], [RED, 3.6, 3]].map(([color, radius, y], order) => {
		const g = new THREE.TubeGeometry(curve, NL, radius, 8);
		g.scale(1, 0.25, 1);
		const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color, fog: false, transparent: true, depthWrite: false, depthTest: false}));
		mesh.position.y = y;
		mesh.renderOrder = 2 + order;
		scene.add(mesh);
		return mesh;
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

	const cockpit = createCockpit(ground.image, mapSize, width / height);

	return {
		draw: ({camera, ride: k, high, s: distance, r, target}, frame) => {
			sky.position.copy(camera.position);
			const reach = mix(70, 1700, Math.min(1, high * 1.4) ** 0.8);
			const ahead = k > 0.9 ? 45 : 0;
			sun.target.position.set(target[0] + Math.sin(r.yaw) * ahead, 0, target[1] - Math.cos(r.yaw) * ahead);
			sun.position.copy(sun.target.position).addScaledVector(SUN, 3000);
			Object.assign(sun.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: 500, far: 6000});
			sun.shadow.normalBias = mix(0.05, 0.6, Math.min(1, high * 3));
			sun.shadow.bias = mix(-0.00015, -0.0006, Math.min(1, high * 3));
			sun.shadow.camera.updateProjectionMatrix();
			scene.fog.near = mix(120, 2150, high ** 0.7);
			scene.fog.far = mix(1500, 5000, high ** 0.7);
			const rise = interpolate(high, [0.03, 0.12], [0, 1], clamp);
			for (const l of lines) {
				l.visible = rise > 0;
				l.material.opacity = rise;
				l.geometry.setDrawRange(0, frame > STOP ? Infinity : 0);
			}
			street.visible = high < 0.25;
			for (const c of clouds) c.position.set(c.userData.x + frame * 0.5, c.position.y, c.userData.z);
			renderer.autoClear = true;
			renderer.render(scene, camera);
			const show = interpolate(k, [0.93, 1], [0, 1], clamp);
			if (show > 0) {
				cockpit.update({frame, distance, lean: r.lean, gaze: r.gaze, yaw: r.yaw, show});
				renderer.autoClear = false;
				renderer.clearDepth();
				renderer.render(cockpit.scene, cockpit.camera);
			}
		},
		dispose: () => {
			scene.traverse((o) => {
				o.geometry?.dispose();
				o.material?.map?.dispose();
				o.material?.dispose();
			});
			cockpit.dispose();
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

const Chip = ({show, children}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: 76, display: 'flex', justifyContent: 'center', opacity: show, translate: `0 ${(1 - show) * -24}px`}}>
		<div style={{background: INK, color: '#fff', borderRadius: 18, padding: '20px 48px', fontSize: 64, fontWeight: 900, letterSpacing: -3, lineHeight: 1.25, whiteSpace: 'nowrap'}}>{children}</div>
	</div>
);

export const MapStoryBike = ({map, mapSize, start, end, distance, duration, credit}) => {
	const frame = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const view = useMemo(() => cameraAt(frame, width, height), [frame, width, height]);
	const {project} = view;
	const at = (a, b) => interpolate(frame, [a, a + 10, b - 10, b], [0, 1, 1, 0], clamp);
	const total = spring({frame: frame - DONE + 6, fps, config: {damping: 200}, durationInFrames: 20});
	const first = [ride.path[0], ride.path[1]];
	const last = [ride.path[N * 2 - 2], ride.path[N * 2 - 1]];
	return (
		<AbsoluteFill style={{backgroundColor: HAZE, overflow: 'hidden', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
			<City view={view} map={map} mapSize={mapSize} />
			{frame < RIDE ? <div style={{opacity: interpolate(frame, [RIDE - 40, RIDE - 24], [1, 0], clamp)}}><Pin at={first} delay={40} color={BLUE} title="출발" text={start} project={project} /></div> : null}
			{frame > RISE ? <>
				<Pin at={first} delay={DONE - 34} color={BLUE} title="출발" text={start} project={project} />
				<Pin at={last} delay={DONE - 26} color={RED} title="도착" text={end} project={project} />
			</> : null}
			<Title start={start} end={end} />
			<Chip show={at(RIDE + 6, RIDE + 74)}>{start} 출발</Chip>
			<Chip show={at(MID - 30, MID + 46)}>중간 지점 <span style={{color: '#FFD43B'}}>{(distance / 2).toFixed(1)}km</span></Chip>
			<Chip show={at(STOP - 70, RISE + 6)}>{end} 도착</Chip>
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex', justifyContent: 'center', opacity: total, translate: `0 ${(1 - total) * 60}px`}}>
				<div style={{background: INK, color: '#fff', borderRadius: 22, padding: '26px 68px', fontSize: 104, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, whiteSpace: 'nowrap', boxShadow: '0 20px 60px rgba(14,26,43,.4)'}}>총 <span style={{color: '#FFD43B'}}>{distance}km</span> · 자전거 약 {duration}분</div>
			</div>
			<div style={{position: 'absolute', right: 24, top: 20, background: 'rgba(255,255,255,.82)', color: INK, fontSize: 22, padding: '4px 12px', borderRadius: 6}}>{credit}</div>
		</AbsoluteFill>
	);
};
