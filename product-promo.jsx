import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const SKY = '#D9EBF3';
const INK = '#0C2A3E';
const DEEP = '#0B3350';
const BLUE = '#0B6FA4';
const YELLOW = '#FFD43B';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ease = Easing.inOut(Easing.cubic);
const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;

const HERO = 90;
const POINTS = 240;
const CTA = 360;

const useEnter = (delay = 0, damping = 200) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping}, durationInFrames: damping === 200 ? 22 : undefined});
};

const Rise = ({delay = 0, style, children}) => {
	const p = useEnter(delay);
	return <div style={{...style, opacity: p, translate: `0 ${(1 - p) * 36}px`}}>{children}</div>;
};

const Scene = ({children, style, last}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const opacity = last ? 1 : interpolate(frame, [durationInFrames - 8, durationInFrames - 1], [1, 0], clamp);
	return <AbsoluteFill style={{justifyContent: 'center', opacity, ...style}}>{children}</AbsoluteFill>;
};

// 나이테이자 물결인 원들이 제품 뒤에서 퍼짐
const Rings = ({x, y, color}) => {
	const frame = useCurrentFrame();
	return (
		<svg width="1920" height="1080" style={{position: 'absolute'}}>
			{Array.from({length: 9}, (_, i) => {
				const t = (i + frame / 60) % 9;
				const r = 230 + t * 105;
				const fade = interpolate(t, [0, 0.8, 9], [0, 0.55, 0], clamp);
				return <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.95} fill="none" stroke={color} strokeWidth={5 - t * 0.35} opacity={fade} transform={`rotate(${i * 37} ${x} ${y})`} />;
			})}
		</svg>
	);
};

const Jar = ({brand, name}) => (
	<svg width="560" height="560" viewBox="0 0 560 560" style={{overflow: 'visible'}}>
		<defs>
			<linearGradient id="jar-body" x1="0" x2="1"><stop offset="0" stopColor="#C9DCE6" /><stop offset=".2" stopColor="#fff" /><stop offset=".72" stopColor="#F4FAFC" /><stop offset="1" stopColor="#AFC9D7" /></linearGradient>
			<linearGradient id="jar-lid" x1="0" x2="1"><stop offset="0" stopColor="#084F78" /><stop offset=".25" stopColor="#2E97CC" /><stop offset=".7" stopColor="#0B6FA4" /><stop offset="1" stopColor="#063D5E" /></linearGradient>
		</defs>
		<ellipse cx="280" cy="510" rx="250" ry="24" fill="#062236" opacity=".25" />
		<path d="M46 210 H514 V430 Q514 506 438 506 H122 Q46 506 46 430Z" fill="url(#jar-body)" />
		<rect x="46" y="210" width="468" height="24" fill="#062F4A" opacity=".22" />
		<rect x="34" y="70" width="492" height="150" rx="26" fill="url(#jar-lid)" />
		<g textAnchor="middle" fill={INK} fontWeight="900">
			<text x="280" y="350" fontSize="84" letterSpacing="-3">{brand}</text>
			<text x="280" y="412" fontSize="36" fontWeight="700" letterSpacing="-1">{name}</text>
		</g>
	</svg>
);

const Product = ({brand, name}) => {
	const frame = useCurrentFrame();
	const enter = useEnter(0, 14);
	const x = interpolate(frame, [POINTS - 6, POINTS + 20], [1400, 480], {...clamp, easing: ease});
	const float = Math.sin(frame / 22) * 8;
	return (
		<>
			<Rings x={x} y={540} color={frame > POINTS + 6 ? '#5FB4DE' : BLUE} />
			<div style={{position: 'absolute', left: x - 280, top: 252 + float, scale: String(1.12 * (0.88 + 0.12 * enter))}}><Jar brand={brand} name={name} /></div>
		</>
	);
};

const Hero = ({brand, name}) => (
	<Scene style={{paddingLeft: 140}}>
		{/* 브랜드 이름은 첫 프레임부터 보임 */}
		<div style={{fontSize: 210, fontWeight: 900, letterSpacing: -10, lineHeight: 1.15, color: BLUE}}>{brand}</div>
		<Rise delay={10} style={{fontSize: 92, fontWeight: 900, letterSpacing: -4, marginTop: 18}}>{name}</Rise>
	</Scene>
);

const Point = ({text, delay}) => {
	const p = useEnter(delay);
	return (
		<div style={{display: 'flex', alignItems: 'center', gap: 36, opacity: p, translate: `${(1 - p) * -50}px 0`}}>
			<svg width="92" height="92" viewBox="0 0 92 92">
				<circle cx="46" cy="46" r="46" fill={BLUE} />
				<path d="M25 48 L40 63 L68 32" fill="none" stroke="#fff" strokeWidth="10" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
			</svg>
			<span style={{fontSize: 84, fontWeight: 900, letterSpacing: -4, whiteSpace: 'nowrap'}}>{text}</span>
		</div>
	);
};

const Points = ({points}) => (
	<Scene style={{paddingLeft: 140}}>
		<div style={{display: 'flex', flexDirection: 'column', gap: 62}}>{points.map((t, i) => <Point key={t} text={t} delay={2 + i * 32} />)}</div>
	</Scene>
);

const Price = ({discount, listPrice, salePrice}) => {
	const frame = useCurrentFrame();
	const d = Math.round(interpolate(frame, [10, 34], [0, discount], {...clamp, easing: Easing.out(Easing.cubic)}));
	const strike = interpolate(frame, [36, 48], [0, 1], {...clamp, easing: ease});
	const drop = interpolate(frame, [46, 68], [listPrice, salePrice], {...clamp, easing: Easing.out(Easing.cubic)});
	const pop = useEnter(46);
	return (
		<Scene style={{paddingLeft: 880, color: '#fff'}}>
			<Rise delay={8} style={{display: 'flex', alignItems: 'center', gap: 44}}>
				<span style={{fontSize: 150, fontWeight: 900, letterSpacing: -6, lineHeight: 1.1, color: YELLOW, fontVariantNumeric: 'tabular-nums'}}>{d}% 할인</span>
			</Rise>
			<Rise delay={14} style={{alignSelf: 'flex-start', position: 'relative', fontSize: 72, fontWeight: 700, color: '#B9D6E6', marginTop: 24}}>
				{won(listPrice)}
				<div style={{position: 'absolute', left: -8, top: '54%', height: 7, width: `calc(${strike * 100}% + ${strike * 16}px)`, background: YELLOW}} />
			</Rise>
			<div style={{fontSize: 236, fontWeight: 900, letterSpacing: -12, lineHeight: 1.15, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', opacity: pop, scale: String(0.85 + 0.15 * pop), transformOrigin: 'left center'}}>{won(drop)}</div>
		</Scene>
	);
};

const Order = ({brand, name, salePrice, discount, cta}) => {
	const frame = useCurrentFrame();
	const p = useEnter(12);
	const wave = frame < 34 ? 0 : (1 - Math.cos((((frame - 34) % 24) / 24) * Math.PI * 2)) / 2;
	return (
		<Scene last style={{paddingLeft: 880, color: '#fff'}}>
			<Rise style={{fontSize: 80, fontWeight: 900, letterSpacing: -4, lineHeight: 1.25}}>{brand}<br />{name}</Rise>
			<Rise delay={6} style={{fontSize: 60, fontWeight: 700, marginTop: 26}}><span style={{color: YELLOW, fontWeight: 900}}>{discount}%</span> 할인가 {won(salePrice)}</Rise>
			<div style={{alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 30, marginTop: 64, background: YELLOW, color: INK, borderRadius: 200, padding: '36px 72px', fontSize: 84, fontWeight: 900, letterSpacing: -3, lineHeight: 1.2, whiteSpace: 'nowrap', opacity: p, scale: String((0.85 + 0.15 * p) * (1 + 0.04 * wave))}}>
				{cta}
				<svg width="66" height="60" viewBox="0 0 66 60" style={{translate: `${wave * 12}px 0`}}><path d="M4 30 H58 M34 6 L58 30 L34 54" fill="none" stroke={INK} strokeWidth="11" /></svg>
			</div>
		</Scene>
	);
};

export const ProductPromo = (props) => {
	const {brand, name, points, discount, listPrice, salePrice, cta} = props;
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const expected = Math.round((listPrice * (1 - discount / 100)) / 10) * 10;
	if (expected !== salePrice) console.warn(`판매가 확인 필요: 계산값 ${expected}원, 입력값 ${salePrice}원`);
	const spread = interpolate(frame, [POINTS - 6, POINTS + 18], [0, 2100], {...clamp, easing: Easing.in(Easing.quad)});
	return (
		<AbsoluteFill style={{backgroundColor: SKY, color: INK, fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
			<AbsoluteFill style={{backgroundColor: DEEP, clipPath: `circle(${spread}px at 1400px 540px)`}} />
			<Product brand={brand} name={name} />
			<Sequence name="1 제품 소개" durationInFrames={HERO}><Hero brand={brand} name={name} /></Sequence>
			<Sequence name="2 핵심 포인트" from={HERO} durationInFrames={POINTS - HERO}><Points points={points} /></Sequence>
			<Sequence name="3 할인 가격" from={POINTS} durationInFrames={CTA - POINTS}><Price discount={discount} listPrice={listPrice} salePrice={salePrice} /></Sequence>
			<Sequence name="4 주문 버튼" from={CTA} durationInFrames={durationInFrames - CTA}><Order brand={brand} name={name} salePrice={salePrice} discount={discount} cta={cta} /></Sequence>
		</AbsoluteFill>
	);
};
