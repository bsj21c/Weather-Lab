import React from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BracketFocus} from './bracket-focus.element.tsx';
import {OrbitLock} from './orbit-lock.element.tsx';
import {PolaroidPictures} from './polaroid-pictures.element.tsx';
import {Follow, Likes, People, Reels} from './study-social.jsx';
import {PromoCaptions, PromoVoice} from './study-captions.jsx';
import {SpeedLines} from './speed-lines.element.tsx';

const SKY = '#D9EBF3';
const INK = '#0C2A3E';
const DEEP = '#0B3350';
const BLUE = '#0B6FA4';
const YELLOW = '#FFD43B';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const out = Easing.out(Easing.cubic);

// 장면 시작 프레임
const HERO = 78;
const FOCUS = 183;
const ICONS = 253;
const TIMER = 378;
const PHOTOS = 548;
const EXAMS = 683;
const LIKES = 788;
const PEOPLE = 913;
const REELS = 1033;
const FOLLOW = 1183;
const CTA = 1303;
// 공부시간 장면에서 휴대폰이 옆으로 비키는 시점
const MOVE = 46;

const hm = (min) => {
	const h = Math.floor(min / 60);
	const m = Math.round(min % 60);
	return m ? `${h}시간 ${m}분` : `${h}시간`;
};

const useEnter = (delay = 0) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 22});
};

const Rise = ({delay = 0, style, children}) => {
	const p = useEnter(delay);
	return <div style={{...style, opacity: p, translate: `0 ${(1 - p) * 34}px`}}>{children}</div>;
};

const Scene = ({children, style, last}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const opacity = last ? 1 : interpolate(frame, [durationInFrames - 8, durationInFrames - 1], [1, 0], clamp);
	return <AbsoluteFill style={{opacity, ...style}}>{children}</AbsoluteFill>;
};

/* 학습실 사진: 가장자리의 흐린 부분을 빼고 책상과 스탠드만 보이게 자름 */
const K = 1080 / 780;
const Room = ({photo, open = 1, lampAt = 24}) => {
	const frame = useCurrentFrame();
	const zoom = 1 + frame * 0.0006;
	const flick = interpolate(frame, [lampAt, lampAt + 3, lampAt + 6, lampAt + 18], [0, 0.6, 0.2, 1], clamp);
	return (
		<div style={{position: 'absolute', right: 0, top: 0, width: 1180, height: 1080, overflow: 'hidden', clipPath: `inset(0 0 0 ${(1 - open) * 100}%)`}}>
			<div style={{position: 'absolute', inset: 0, scale: String(zoom), transformOrigin: '716px 868px'}}>
				<Img src={staticFile(photo)} style={{position: 'absolute', left: -130 * K, top: -73 * K, width: 1280 * K, maxWidth: 'none'}} />
				<AbsoluteFill
					style={{
						background: DEEP,
						opacity: 0.42 - 0.34 * flick,
						mixBlendMode: 'multiply',
						translate: '9.2px -4.8px'
					}}
				/>
				<div style={{position: 'absolute', left: 716 - 420, top: 880 - 420, width: 840, height: 840, opacity: flick * 0.75, mixBlendMode: 'screen', background: 'radial-gradient(circle, rgba(255,212,59,.85) 0%, rgba(255,196,60,.32) 32%, rgba(255,190,60,0) 68%)'}} />
			</div>
		</div>
	);
};

// 첫 화면의 제품명이 옮겨 와 그대로 이어지도록 두 장면이 같은 자리와 글자 모양을 씀
const BRAND = {fontSize: 214, fontWeight: 900, letterSpacing: -12, lineHeight: 1.15};

const Hero = ({brand, meaning, name, photo, reveal}) => {
	const frame = useCurrentFrame();
	const open = reveal ? interpolate(frame, [0, 18], [0, 1], {...clamp, easing: out}) : 1;
	return (
	<Scene>
		<Room photo={photo} open={open} />
		<div style={{position: 'absolute', left: 0, top: 0, width: 740, height: 1080, background: DEEP}} />
		<div style={{position: 'absolute', left: 90, top: 290, color: '#fff', whiteSpace: 'nowrap'}}>
			<div style={{...BRAND, color: YELLOW}}>{brand}</div>
			{/* 줄임말이 된 글자만 노란색 */}
			<Rise delay={12} style={{fontSize: 88, fontWeight: 900, letterSpacing: -4, marginTop: 14}}>
				{meaning.map((w, i) => <span key={w} style={{marginLeft: i ? 22 : 0}}><span style={{color: YELLOW}}>{w[0]}</span>{w.slice(1)}</span>)}
			</Rise>
			<Rise delay={24} style={{fontSize: 52, fontWeight: 700, letterSpacing: -2, marginTop: 34, color: '#B9D6E6'}}>{name}</Rise>
		</div>
	</Scene>
	);
};

/* ---------- 자기주도학습 아이콘 (200×200) ---------- */
const S = {fill: 'none', stroke: INK, strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round'};
const draw = (p) => ({pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p});
const ICON = {
	goal: (p) => (
		<>
			<circle cx="92" cy="112" r="70" {...S} fill="#fff" />
			<circle cx="92" cy="112" r="42" {...S} />
			<circle cx="92" cy="112" r="15" fill={YELLOW} stroke={INK} strokeWidth="9" />
			<g transform={`translate(${(1 - p) * 70} ${(1 - p) * -70})`}>
				<path d="M94 110 L158 46" {...S} />
				<path d="M150 54 V26 L176 6 V30 H200 L178 54Z" {...S} fill={YELLOW} />
			</g>
		</>
	),
	plan: (p) => (
		<>
			<rect x="20" y="34" width="160" height="148" rx="16" {...S} fill="#fff" />
			<path d="M20 76 V50 Q20 34 36 34 H164 Q180 34 180 50 V76Z" {...S} fill={YELLOW} />
			<path d="M62 18 V48 M138 18 V48" {...S} />
			<path d="M62 128 L90 154 L140 102" {...S} strokeWidth="13" stroke={BLUE} {...draw(p)} />
		</>
	),
	focus: (p) => (
		<>
			<path d="M96 88 L58 168 H176 L134 70Z" fill={YELLOW} opacity={p * 0.75} />
			<path d="M30 182 H100 M64 182 L38 104 L92 46" {...S} />
			<circle cx="38" cy="104" r="8" fill={INK} />
			<path d="M82 78 L122 34 Q152 48 146 84Z" {...S} fill="#fff" transform="rotate(8 112 60)" />
			<path d="M118 182 Q134 168 152 180 Q170 168 188 182 V154 Q170 142 152 154 Q134 142 118 154Z M152 154 V180" {...S} strokeWidth="7" fill="#fff" />
		</>
	),
	review: (p) => (
		<>
			<path d="M36 18 H148 Q164 18 164 34 V168 Q164 184 148 184 H36Z" {...S} fill="#fff" />
			<path d="M22 50 H48 M22 100 H48 M22 150 H48" {...S} />
			<path d="M72 146 V120 M100 146 V98 M128 146 V72" {...S} strokeWidth="15" strokeLinecap="butt" stroke={BLUE} {...draw(p)} />
			<g transform={`translate(${(1 - p) * 30} ${(1 - p) * 30})`}><path d="M142 168 L186 112 L200 124 L156 178 L138 184Z" {...S} strokeWidth="7" fill={YELLOW} /></g>
		</>
	),
};

const Step = ({icon, label, delay}) => {
	const p = useEnter(delay);
	const q = useEnter(delay + 10);
	return (
		<div style={{width: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: p, translate: `0 ${(1 - p) * 40}px`}}>
			<svg width="250" height="250" viewBox="-5 -5 215 200" style={{overflow: 'visible'}}>{ICON[icon](q)}</svg>
			<div style={{fontSize: 58, fontWeight: 900, letterSpacing: -3, marginTop: 112, whiteSpace: 'nowrap'}}>{label}</div>
		</div>
	);
};

const Steps = ({headline, steps}) => {
	const frame = useCurrentFrame();
	const line = interpolate(frame, [12, 78], [0, 1], clamp);
	return (
		<Scene>
			<Rise style={{position: 'absolute', left: 0, right: 0, top: 160, textAlign: 'center', fontSize: 88, fontWeight: 900, letterSpacing: -4}}>{headline}</Rise>
			<div style={{position: 'absolute', left: 360, top: 706, width: 1200 * line, height: 8, background: BLUE}} />
			{steps.map((s, i) => {
				const on = interpolate(line, [i / 3 - 0.04, i / 3 + 0.02], [0, 1], clamp);
				return <div key={s.label} style={{position: 'absolute', left: 360 + i * 400 - 17, top: 693, width: 34, height: 34, borderRadius: 17, background: YELLOW, boxShadow: `0 0 0 8px ${BLUE}`, scale: String(on)}} />;
			})}
			<div style={{position: 'absolute', left: 160, top: 400, display: 'flex'}}>
				{steps.map((s, i) => <Step key={s.label} {...s} delay={6 + i * 20} />)}
			</div>
		</Scene>
	);
};

/* ---------- 차트 ---------- */
const Bars = ({rows, max, labelWidth, plot, gap, thick, size, color, track, format, from}) => (
	<div style={{display: 'flex', flexDirection: 'column', gap}}>
		{rows.map((r, i) => <Bar key={r.label} {...{...r, max, labelWidth, plot, thick, size, color, track, format}} top={r.value === max} delay={from + i * 7} />)}
	</div>
);

const Bar = ({label, value, max, labelWidth, plot, thick, size, color, track, format, top, delay}) => {
	const frame = useCurrentFrame();
	const p = interpolate(frame, [delay, delay + 30], [0, 1], {...clamp, easing: out});
	const show = interpolate(frame, [delay - 6, delay + 4], [0, 1], clamp);
	return (
		<div style={{display: 'flex', alignItems: 'center', opacity: show, whiteSpace: 'nowrap', fontSize: size, letterSpacing: -2}}>
			<div style={{width: labelWidth, fontWeight: 700}}>{label}</div>
			<div style={{borderLeft: `3px solid ${track}`, padding: '10px 0'}}>
				<div style={{width: (plot * value * p) / max, height: thick, borderRadius: '0 8px 8px 0', background: top ? color[1] : color[0]}} />
			</div>
			<div style={{marginLeft: 22, fontWeight: 900, fontVariantNumeric: 'tabular-nums'}}>{format(value * p)}</div>
		</div>
	);
};

// 캡처 이미지가 가로로 늘어나 있어 휴대폰 원래 비율(455:985)로 되돌림
const Phone = ({src, hold}) => {
	const frame = useCurrentFrame();
	const p = useEnter(0);
	const side = hold ? 0 : interpolate(frame, [MOVE, MOVE + 18], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const punch = 1 + 0.06 * interpolate(frame, [0, MOVE], [0, 1], clamp) * (1 - side);
	return (
		<div style={{position: 'absolute', left: interpolate(side, [0, 1], [747.5, 130]), scale: String(punch), top: 80, width: 425, height: 920, borderRadius: 62, background: '#0A0F14', padding: 14, boxSizing: 'border-box', boxShadow: '0 30px 60px rgba(12,42,62,.35)', opacity: p, translate: `0 ${(1 - p) * 120}px`}}>
			<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 48, overflow: 'hidden', background: '#000'}}>
				<Img src={staticFile(src)} style={{position: 'absolute', left: -4, top: 0, width: 405, height: 902, maxWidth: 'none'}} />
			</div>
		</div>
	);
};

// 아래쪽 자막 자리를 비우려고 장면을 조금 줄임
const Lift = ({children, off}) => off ? children : <AbsoluteFill style={{scale: '0.9', transformOrigin: '50% 0'}}>{children}</AbsoluteFill>;

const Timer = ({timer, study, hold}) => {
	const frame = useCurrentFrame();
	const total = interpolate(frame, [MOVE + 14, MOVE + 44], [0, study.total], {...clamp, easing: out});
	return (
		<Scene>
			<SpeedLines name="스피드 라인" durationInFrames={hold ? 200 : MOVE + 6} color={BLUE} centerY={540} innerWidth={760} innerHeight={1240} reach={1500} />
			<Lift off={hold}>
			<Phone src={timer} hold={hold} />
			{hold ? null : (
			<div style={{position: 'absolute', left: 690, top: 118}}>
				<Rise delay={MOVE + 10} style={{fontSize: 58, fontWeight: 900, letterSpacing: -3}}>{study.title}</Rise>
				<Rise delay={MOVE + 14} style={{fontSize: 148, fontWeight: 900, letterSpacing: -8, lineHeight: 1.2, color: BLUE, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>{hm(total)}</Rise>
				<div style={{marginTop: 54}}>
					<Bars rows={study.subjects} max={Math.max(...study.subjects.map((s) => s.value))} labelWidth={250} plot={560} gap={26} thick={52} size={48} color={['#5B9DC2', BLUE]} track={INK} format={hm} from={MOVE + 26} />
				</div>
				<Rise delay={MOVE + 50} style={{fontSize: 30, fontWeight: 700, color: '#3B5A6E', marginTop: 44}}>{study.source}</Rise>
			</div>
			)}
			</Lift>
		</Scene>
	);
};

const Photos = ({photos}) => (
	<Scene>
		<Rise style={{position: 'absolute', left: 0, right: 0, top: 84, textAlign: 'center', fontSize: 88, fontWeight: 900, letterSpacing: -4}}>{photos.title}</Rise>
		<PolaroidPictures name="폴라로이드 사진" photos={photos.items} />
	</Scene>
);

const Exams = ({exams}) => (
	<Scene style={{color: '#fff'}}>
		<div style={{position: 'absolute', left: 160, top: 130, right: 160}}>
			<Rise style={{fontSize: 88, fontWeight: 900, letterSpacing: -4}}>{exams.title}</Rise>
			<div style={{marginTop: 72}}>
				<Bars rows={exams.rows} max={Math.max(...exams.rows.map((s) => s.value))} labelWidth={370} plot={880} gap={38} thick={66} size={62} color={['#5FB4DE', YELLOW]} track="#B9D6E6" format={(v) => `${Math.round(v)}시간`} from={8} />
			</div>
			{exams.note ? <Rise delay={12} style={{fontSize: 34, fontWeight: 700, color: '#B9D6E6', marginTop: 60}}>{exams.note}</Rise> : null}
		</div>
	</Scene>
);

const Start = ({brand, name, photo, closing, cta}) => {
	const frame = useCurrentFrame();
	const open = interpolate(frame, [0, 20], [0, 1], {...clamp, easing: out});
	const p = useEnter(14);
	const wave = frame < 38 ? 0 : (1 - Math.cos((((frame - 38) % 26) / 26) * Math.PI * 2)) / 2;
	return (
		<Scene last>
			<Room photo={photo} open={open} lampAt={20} />
			<div style={{position: 'absolute', left: 0, top: 0, width: 860, height: 1080, background: DEEP}} />
			<div style={{position: 'absolute', left: 96, top: 236, color: '#fff'}}>
				<Rise style={{fontSize: 50, fontWeight: 700, letterSpacing: -2, color: '#B9D6E6'}}>{brand} {name}</Rise>
				<Rise delay={5} style={{fontSize: 108, fontWeight: 900, letterSpacing: -6, lineHeight: 1.25, marginTop: 22, whiteSpace: 'pre'}}>{closing}</Rise>
				<div style={{display: 'inline-flex', alignItems: 'center', gap: 28, marginTop: 70, background: YELLOW, color: INK, borderRadius: 200, padding: '32px 60px', fontSize: 68, fontWeight: 900, letterSpacing: -3, lineHeight: 1.2, whiteSpace: 'nowrap', opacity: p, transformOrigin: 'left center', scale: String((0.88 + 0.12 * p) * (1 + 0.035 * wave))}}>
					{cta}
					<svg width="56" height="52" viewBox="0 0 66 60" style={{translate: `${wave * 10}px 0`}}><path d="M4 30 H58 M34 6 L58 30 L34 54" fill="none" stroke={INK} strokeWidth="11" /></svg>
				</div>
			</div>
		</Scene>
	);
};

export const StudyPromo = ({brand, meaning, name, focus, photos, likes, people, reels, follow, photo, timer, headline, steps, study, exams, closing, cta}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	// 스탠드 불빛처럼 배경색이 퍼지며 바뀜
	const light = interpolate(frame, [ICONS - 8, ICONS + 14], [0, 2300], {...clamp, easing: Easing.in(Easing.quad)});
	const light2 = interpolate(frame, [PEOPLE - 8, PEOPLE + 12], [0, 2300], {...clamp, easing: Easing.in(Easing.quad)});
	const dark = interpolate(frame, [EXAMS - 8, EXAMS + 12], [0, 2300], {...clamp, easing: Easing.in(Easing.quad)});
	return (
		<AbsoluteFill style={{backgroundColor: DEEP, color: INK, wordBreak: 'keep-all', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
			<AbsoluteFill style={{backgroundColor: SKY, clipPath: `circle(${light}px at 960px 540px)`}} />
			<AbsoluteFill style={{backgroundColor: DEEP, clipPath: `circle(${dark}px at 960px 540px)`}} />
			<AbsoluteFill style={{backgroundColor: SKY, clipPath: `circle(${light2}px at 960px 540px)`}} />
			<Sequence name="0 제품명" durationInFrames={HERO}><OrbitLock name="제품명 궤도 효과" text={brand} landing={{left: 90, top: 290, ...BRAND}} offset={[592, 127]} /></Sequence>
			<Sequence name="1 학습실 소개" from={HERO} durationInFrames={FOCUS - HERO}><Hero reveal brand={brand} meaning={meaning} name={name} photo={photo} /></Sequence>
			<Sequence name="2 자기주도 강조" from={FOCUS} durationInFrames={ICONS - FOCUS}><Scene><BracketFocus name="괄호 강조" text={focus.text} tag={focus.tag} /></Scene></Sequence>
			<Sequence name="3 자기주도학습 아이콘" from={ICONS} durationInFrames={TIMER - ICONS}><Steps headline={headline} steps={steps} /></Sequence>
			<Sequence name="4 공부시간 차트" from={TIMER} durationInFrames={PHOTOS - TIMER}><Timer timer={timer} study={study} /></Sequence>
			<Sequence name="5 폴라로이드 사진" from={PHOTOS} durationInFrames={EXAMS - PHOTOS}><Photos photos={photos} /></Sequence>
			<Sequence name="6 시험 종류 차트" from={EXAMS} durationInFrames={LIKES - EXAMS}><Exams exams={exams} /></Sequence>
			<Sequence name="7 좋아요" from={LIKES} durationInFrames={PEOPLE - LIKES}><Lift><Scene><Likes {...likes} /></Scene></Lift></Sequence>
			<Sequence name="8 함께하는 사람들" from={PEOPLE} durationInFrames={REELS - PEOPLE}><Lift><Scene><People {...people} /></Scene></Lift></Sequence>
			<Sequence name="9 릴스 화면" from={REELS} durationInFrames={FOLLOW - REELS}><Lift><Scene><Reels {...reels} brand={brand} first={<Hero brand={brand} meaning={meaning} name={name} photo={photo} />} second={<Timer timer={timer} study={study} hold />} /></Scene></Lift></Sequence>
			<Sequence name="10 공식 사이트 카드" from={FOLLOW} durationInFrames={CTA - FOLLOW}><Scene><Follow {...follow} brand={brand} name={name} photo={photo} /></Scene></Sequence>
			<Sequence name="11 시작 버튼" from={CTA} durationInFrames={durationInFrames - CTA}><Start brand={brand} name={name} photo={photo} closing={closing} cta={cta} /></Sequence>
			<PromoCaptions />
			<PromoVoice />
		</AbsoluteFill>
	);
};
