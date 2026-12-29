// 원본: https://remocn.dev (bracket-focus) — 한글과 이 영상 색에 맞게 간추림
import React from 'react';
import {AbsoluteFill, Easing, Interactive, interpolate, spring, useCurrentFrame, useVideoConfig, type InteractivitySchema} from 'remotion';

type BracketFocusProps = {
	readonly text?: string;
	readonly tag?: string;
	readonly color?: string;
	readonly accent?: string;
	readonly fontSize?: number;
};

const schema = {
	text: {type: 'string', default: '자기주도', description: '가운데 글자'},
	tag: {type: 'string', default: '', description: '작은 표시 글자'},
	color: {type: 'color', default: '#ffffff', description: '글자 색'},
	accent: {type: 'color', default: '#FFD43B', description: '괄호 색'},
	fontSize: {type: 'number', min: 80, max: 460, step: 2, default: 340, description: '글자 크기'},
} as const satisfies InteractivitySchema;

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const IO = Easing.bezier(0.65, 0, 0.35, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
const CORNERS = [[-1, -1, 0], [1, -1, 2], [1, 1, 3], [-1, 1, 5]];
const FLY = 6;
const LEN = 18;

const Inner: React.FC<BracketFocusProps> = ({text = '자기주도', tag = '', color = '#ffffff', accent = '#FFD43B', fontSize = 340}) => {
	const frame = useCurrentFrame();
	const {width: W, height: H, fps} = useVideoConfig();
	const cx = W / 2;
	const cy = H / 2;
	const tight = {w: (text.length * fontSize * 0.88) / 2 + 60, h: fontSize * 0.5 + 60};
	const loose = {w: tight.w + 80, h: tight.h + 60};
	const far = {w: W / 2 - 90, h: H / 2 - 90};
	const corner = (i: number, at: number) => {
		const [sx, sy, delay] = CORNERS[i];
		const fly = interpolate(at, [FLY + delay, FLY + delay + LEN], [0, 1], {...CLAMP, easing: IO});
		const snap = spring({frame: at - FLY - delay - LEN, fps, config: {damping: 13, stiffness: 320, mass: 0.55}});
		return {
			x: cx + sx * (far.w + (loose.w - far.w) * fly + (tight.w - loose.w) * snap),
			y: cy + sy * (far.h + (loose.h - far.h) * fly + (tight.h - loose.h) * snap),
		};
	};
	const dim = interpolate(frame, [30, 46], [1, 0.4], CLAMP);
	const lift = interpolate(frame, [22, 34], [0, 1], {...CLAMP, easing: OUT});
	const tagIn = interpolate(frame, [30, 40], [0, 1], {...CLAMP, easing: OUT});
	const c0 = corner(0, frame);
	const dots: React.ReactNode[] = [];
	for (let y = 60; y < H; y += 48) {
		for (let x = 48; x < W; x += 48) {
			if (Math.abs(x - cx) < loose.w && Math.abs(y - cy) < loose.h) continue;
			const at = Math.hypot((x - cx) / W, (y - cy) / H) * 18;
			dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill={color} opacity={0.35 * interpolate(frame, [at, at + 10], [0, 1], CLAMP)} />);
		}
	}

	return (
		<AbsoluteFill>
			<svg width={W} height={H} style={{position: 'absolute', opacity: dim}}>{dots}</svg>
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<div style={{fontSize, fontWeight: 900, lineHeight: 1, letterSpacing: '-0.05em', whiteSpace: 'nowrap', color, opacity: 0.45 + 0.55 * lift, scale: String(0.97 + 0.03 * lift)}}>{text}</div>
			</AbsoluteFill>
			<svg width={W} height={H} style={{position: 'absolute'}}>
				{CORNERS.map(([sx, sy], i) => [2.4, 1.2, 0].map((lag) => {
					const c = corner(i, frame - lag);
					return <path key={`${i}-${lag}`} d={`M ${c.x} ${c.y - sy * 90} V ${c.y} H ${c.x - sx * 90}`} fill="none" stroke={accent} strokeWidth={12} opacity={lag === 0 ? 1 : 0.2} />;
				}))}
			</svg>
			{tag ? <div style={{position: 'absolute', left: c0.x - 6, top: c0.y - 90, height: 96, display: 'flex', alignItems: 'center', padding: '0 30px', background: accent, color: '#0C2A3E', fontSize: 46, fontWeight: 900, letterSpacing: -2, whiteSpace: 'nowrap', clipPath: `inset(${(1 - tagIn) * 100}% ${(1 - tagIn) * 100}% 0 0)`}}>{tag}</div> : null}
		</AbsoluteFill>
	);
};

export const BracketFocus = Interactive.create({Component: Inner, componentName: '<BracketFocus>', schema, layout: 'absolute-fill'});
