import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';

const SLIDE = 90; // 장당 3초
const TRANS = 18; // 전환 0.6초
const PAPER = '#EAF1EC';
const INK = '#14261F';
const GREEN = '#17483A';
const RED = '#F2542D';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

const useEnter = (delay = 0, duration = 20) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: duration});
};
const useGrow = (from, to) => interpolate(useCurrentFrame(), [from, to], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});

const Rise = ({delay, style, children}) => {
	const p = useEnter(delay);
	return <div style={{...style, opacity: p, translate: `0 ${(1 - p) * 28}px`}}>{children}</div>;
};

const wedge = (r, turn) => {
	const a = Math.max(0.0001, turn) * Math.PI * 2;
	return `M 0 0 L 0 ${-r} A ${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${Math.sin(a) * r} ${-Math.cos(a) * r} Z`;
};

// 60분 눈금판. 20분 = 3분의 1바퀴
const Dial = ({size, minutes, face = '#fff', tick = INK}) => (
	<svg width={size} height={size} viewBox="-200 -200 400 400">
		<circle r="196" fill={face} />
		<path d={wedge(150, minutes / 60)} fill={RED} />
		{Array.from({length: 12}, (_, i) => <line key={i} y1={-184} y2={i % 3 ? -170 : -160} stroke={tick} strokeWidth={i % 3 ? 5 : 9} transform={`rotate(${i * 30})`} />)}
		<line y2={-150} stroke={tick} strokeWidth="9" strokeLinecap="round" transform={`rotate(${minutes * 6})`} />
		<circle r="17" fill={tick} />
	</svg>
);

const Desk = () => {
	const p = useGrow(14, 40);
	return (
		<svg width="400" height="330" viewBox="0 0 400 330">
			<rect x="0" y="270" width={400 * p} height="16" fill={INK} />
			<g opacity={p} transform={`translate(0 ${(1 - p) * -50})`}>
				<path d="M200 92 Q130 48 42 72 V246 Q130 222 200 266Z" fill="#fff" stroke={INK} strokeWidth="9" strokeLinejoin="round" />
				<path d="M200 92 Q270 48 358 72 V246 Q270 222 200 266Z" fill="#fff" stroke={INK} strokeWidth="9" strokeLinejoin="round" />
				<path d="M292 60 V150 L312 132 L332 150 V64Z" fill={RED} />
			</g>
		</svg>
	);
};

const Timer = () => {
	const p = useGrow(18, 84);
	return <Dial size={380} minutes={20 * (1 - p)} />;
};

const Note = () => {
	const p = useGrow(22, 66);
	return (
		<svg width="400" height="330" viewBox="0 0 400 330" overflow="visible">
			<rect x="20" y="30" width="360" height="270" fill="#fff" stroke={INK} strokeWidth="9" />
			<line x1="60" x2="340" y1="240" y2="240" stroke="#C5D3CA" strokeWidth="7" />
			<line x1="60" x2={60 + 280 * p} y1="150" y2="150" stroke={RED} strokeWidth="18" strokeLinecap="round" />
			<g transform={`translate(${60 + 280 * p} 142) rotate(35)`}>
				<path d="M0 0 L-15 -32 V-112 H15 V-32Z" fill={INK} />
			</g>
		</svg>
	);
};

const Calendar = () => {
	const frame = useCurrentFrame();
	return (
		<svg width="420" height="350" viewBox="0 0 420 350">
			{Array.from({length: 30}, (_, i) => {
				const p = interpolate(frame, [16 + i * 1.6, 22 + i * 1.6], [0, 1], clamp);
				return (
					<g key={i} transform={`translate(${(i % 6) * 70 + 35} ${Math.floor(i / 6) * 70 + 35})`}>
						<rect x="-30" y="-30" width="60" height="60" fill="#fff" />
						<rect x="-30" y="-30" width="60" height="60" fill={RED} transform={`scale(${p})`} />
					</g>
				);
			})}
		</svg>
	);
};

const VISUALS = {desk: Desk, timer: Timer, note: Note, calendar: Calendar};

const Frame = ({index, total, dark, children}) => {
	const color = dark ? '#fff' : INK;
	return (
		<AbsoluteFill style={{backgroundColor: dark ? GREEN : PAPER, color}}>
			<div style={{position: 'absolute', left: 72, right: 72, top: 60, display: 'flex', gap: 12}}>
				{Array.from({length: total}, (_, i) => <div key={i} style={{flex: 1, height: 10, background: i === index ? RED : color, opacity: i === index ? 1 : 0.2}} />)}
			</div>
			{children}
			<div style={{position: 'absolute', left: 72, bottom: 60, fontSize: 34, fontWeight: 800, fontVariantNumeric: 'tabular-nums'}}>
				{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
			</div>
		</AbsoluteFill>
	);
};

const Cover = ({title, sub}) => {
	const p = useGrow(4, 54);
	return (
		<>
			<div style={{position: 'absolute', right: -130, bottom: -130}}><Dial size={680} minutes={20 * p} face="#F7FBF8" /></div>
			<div style={{position: 'absolute', left: 72, top: 140}}>
				{/* 표지 제목은 첫 프레임부터 보임 */}
				<div style={{fontSize: 156, fontWeight: 900, letterSpacing: -7, lineHeight: 1.16, whiteSpace: 'pre-line'}}>{title}</div>
				<Rise delay={10} style={{fontSize: 46, fontWeight: 700, marginTop: 28, color: '#CFE3D8'}}>{sub}</Rise>
			</div>
		</>
	);
};

const Bullet = ({text, delay}) => {
	const p = useEnter(delay);
	return (
		<div style={{display: 'flex', alignItems: 'center', gap: 24, opacity: p, translate: `${(1 - p) * -30}px 0`}}>
			<svg width="46" height="46" viewBox="0 0 46 46"><path d="M6 24 L18 36 L40 11" fill="none" stroke={RED} strokeWidth="9" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} /></svg>
			<span style={{fontSize: 50, fontWeight: 700, letterSpacing: -1}}>{text}</span>
		</div>
	);
};

const Body = ({title, bullets, visual}) => {
	const Visual = VISUALS[visual];
	return (
		<>
			<div style={{position: 'absolute', left: 72, right: 72, top: 140}}>
				<Rise delay={9} style={{fontSize: 112, fontWeight: 900, letterSpacing: -5, lineHeight: 1.18, wordBreak: 'keep-all', whiteSpace: 'pre-line'}}>{title}</Rise>
				<div style={{display: 'flex', flexDirection: 'column', gap: 20, marginTop: 44}}>
					{bullets.map((b, i) => <Bullet key={i} text={b} delay={17 + i * 8} />)}
				</div>
			</div>
			<Rise delay={12} style={{position: 'absolute', right: 72, bottom: 60, lineHeight: 0}}><Visual /></Rise>
		</>
	);
};

const Cta = ({title, sub}) => {
	const frame = useCurrentFrame();
	const line = useGrow(20, 40);
	const beat = Math.max(0, frame - 40) % 30;
	const pulse = interpolate(beat, [0, 8, 22], [0, 1, 0], clamp);
	const p = useEnter(18);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
			<Rise delay={9} style={{fontSize: 118, fontWeight: 900, letterSpacing: -5, whiteSpace: 'nowrap'}}>{sub}</Rise>
			<div style={{width: 560 * line, height: 12, background: RED, marginTop: 18}} />
			<div style={{marginTop: 84, background: '#fff', color: GREEN, borderRadius: 200, padding: '34px 84px', fontSize: 92, fontWeight: 900, letterSpacing: -3, lineHeight: 1.2, whiteSpace: 'nowrap', opacity: p, scale: String((0.85 + 0.15 * p) * (1 + 0.05 * pulse))}}>{title}</div>
		</AbsoluteFill>
	);
};

const TYPES = {cover: Cover, body: Body, cta: Cta};

export const CardNews = ({slides}) => (
	<AbsoluteFill style={{backgroundColor: GREEN, fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
		<TransitionSeries>
			{slides.map((s, i) => {
				const Card = TYPES[s.type];
				return (
					<React.Fragment key={i}>
						{i > 0 ? <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: TRANS})} /> : null}
						<TransitionSeries.Sequence name={`${i + 1}장`} durationInFrames={SLIDE}>
							<Frame index={i} total={slides.length} dark={s.type !== 'body'}><Card {...s} /></Frame>
						</TransitionSeries.Sequence>
					</React.Fragment>
				);
			})}
		</TransitionSeries>
	</AbsoluteFill>
);
