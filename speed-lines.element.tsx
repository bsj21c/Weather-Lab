// 원본: https://www.remotion.dev/elements/storytelling/speed-lines/ (제목 주변에 맞게 위치·범위 조정)
import React from 'react';
import {AbsoluteFill, Interactive, interpolate, random, useCurrentFrame, useVideoConfig, type InteractivitySchema} from 'remotion';

type SpeedLinesProps = {
	readonly color?: string;
	readonly centerY?: number;
	readonly innerWidth?: number;
	readonly innerHeight?: number;
	readonly reach?: number;
};

const speedLinesSchema = {
	color: {type: 'color', default: '#ffffff', description: '선 색'},
	centerY: {type: 'number', min: 0, max: 1280, step: 1, default: 165, description: '세로 위치'},
	innerWidth: {type: 'number', min: 50, max: 720, step: 1, default: 510, description: '안쪽 빈 공간 너비'},
	innerHeight: {type: 'number', min: 50, max: 1280, step: 1, default: 320, description: '안쪽 빈 공간 높이'},
	reach: {type: 'number', min: 100, max: 1500, step: 1, default: 470, description: '선이 퍼지는 거리'},
} as const satisfies InteractivitySchema;

const SpeedLinesInner: React.FC<SpeedLinesProps> = ({
	color = '#ffffff',
	centerY = 165,
	innerWidth = 510,
	innerHeight = 320,
	reach = 470,
}) => {
	const frame = useCurrentFrame();
	const {width, height, durationInFrames} = useVideoConfig();
	const seed = Math.floor(frame / 2);
	const cx = width / 2;
	const cy = centerY;
	const far = Math.hypot(width, height);
	const lines = new Array(56).fill(true).map((_, i) => {
		const angle = (i / 56) * Math.PI * 2 + random(`angle-${i}-${seed}`) * 0.08;
		const spread = 0.006 + random(`spread-${i}-${seed}`) * 0.014;
		const inner = 1 + random(`inner-${i}-${seed}`) * 0.35;
		const x1 = cx + Math.cos(angle - spread) * far;
		const y1 = cy + Math.sin(angle - spread) * far;
		const x2 = cx + Math.cos(angle + spread) * far;
		const y2 = cy + Math.sin(angle + spread) * far;
		const xi = cx + Math.cos(angle) * inner * (innerWidth / 2);
		const yi = cy + Math.sin(angle) * inner * (innerHeight / 2);
		return `M ${xi} ${yi} L ${x1} ${y1} L ${x2} ${y2} Z`;
	});
	const mask = `radial-gradient(circle ${reach}px at ${cx}px ${cy}px, black 45%, transparent 100%)`;

	return (
		<AbsoluteFill
			name="Speed lines fade"
			style={{
				maskImage: mask,
				WebkitMaskImage: mask,
				opacity: interpolate(
					frame,
					[0, 3, durationInFrames - 5, durationInFrames - 1],
					[0, 0.85, 0.85, 0],
					{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
				),
			}}
		>
			<svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
				{lines.map((d, i) => (
					<path key={i} d={d} fill={color} />
				))}
			</svg>
		</AbsoluteFill>
	);
};

export const SpeedLines = Interactive.create({
	Component: SpeedLinesInner,
	componentName: '<SpeedLines>',
	schema: speedLinesSchema,
	layout: 'absolute-fill',
});
