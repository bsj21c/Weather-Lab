import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';

const INK = '#0C2A3E';
const DEEP = '#0B3350';
const SKY = '#D9EBF3';
const YELLOW = '#FFD43B';
const BLUE = '#0B6FA4';
const HOLD = 105;
const MOVE = 16;
export const cardTodayFrames = (n) => n * HOLD - (n - 1) * MOVE;

const useIn = (delay) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 20});
};
const Rise = ({delay = 0, style, children}) => {
	const p = useIn(delay);
	return <div style={{...style, opacity: p, translate: `0 ${(1 - p) * 30}px`}}>{children}</div>;
};
const Shot = ({src, height, top, at = 'center'}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top, height, overflow: 'hidden'}}>
			<Img src={staticFile(`cards/${src}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: at, transformOrigin: at, scale: String(1 + frame * 0.0004)}} />
		</div>
	);
};
const Page = ({index, total, color}) => <div style={{position: 'absolute', right: 64, bottom: 52, fontSize: 32, fontWeight: 700, color, fontVariantNumeric: 'tabular-nums'}}>{index + 1}/{total}</div>;

const Cover = ({title, sub, image, credit}) => (
	<AbsoluteFill style={{background: DEEP, color: '#fff'}}>
		<Shot src={image} top={520} height={560} at="50% 100%" />
		<div style={{position: 'absolute', right: 0, bottom: 0, background: 'rgba(255,255,255,.85)', color: INK, fontSize: 20, fontWeight: 500, padding: '3px 10px'}}>{credit}</div>
		{/* 첫 장은 처음부터 제목이 보임 */}
		<div style={{position: 'absolute', left: 64, top: 74, fontSize: 134, fontWeight: 900, letterSpacing: -8, lineHeight: 1.18, whiteSpace: 'pre'}}>{title[0]}<br /><span style={{color: YELLOW}}>{title[1]}</span></div>
		<Rise delay={8} style={{position: 'absolute', left: 68, top: 416, fontSize: 42, fontWeight: 700, letterSpacing: -1, color: '#B9D6E6'}}>{sub}</Rise>
	</AbsoluteFill>
);

const Prompt = ({image, prompt, result, dark, ...page}) => {
	const mark = interpolate(useCurrentFrame(), [14, 34], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
	return (
		<AbsoluteFill style={{background: dark ? DEEP : SKY, color: dark ? '#fff' : INK}}>
			<Shot src={image} top={0} height={600} />
			{/* 입력한 말: 말풍선 */}
			<Rise delay={6} style={{position: 'absolute', left: 64, right: 64, top: 540}}>
				<div style={{position: 'relative', background: YELLOW, color: INK, borderRadius: '36px 36px 36px 0', padding: '34px 44px', fontSize: 58, fontWeight: 900, letterSpacing: -3, lineHeight: 1.28, whiteSpace: 'pre-line', wordBreak: 'keep-all', display: 'inline-block', boxShadow: '0 18px 40px rgba(6,28,44,.28)'}}>{prompt}</div>
			</Rise>
			<Rise delay={16} style={{position: 'absolute', left: 64, right: 170, bottom: 52, fontSize: 44, fontWeight: 700, letterSpacing: -2, lineHeight: 1.4, whiteSpace: 'pre-line', wordBreak: 'keep-all'}}>
				<div style={{width: 120 * mark, height: 8, background: dark ? YELLOW : BLUE, marginBottom: 22}} />
				{result}
			</Rise>
			<Page {...page} color={dark ? '#B9D6E6' : '#3B5A6E'} />
		</AbsoluteFill>
	);
};

const End = ({title, items, ...page}) => (
	<AbsoluteFill style={{background: DEEP, color: '#fff'}}>
		<div style={{position: 'absolute', left: 64, top: 84, fontSize: 104, fontWeight: 900, letterSpacing: -6, lineHeight: 1.2, whiteSpace: 'pre-line'}}>{title}</div>
		<div style={{position: 'absolute', left: 64, right: 64, top: 400}}>
			{items.map(([image, name, detail], i) => (
				<Rise key={name} delay={8 + i * 8} style={{display: 'flex', alignItems: 'center', gap: 40, marginBottom: 40}}>
					<Img src={staticFile(`cards/${image}.jpg`)} style={{width: 400, height: 225, objectFit: 'cover', borderRadius: 20}} />
					<div>
						<div style={{fontSize: 56, fontWeight: 900, letterSpacing: -3, color: YELLOW, lineHeight: 1.25}}>{name}</div>
						<div style={{fontSize: 38, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1.4, whiteSpace: 'pre-line'}}>{detail}</div>
					</div>
				</Rise>
			))}
		</div>
		<Page {...page} color="#B9D6E6" />
	</AbsoluteFill>
);

const KIND = {cover: Cover, prompt: Prompt, end: End};
export const CardToday = ({slides}) => (
	<AbsoluteFill style={{background: DEEP, fontFamily: '"Noto Sans KR", "Malgun Gothic", sans-serif'}}>
		<TransitionSeries>
			{slides.map((s, i) => {
				const Card = KIND[s.type];
				return (
					<React.Fragment key={i}>
						{i ? <TransitionSeries.Transition presentation={slide({direction: 'from-right'})} timing={linearTiming({durationInFrames: MOVE, easing: Easing.inOut(Easing.cubic)})} /> : null}
						<TransitionSeries.Sequence durationInFrames={HOLD} name={`카드 ${i + 1}`}><Card {...s} index={i} total={slides.length} /></TransitionSeries.Sequence>
					</React.Fragment>
				);
			})}
		</TransitionSeries>
	</AbsoluteFill>
);
