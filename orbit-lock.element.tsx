// 원본: https://remocn.dev (orbit-lock) — 이 영상 색에 맞게 간추림
import React from 'react';
import {AbsoluteFill, Easing, Interactive, interpolate, spring, useCurrentFrame, useVideoConfig, type InteractivitySchema} from 'remotion';

type OrbitLockProps = {
	readonly text?: string;
	readonly color?: string;
	readonly coreColor?: string;
	readonly moonColor?: string;
	readonly moons?: number;
	readonly zoom?: number;
	/** 끝에 글자가 옮겨 갈 자리와 글자 모양 */
	readonly landing?: React.CSSProperties;
	readonly offset?: [number, number];
};

const schema = {
	text: {type: 'string', default: '진공관', description: '제품명'},
	color: {type: 'color', default: '#FFD43B', description: '글자 색'},
	coreColor: {type: 'color', default: '#FFD43B', description: '가운데 빛 색'},
	moonColor: {type: 'color', default: '#ffffff', description: '도는 점 색'},
	moons: {type: 'number', min: 1, max: 8, step: 1, default: 3, description: '도는 점 개수'},
	zoom: {type: 'number', min: 1, max: 2.6, step: 0.05, default: 2, description: '가운데 글자 확대'},
} as const satisfies InteractivitySchema;

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const IMPACT = 30;
const TILT = (64 * Math.PI) / 180;
const CORE = 60;
const OUTER = 400;

const moonAt = (t: number, i: number, count: number) => {
	const p = Math.min(1, Math.max(0, t / IMPACT));
	const r = CORE + (OUTER - CORE) * (1 - p ** 3);
	const theta = (i / count) * Math.PI * 2 + Math.PI * 3.8 * p * p;
	const plane = (i / count) * Math.PI + Math.PI / 9;
	const x = r * Math.cos(theta);
	const y = r * Math.sin(theta) * Math.cos(TILT);
	return {x: x * Math.cos(plane) - y * Math.sin(plane), y: x * Math.sin(plane) + y * Math.cos(plane), z: r * Math.sin(theta) * Math.sin(TILT)};
};

const Inner: React.FC<OrbitLockProps> = ({text = '진공관', color = '#FFD43B', coreColor = '#FFD43B', moonColor = '#ffffff', moons = 3, zoom = 2, landing, offset = [0, 0]}) => {
	const frame = useCurrentFrame();
	const {width, height, fps, durationInFrames: end} = useVideoConfig();
	const cx = width / 2;
	const cy = height / 2;
	const p = Math.min(1, frame / IMPACT);
	const appear = interpolate(frame, [0, 5], [0, 1], CLAMP);
	const burst = interpolate(frame, [IMPACT, IMPACT + 2, IMPACT + 6], [1, 1.6, 0], CLAMP);
	const ring = interpolate(frame, [IMPACT, IMPACT + 18], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const lines = interpolate(frame, [0, 6, IMPACT - 4, IMPACT], [0, 0.3, 0.2, 0], CLAMP);
	const orbitR = CORE + (OUTER - CORE) * (1 - p ** 3);
	const pop = spring({frame: frame - IMPACT - 3, fps, config: {damping: 11, stiffness: 170, mass: 0.7}});
	const move = interpolate(frame, [end - 18, end - 1], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.cubic)});
	const k = (1 + (zoom - 1) * (1 - move)) * (0.55 + 0.45 * pop);

	const moon = (i: number, front: boolean) => {
		const head = moonAt(frame, i, moons);
		if (head.z >= 0 !== front) return null;
		return (
			<g key={i} opacity={appear}>
				{Array.from({length: 60}, (_, n) => {
					const q = moonAt(frame - n * 0.08, i, moons);
					return <circle key={n} cx={cx + q.x} cy={cy + q.y} r={22 * (1 + (0.18 * q.z) / OUTER) * (1 - n / 62)} fill={moonColor} opacity={n === 0 ? 1 : 0.09 * (1 - n / 60)} />;
				})}
			</g>
		);
	};
	const list = Array.from({length: moons}, (_, i) => i);

	return (
		<AbsoluteFill>
			<svg width={width} height={height} style={{position: 'absolute'}}>
				{list.map((i) => <ellipse key={i} cx={cx} cy={cy} rx={orbitR} ry={orbitR * Math.cos(TILT)} transform={`rotate(${(i / moons) * 180 + 20} ${cx} ${cy})`} fill="none" stroke={moonColor} strokeOpacity={lines} strokeWidth={3} />)}
				{frame < IMPACT ? list.map((i) => moon(i, false)) : null}
				{burst > 0 ? <circle cx={cx} cy={cy} r={CORE * (1 + 0.3 * p ** 4) * burst * appear} fill={frame >= IMPACT - 1 ? '#ffffff' : coreColor} /> : null}
				{frame < IMPACT ? list.map((i) => moon(i, true)) : null}
				{frame >= IMPACT && ring < 1 ? <circle cx={cx} cy={cy} r={CORE + ring * 680} fill="none" stroke={coreColor} strokeWidth={Math.max(1, 34 * (1 - ring))} opacity={1 - ring} /> : null}
			</svg>
			<div style={{position: 'absolute', whiteSpace: 'nowrap', ...landing, color, opacity: interpolate(frame, [IMPACT + 3, IMPACT + 6], [0, 1], CLAMP), translate: `${offset[0] * (1 - move)}px ${offset[1] * (1 - move)}px`, scale: String(k)}}>{text}</div>
		</AbsoluteFill>
	);
};

export const OrbitLock = Interactive.create({Component: Inner, componentName: '<OrbitLock>', schema, layout: 'absolute-fill'});
