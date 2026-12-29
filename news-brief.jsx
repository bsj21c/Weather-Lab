import React from 'react';
import {AbsoluteFill, Easing, Interactive, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const NAVY = '#0B1526';
const PANEL = '#13213A';
const RED = '#F0443B';
const MUTED = '#B8C8E6';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

const useEnter = (delay = 0) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 24});
};

const Rise = ({delay = 0, distance = 44, style, children}) => {
	const p = useEnter(delay);
	return <div style={{...style, opacity: p, translate: `0 ${(1 - p) * distance}px`}}>{children}</div>;
};

// 씬이 끝날 때 10프레임 동안 사라짐
const Scene = ({children, style}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const opacity = interpolate(frame, [durationInFrames - 10, durationInFrames - 1], [1, 0], clamp);
	return <AbsoluteFill style={{padding: '0 140px', justifyContent: 'center', opacity, ...style}}>{children}</AbsoluteFill>;
};

const Backdrop = () => (
	<AbsoluteFill style={{background: `radial-gradient(circle at 78% 20%, #1B3157 0%, ${NAVY} 58%)`}}>
		<svg width="1920" height="1080" style={{position: 'absolute', opacity: 0.07}}>
			{Array.from({length: 15}, (_, i) => <line key={`v${i}`} x1={(i + 1) * 120} x2={(i + 1) * 120} y1="0" y2="1080" stroke="#fff" />)}
			{Array.from({length: 8}, (_, i) => <line key={`h${i}`} y1={(i + 1) * 120} y2={(i + 1) * 120} x1="0" x2="1920" stroke="#fff" />)}
		</svg>
	</AbsoluteFill>
);

const Opening = ({title, dateLabel}) => {
	const bar = useEnter(4);
	return (
		<Scene>
			<Rise delay={2} style={{alignSelf: 'flex-start', background: RED, padding: '12px 28px', fontSize: 38, fontWeight: 900, letterSpacing: 5}}>NEWS BRIEF</Rise>
			<Rise delay={7} style={{fontSize: 190, fontWeight: 900, letterSpacing: -8, lineHeight: 1.2, marginTop: 26}}>{title}</Rise>
			<div style={{height: 12, width: 760 * bar, background: RED, marginTop: 26}} />
			<Rise delay={14} style={{fontSize: 46, fontWeight: 700, color: MUTED, marginTop: 38}}>{dateLabel}</Rise>
		</Scene>
	);
};

const Headline = ({headline, highlight, sub}) => {
	const bar = useEnter(0);
	const [before, after] = headline.split(highlight);
	return (
		<Scene style={{paddingBottom: 60}}>
			<div style={{display: 'flex', gap: 56}}>
				<div style={{width: 14, background: RED, transformOrigin: 'top', scale: `1 ${bar}`}} />
				<div>
					<Rise delay={6} style={{fontSize: 156, fontWeight: 900, letterSpacing: -6, lineHeight: 1.18, wordBreak: 'keep-all'}}>{before}</Rise>
					<Rise delay={16} style={{fontSize: 156, fontWeight: 900, letterSpacing: -6, lineHeight: 1.18, color: RED}}>{highlight}{after}</Rise>
					<Rise delay={36} style={{fontSize: 56, fontWeight: 700, color: '#fff', marginTop: 40, wordBreak: 'keep-all'}}>{sub}</Rise>
				</div>
			</div>
		</Scene>
	);
};

const StatCard = ({stat, delay}) => {
	const frame = useCurrentFrame();
	const p = useEnter(delay);
	const n = Math.round(interpolate(frame - delay, [4, 34], [0, stat.value ?? 0], {...clamp, easing: Easing.out(Easing.cubic)}));
	return (
		<div style={{flex: 1, height: 420, boxSizing: 'border-box', background: PANEL, borderTop: `10px solid ${RED}`, padding: '52px 48px', opacity: p, translate: `0 ${(1 - p) * 60}px`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
			<div style={{fontSize: 40, fontWeight: 700, color: MUTED}}>{stat.label}</div>
			<div style={{whiteSpace: 'nowrap', fontWeight: 900, letterSpacing: -4, lineHeight: 1.1}}>
				{stat.text
					? <span style={{fontSize: 108}}>{stat.text}</span>
					: <><span style={{fontSize: 168, fontVariantNumeric: 'tabular-nums'}}>{stat.prefix}{n.toLocaleString('ko-KR')}</span><span style={{fontSize: 60, marginLeft: 14, letterSpacing: -2}}>{stat.unit}</span></>}
			</div>
		</div>
	);
};

const Stats = ({stats}) => (
	<Scene style={{paddingBottom: 60}}>
		<Rise style={{fontSize: 68, fontWeight: 900, letterSpacing: -2, marginBottom: 48}}>핵심 수치</Rise>
		<div style={{display: 'flex', gap: 40}}>{stats.map((stat, i) => <StatCard key={i} stat={stat} delay={8 + i * 12} />)}</div>
	</Scene>
);

const Point = ({text, index, active}) => {
	const p = useEnter(8 + index * 40);
	return (
		<div style={{display: 'flex', alignItems: 'center', gap: 44, opacity: p * (active ? 1 : 0.5), translate: `${(1 - p) * -60}px 0`}}>
			<div style={{width: 92, height: 92, background: active ? RED : PANEL, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 900}}>{index + 1}</div>
			<div style={{fontSize: 68, fontWeight: 900, letterSpacing: -2, wordBreak: 'keep-all'}}>{text}</div>
		</div>
	);
};

const Points = ({points}) => {
	const frame = useCurrentFrame();
	const current = Math.min(points.length - 1, Math.max(0, Math.floor((frame - 8) / 40)));
	// 마지막에는 모든 줄을 다시 밝게
	const all = frame > 8 + points.length * 40;
	return (
		<Scene style={{paddingBottom: 60}}>
			<Rise style={{fontSize: 68, fontWeight: 900, letterSpacing: -2, marginBottom: 56}}>한눈에 정리</Rise>
			<div style={{display: 'flex', flexDirection: 'column', gap: 44}}>
				{points.map((text, i) => <Point key={i} text={text} index={i} active={all || i === current} />)}
			</div>
		</Scene>
	);
};

const SourceEnd = ({sources, dateLabel, headline}) => (
	<AbsoluteFill style={{padding: '0 140px', justifyContent: 'center'}}>
		<Rise style={{fontSize: 48, fontWeight: 900, color: RED}}>출처</Rise>
		<Rise delay={6} style={{fontSize: 104, fontWeight: 900, letterSpacing: -4, marginTop: 20, wordBreak: 'keep-all'}}>{sources.join(' · ')}</Rise>
		<Rise delay={14} style={{fontSize: 44, fontWeight: 700, color: MUTED, marginTop: 44}}>{headline} | {dateLabel}</Rise>
	</AbsoluteFill>
);

const LowerBar = ({headline, sources}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const p = useEnter(0);
	const out = interpolate(frame, [durationInFrames - 10, durationInFrames - 1], [1, 0], clamp);
	return (
		<div style={{position: 'absolute', left: 96, right: 96, bottom: 60, height: 88, boxSizing: 'border-box', background: '#0E1B2EF0', borderLeft: `8px solid ${RED}`, padding: '0 36px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: p * out, translate: `0 ${(1 - p) * 40}px`}}>
			<span style={{fontSize: 36, fontWeight: 900}}>{headline}</span>
			<span style={{fontSize: 28, fontWeight: 700, color: MUTED}}>출처 · {sources.join(' · ')}</span>
		</div>
	);
};

export const NewsBrief = ({title, headline, highlight, sub, dateLabel, stats, points, sources}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const opacity = interpolate(frame, [0, 8, durationInFrames - 12, durationInFrames - 1], [0, 1, 1, 0], clamp);
	return (
		<AbsoluteFill style={{backgroundColor: NAVY}}>
			<AbsoluteFill style={{opacity, color: '#fff', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
				<Backdrop />
				<Sequence name="1 오프닝" durationInFrames={75}><Opening title={title} dateLabel={dateLabel} /></Sequence>
				<Sequence name="2 헤드라인" from={75} durationInFrames={165}><Headline headline={headline} highlight={highlight} sub={sub} /></Sequence>
				<Sequence name="3 핵심 수치" from={240} durationInFrames={180}><Stats stats={stats} /></Sequence>
				<Sequence name="4 본문" from={420} durationInFrames={180}><Points points={points} /></Sequence>
				<Sequence name="하단 바" from={240} durationInFrames={360} layout="none"><LowerBar headline={headline} sources={sources} /></Sequence>
				<Sequence name="5 출처" from={600} durationInFrames={120}><SourceEnd sources={sources} dateLabel={dateLabel} headline={headline} /></Sequence>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
