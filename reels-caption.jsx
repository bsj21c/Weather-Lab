import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const YELLOW = '#FFD43B';
const INK = '#0E1A2B';
const SHADOW = '0 6px 24px rgba(0,0,0,.55)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

// 위 220px, 아래 320px은 플랫폼 버튼 영역이라 비워 둠
const Safe = ({children}) => (
	<AbsoluteFill style={{top: 220, bottom: 320, height: 'auto', padding: '0 72px', alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>{children}</AbsoluteFill>
);

const usePop = (delay = 0, damping = 13) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping, stiffness: 160}});
};

const Backdrop = () => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	// 한 바퀴 돌아 마지막 장면이 첫 장면으로 이어짐
	const a = (frame / durationInFrames) * Math.PI * 2;
	return (
		<AbsoluteFill style={{background: 'linear-gradient(165deg, #3A1F7A 0%, #1D1748 48%, #0B1130 100%)', overflow: 'hidden'}}>
			<div style={{position: 'absolute', width: 1100, height: 1100, left: 260 + Math.cos(a) * 130, top: -260 + Math.sin(a) * 130, background: 'radial-gradient(circle, #7B4DFF88, transparent 68%)'}} />
			<div style={{position: 'absolute', width: 1200, height: 1200, left: -520 - Math.cos(a) * 130, top: 1050 - Math.sin(a) * 130, background: 'radial-gradient(circle, #2F6BFF66, transparent 68%)'}} />
		</AbsoluteFill>
	);
};

const Hook = ({lines, highlight}) => {
	const frame = useCurrentFrame();
	const settle = interpolate(frame, [0, 14], [1.1, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const kick = usePop(18, 9);
	return (
		<Safe>
			<div style={{fontSize: 184, fontWeight: 900, letterSpacing: -8, lineHeight: 1.3, whiteSpace: 'nowrap', textShadow: SHADOW, scale: String(settle)}}>
				{lines.map((line, i) => {
					const [before, after] = line.split(highlight);
					return (
						<div key={i}>
							{before}
							{after === undefined ? null : <span style={{display: 'inline-block', color: YELLOW, transformOrigin: '50% 80%', scale: String(1 + 0.16 * kick), margin: '0 16px 0 10px'}}>{highlight}</span>}
							{after}
						</div>
					);
				})}
			</div>
		</Safe>
	);
};

const Box = ({children, size, on, pop = 1}) => (
	<span style={{display: 'inline-block', fontSize: size, fontWeight: 900, letterSpacing: -size * 0.04, lineHeight: 1.2, padding: `${size * 0.08}px ${size * 0.2}px`, borderRadius: size * 0.14, whiteSpace: 'nowrap', color: on ? INK : '#fff', backgroundColor: on ? YELLOW : 'transparent', textShadow: on ? 'none' : SHADOW, scale: String(on ? pop : 1)}}>{children}</span>
);

// 한 단어씩 크게
const SingleWord = ({text}) => {
	const pop = usePop(0);
	return <Safe><Box size={190} on pop={0.7 + 0.3 * pop}>{text}</Box></Safe>;
};

// 전체 문장에서 현재 단어만 강조
const Sentence = ({words, step}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const active = Math.min(words.length - 1, Math.floor(frame / step));
	const pop = spring({frame: frame - active * step, fps, config: {damping: 13, stiffness: 160}});
	return (
		<Safe>
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
				{words.map((word, i) => <Box key={i} size={168} on={i === active} pop={0.88 + 0.2 * pop}>{word}</Box>)}
			</div>
		</Safe>
	);
};

const Cta = ({text}) => {
	const frame = useCurrentFrame();
	const enter = usePop(0);
	const beat = frame % 30;
	const pulse = interpolate(beat, [0, 8, 24, 30], [0, 1, 0, 0], clamp);
	return (
		<Safe>
			<div style={{position: 'relative', scale: String((0.75 + 0.25 * enter) * (1 + pulse * 0.05))}}>
				<div style={{position: 'absolute', inset: -10 - beat * 1.6, borderRadius: 400, border: `8px solid ${YELLOW}`, opacity: interpolate(beat, [0, 30], [0.7, 0], clamp)}} />
				<div style={{position: 'relative', background: YELLOW, color: INK, borderRadius: 400, padding: '44px 84px', fontSize: 124, fontWeight: 900, letterSpacing: -4, lineHeight: 1.2, whiteSpace: 'nowrap', boxShadow: '0 24px 60px rgba(0,0,0,.4)'}}>{text}</div>
			</div>
		</Safe>
	);
};

const Progress = () => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	return (
		<div style={{position: 'absolute', left: 72, right: 72, top: 236, height: 12, borderRadius: 6, background: 'rgba(255,255,255,.22)', overflow: 'hidden'}}>
			<div style={{height: '100%', width: `${((frame + 1) / durationInFrames) * 100}%`, background: YELLOW}} />
		</div>
	);
};

export const ReelsCaption = ({hookLines, hookHighlight, words, cta}) => {
	const {fps, durationInFrames} = useVideoConfig();
	const hookEnd = 3 * fps;
	const ctaStart = durationInFrames - 2 * fps;
	const step = Math.round(1.5 * fps);
	const sentenceStart = hookEnd + words.length * step;
	return (
		<AbsoluteFill style={{backgroundColor: '#1D1748', color: '#fff', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
			<Backdrop />
			<Sequence name="1 후킹" durationInFrames={hookEnd}><Hook lines={hookLines} highlight={hookHighlight} /></Sequence>
			{words.map((word, i) => <Sequence key={i} name={`2 ${word}`} from={hookEnd + i * step} durationInFrames={step}><SingleWord text={word} /></Sequence>)}
			<Sequence name="3 전체 문장" from={sentenceStart} durationInFrames={ctaStart - sentenceStart}><Sentence words={words} step={step} /></Sequence>
			<Sequence name="4 저장 팔로우" from={ctaStart} durationInFrames={durationInFrames - ctaStart}><Cta text={cta} /></Sequence>
			<Progress />
		</AbsoluteFill>
	);
};
