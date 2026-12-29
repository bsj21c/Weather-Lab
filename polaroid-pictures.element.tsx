// 원본: https://www.remotion.dev/elements/storytelling/polaroid-pictures/ (사진 4장, 한글 설명으로 조정)
import React from 'react';
import {AbsoluteFill, Easing, Img, Interactive, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/** size: 바로잡은 원본 크기, crop: 보여 줄 부분 [왼쪽, 위, 너비] */
export type Photo = {src: string; caption: string; size: [number, number]; crop: [number, number, number]};

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SNAP = Easing.bezier(0.16, 1, 0.3, 1);
const PLACES = [
	{left: 70, top: 330, rotate: -7, from: [-620, 260], tape: -5},
	{left: 515, top: 270, rotate: 4, from: [-160, -760], tape: 4},
	{left: 960, top: 340, rotate: -3, from: [200, 800], tape: -2},
	{left: 1405, top: 280, rotate: 6, from: [680, -300], tape: 5},
];
const W = 440;
const PIC = 396;
const PIC_H = 440;

const Card: React.FC<{photo: Photo; index: number}> = ({photo, index}) => {
	const frame = useCurrentFrame();
	const {durationInFrames: end} = useVideoConfig();
	const p = PLACES[index % PLACES.length];
	const at = 6 + index * 10;
	const come = interpolate(frame, [at, at + 26], [0, 1], {...CLAMP, easing: SNAP});
	const leave = interpolate(frame, [end - 18, end - 1], [0, 1], {...CLAMP, easing: Easing.in(Easing.cubic)});
	const away = 1 - come + leave;
	// 즉석 사진처럼 서서히 또렷해짐
	const develop = interpolate(frame, [at + 8, at + 36], [0, 1], CLAMP);
	const k = PIC / photo.crop[2];
	return (
		<Interactive.Div name={`사진 ${index + 1}`} style={{position: 'absolute', left: p.left, top: p.top + 30, width: W, boxSizing: 'border-box', padding: '22px 22px 0', backgroundColor: '#fffdfa', color: '#0C2A3E', boxShadow: '0 28px 58px rgba(12,42,62,.24), 0 5px 14px rgba(12,42,62,.12)', opacity: interpolate(frame, [at, at + 6], [0, 1], CLAMP) * (1 - leave), rotate: `${p.rotate + away * p.rotate * 2}deg`, translate: `${p.from[0] * away}px ${p.from[1] * away}px`}}>
			<div style={{position: 'absolute', left: W / 2 - 75, top: -26, width: 150, height: 48, backgroundColor: '#FFD43B', opacity: 0.75, rotate: `${p.tape}deg`, zIndex: 2}} />
			<div style={{position: 'relative', width: PIC, height: PIC_H, overflow: 'hidden', backgroundColor: '#d8cbb8'}}>
				<Img src={staticFile(photo.src)} style={{position: 'absolute', left: -photo.crop[0] * k, top: -photo.crop[1] * k, width: photo.size[0] * k, height: photo.size[1] * k, maxWidth: 'none', opacity: 0.25 + 0.75 * develop, filter: `saturate(${develop})`}} />
			</div>
			<div style={{height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, fontWeight: 900, letterSpacing: -2, whiteSpace: 'nowrap'}}>{photo.caption}</div>
		</Interactive.Div>
	);
};

const Inner: React.FC<{readonly photos: Photo[]}> = ({photos}) => (
	<AbsoluteFill>{photos.map((p, i) => <Card key={p.src} photo={p} index={i} />)}</AbsoluteFill>
);

export const PolaroidPictures = Interactive.create({Component: Inner, componentName: '<PolaroidPictures>', schema: {}, layout: 'absolute-fill'});
