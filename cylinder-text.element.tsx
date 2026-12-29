// 원본: https://www.remotion.dev/elements/text/cylinder-text/ (제목용으로 크기·글꼴 조정)
import {cylinder} from '@remotion/effects/cylinder';
import {Highlight} from '@remotion/rough-notation';
import React from 'react';
import {Easing, HtmlInCanvas, Interactive, interpolate, interpolateColors, useCurrentFrame, useVideoConfig, type InteractivitySchema} from 'remotion';

type CylinderTextProps = {
	readonly text?: string;
	readonly color?: string;
	readonly fontSize?: number;
	readonly radius?: number;
	readonly centerY?: number;
	readonly speed?: number;
	readonly tilt?: number;
	readonly marker?: boolean;
	readonly markerColor?: string;
	readonly markerTextColor?: string;
};

const cylinderTextSchema = {
	text: {type: 'string', default: '빙판길 주의', description: '문구'},
	color: {type: 'color', default: '#ffffff', description: '글자 색'},
	fontSize: {type: 'number', min: 20, max: 160, step: 1, default: 76, description: '글자 크기'},
	radius: {type: 'number', min: 100, max: 340, step: 1, default: 235, description: '원통 반지름'},
	centerY: {type: 'number', min: 0, max: 1280, step: 1, default: 125, description: '세로 위치'},
	speed: {type: 'number', min: -1, max: 1, step: 0.01, default: 0.15, description: '초당 회전수', hiddenFromList: false},
	tilt: {type: 'rotation-degrees', min: -85, max: 85, default: -20, description: '기울기'},
	marker: {type: 'boolean', default: false, description: '형광펜'},
	markerColor: {type: 'color', default: '#ffec4f', description: '형광펜 색'},
	markerTextColor: {type: 'color', default: '#122859', description: '형광펜 위 글자 색'},
} as const satisfies InteractivitySchema;

const REPEAT = 3;

const CylinderTextInner: React.FC<CylinderTextProps> = ({
	text = '빙판길 주의',
	color = '#ffffff',
	fontSize = 76,
	radius = 235,
	centerY = 125,
	speed = 0.15,
	tilt = -20,
	marker = false,
	markerColor = '#ffec4f',
	markerTextColor = '#122859',
}) => {
	const frame = useCurrentFrame();
	const {fps, width: videoWidth} = useVideoConfig();
	// 원통 둘레와 같은 너비로 그려야 글자가 늘어나지 않습니다.
	const width = Math.round(2 * Math.PI * radius);
	const height = Math.ceil(2 * radius + fontSize * 2);

	// Text Marker 원본: https://www.remotion.dev/elements/text/text-marker/
	const progress = interpolate(frame, [6, 31], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.spring({damping: 200, mass: 1, stiffness: 100}),
	});
	const textColor = marker ? interpolateColors(progress, [0.2, 0.7], [color, markerTextColor]) : color;

	return (
		<div style={{position: 'absolute', left: (videoWidth - width) / 2, top: centerY - height / 2, width, height}}>
			{(['back', 'front'] as const).map((side) => (
				<HtmlInCanvas
					key={side}
					width={width}
					height={height}
					name={side === 'back' ? '뒷면' : '앞면'}
					style={{position: 'absolute', inset: 0, opacity: side === 'back' ? 0.25 : 1}}
					effects={[cylinder({radius, rotation: (frame / fps) * speed * 360, rotationX: tilt, shading: 0.35, render: side})]}
				>
					<div
						style={{
							alignItems: 'center',
							color: textColor,
							display: 'flex',
							fontFamily: 'Malgun Gothic, Apple SD Gothic Neo, sans-serif',
							fontSize,
							fontWeight: 900,
							height: '100%',
							letterSpacing: -4,
							lineHeight: 1.2,
							whiteSpace: 'nowrap',
							width: '100%',
						}}
					>
						{Array.from({length: REPEAT}, (_, i) => (
							<div key={i} style={{width: `${100 / REPEAT}%`, textAlign: 'center'}}>
								{marker ? (
									<Highlight
										name="형광펜"
										progress={progress}
										color={markerColor}
										maxRandomnessOffset={10}
										roughness={2.3}
										padding={{left: 20, right: 20}}
										bowing={0}
									>
										{text}
									</Highlight>
								) : text}
							</div>
						))}
					</div>
				</HtmlInCanvas>
			))}
		</div>
	);
};

export const CylinderText = Interactive.create({
	Component: CylinderTextInner,
	componentName: '<CylinderText>',
	layout: 'absolute-fill',
	schema: cylinderTextSchema,
});
