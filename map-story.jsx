import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import route from './map-story.route.json';

export const INK = '#0E1A2B';
export const RED = '#E2264D';
export const BLUE = '#1F5FD6';
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
export const ease = Easing.inOut(Easing.cubic);

// 장면 시각(프레임)
export const ZOOM = 84;
export const FLY = 180;
export const ARRIVE = 390;
export const TOTAL = 456;

const lengths = route.reduce((a, p, i) => [...a, i ? a[i - 1] + Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) : 0], []);
const routeLength = lengths[lengths.length - 1];
export const pointAt = (t) => {
	const d = Math.min(1, Math.max(0, t)) * routeLength;
	const i = Math.max(1, lengths.findIndex((l) => l >= d));
	const k = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
	return [0, 1].map((a) => route[i - 1][a] + (route[i][a] - route[i - 1][a]) * k);
};
// 카메라는 골목마다 꺾이지 않도록 앞뒤 구간의 평균을 따라감
export const smoothAt = (t) => {
	const pts = Array.from({length: 21}, (_, i) => pointAt(t + (i - 10) * 0.012));
	return [0, 1].map((a) => pts.reduce((s, p) => s + p[a], 0) / pts.length);
};
const routeD = route.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
export const mix = (a, b, t) => a + (b - a) * t;

const CX = 960;
const CY = 600;
const DEPTH = 1600;

const useCamera = (mapSize) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [FLY, ARRIVE], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
	const zoom = interpolate(frame, [ZOOM, FLY], [0, 1], {...clamp, easing: ease});
	const back = interpolate(frame, [ARRIVE + 14, 500], [0, 1], {...clamp, easing: ease});
	const drift = interpolate(frame, [0, ZOOM], [1.06, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const follow = smoothAt(progress);
	const start = [mapSize.width / 2, mapSize.height / 2 + 75];
	const whole = [1900, 1490];
	const target = [0, 1].map((a) => mix(mix(start[a], follow[a], zoom), whole[a], back));
	// 출발 지점은 지도 아래쪽이라 더 가까이서 시작해 지도 끝이 보이지 않게 함
	const near = interpolate(progress, [0, 0.45], [1.7, 1.3], clamp);
	const scale = Math.exp(mix(mix(Math.log(0.56 * drift), Math.log(near), zoom), Math.log(0.77), back));
	const pitch = mix(mix(0, 54, zoom), 34, back);
	const bearing = interpolate(frame, [ZOOM, FLY + 10, ARRIVE + 14, 500], [0, 34, -46, 0], {...clamp, easing: ease});
	const rad = Math.PI / 180;
	const project = ([mx, my]) => {
		const vx = (mx - target[0]) * scale;
		const vy = (my - target[1]) * scale;
		const x = vx * Math.cos(bearing * rad) - vy * Math.sin(bearing * rad);
		const y = vx * Math.sin(bearing * rad) + vy * Math.cos(bearing * rad);
		const f = DEPTH / (DEPTH - y * Math.sin(pitch * rad));
		return {x: CX + x * f, y: CY + y * Math.cos(pitch * rad) * f, f};
	};
	return {progress, pitch, project, transform: `translate(${CX}px, ${CY}px) rotateX(${pitch}deg) rotateZ(${bearing}deg) scale(${scale}) translate(${-target[0]}px, ${-target[1]}px)`};
};

export const Pin = ({at, delay, color, title, text, project, label = 1}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (frame < delay) return null;
	const drop = spring({frame: frame - delay, fps, config: {damping: 13, stiffness: 150}});
	const bubble = spring({frame: frame - delay - 9, fps, config: {damping: 200}, durationInFrames: 16});
	const {x, y, f} = project(at);
	const size = Math.min(1.1, Math.max(0.75, f));
	return (
		<div style={{position: 'absolute', left: x, top: y, scale: String(size), transformOrigin: '0 0'}}>
			<div style={{position: 'absolute', left: -26, top: -9, width: 52, height: 18, borderRadius: '50%', background: 'rgba(14,26,43,.35)'}} />
			<svg width="84" height="108" viewBox="0 0 84 108" style={{position: 'absolute', left: -42, top: -108, translate: `0 ${(1 - drop) * -140}px`, opacity: Math.min(1, drop * 3)}}>
				<path d="M42 106 C30 82 4 66 4 40 A38 38 0 0 1 80 40 C80 66 54 82 42 106Z" fill={color} stroke="#fff" strokeWidth="6" />
				<circle cx="42" cy="41" r="15" fill="#fff" />
			</svg>
			<div style={{position: 'absolute', left: 0, bottom: 134, translate: `-50% ${(1 - bubble) * 20}px`, opacity: bubble * label, background: '#fff', color: INK, borderRadius: 14, padding: '18px 32px', textAlign: 'center', whiteSpace: 'nowrap', boxShadow: '0 12px 32px rgba(14,26,43,.32)'}}>
				<div style={{fontSize: 30, fontWeight: 700, color}}>{title}</div>
				<div style={{fontSize: 48, fontWeight: 900, letterSpacing: -2, lineHeight: 1.25}}>{text}</div>
				<div style={{position: 'absolute', left: '50%', bottom: -17, marginLeft: -18, borderLeft: '18px solid transparent', borderRight: '18px solid transparent', borderTop: '18px solid #fff'}} />
			</div>
		</div>
	);
};

export const Traveler = ({progress, project}) => {
	const frame = useCurrentFrame();
	const {x, y, f} = project(pointAt(progress));
	const beat = (frame % 30) / 30;
	const visible = interpolate(frame, [FLY - 6, FLY, ARRIVE - 4, ARRIVE + 4], [0, 1, 1, 0], clamp);
	return (
		<div style={{position: 'absolute', left: x, top: y, scale: String(f), opacity: visible}}>
			<div style={{position: 'absolute', left: -60, top: -34, width: 120, height: 68, borderRadius: '50%', border: '6px solid #fff', boxSizing: 'border-box', scale: String(0.5 + beat * 0.7), opacity: 1 - beat}} />
			<div style={{position: 'absolute', left: -25, top: -25, width: 50, height: 50, borderRadius: '50%', background: '#FFD43B', border: `7px solid ${INK}`, boxSizing: 'border-box'}} />
		</div>
	);
};

export const Title = ({start, end}) => {
	const frame = useCurrentFrame();
	const p = interpolate(frame, [0, 10], [0.4, 1], clamp);
	const out = interpolate(frame, [ZOOM - 6, ZOOM + 10], [1, 0], clamp);
	return (
		<div style={{position: 'absolute', left: 96, top: 84, background: INK, color: '#fff', padding: '30px 52px', borderRadius: 18, opacity: p * out, fontSize: 92, fontWeight: 900, letterSpacing: -4, lineHeight: 1.2, display: 'flex', alignItems: 'center', gap: 34}}>
			{start}
			<svg width="86" height="56" viewBox="0 0 86 56"><path d="M4 28 H78 M54 6 L78 28 L54 50" fill="none" stroke="#FFD43B" strokeWidth="11" /></svg>
			{end}
		</div>
	);
};

export const Total = ({distance, duration}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - TOTAL, fps, config: {damping: 200}, durationInFrames: 20});
	return (
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 84, display: 'flex', justifyContent: 'center', opacity: p, translate: `0 ${(1 - p) * 60}px`}}>
			<div style={{background: INK, color: '#fff', borderRadius: 22, padding: '30px 72px', fontSize: 112, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, whiteSpace: 'nowrap', boxShadow: '0 20px 60px rgba(14,26,43,.4)'}}>총 <span style={{color: '#FFD43B'}}>{distance}km</span> · 도보 {duration}분</div>
		</div>
	);
};

export const MapStory = ({map, mapSize, start, end, distance, duration, credit}) => {
	const {progress, pitch, project, transform} = useCamera(mapSize);
	const frame = useCurrentFrame();
	// 중간 핀은 이동 마커가 절반 지점을 지나는 순간 등장
	const passed = FLY + Math.round((ARRIVE - FLY) / 2);
	const midOut = interpolate(frame, [ARRIVE - 40, ARRIVE - 28, 484, 496], [1, 0, 0, 0], clamp);
	return (
		<AbsoluteFill style={{backgroundColor: '#DDE6E2', overflow: 'hidden', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
			<AbsoluteFill style={{perspective: DEPTH, perspectiveOrigin: `${CX}px ${CY}px`}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: mapSize.width, height: mapSize.height, transformOrigin: '0 0', transform}}>
					<Img src={staticFile(map)} style={{position: 'absolute', width: '100%', height: '100%'}} />
					<svg viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
						{progress > 0 ? [['#fff', 28], [RED, 16]].map(([color, width]) => (
							<path key={color} d={routeD} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 2" strokeDashoffset={1 - progress} />
						)) : null}
					</svg>
				</div>
			</AbsoluteFill>
			<AbsoluteFill style={{opacity: interpolate(pitch, [10, 50], [0, 1], clamp), background: 'linear-gradient(180deg, #A9D3EE 0%, #CFE6F3 9%, rgba(221,236,243,.72) 18%, rgba(221,236,243,0) 38%)'}} />
			<Traveler progress={progress} project={project} />
			<Pin at={route[0]} delay={ZOOM + 34} color={BLUE} title="출발" text={start} project={project} label={interpolate(frame, [FLY + 6, FLY + 18, ARRIVE + 40, ARRIVE + 54], [1, 0, 0, 1], clamp)} />
			<div style={{opacity: midOut}}><Pin at={pointAt(0.5)} delay={passed} color="#B85C00" title="중간 지점" text={`${(distance / 2).toFixed(1)}km · 도보 ${Math.round(duration / 2)}분`} project={project} /></div>
			<Pin at={route[route.length - 1]} delay={ARRIVE - 4} color={RED} title="도착" text={end} project={project} />
			<Title start={start} end={end} />
			<Total distance={distance} duration={duration} />
			<div style={{position: 'absolute', right: 24, bottom: 20, background: 'rgba(255,255,255,.82)', color: INK, fontSize: 22, padding: '4px 12px', borderRadius: 6}}>{credit}</div>
		</AbsoluteFill>
	);
};
