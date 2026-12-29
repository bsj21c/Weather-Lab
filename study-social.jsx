// 구성 참고: https://remocn.dev 의 github-stars, github-sponsors, x-follow-card, reels-feed (이 영상에 맞게 새로 그림)
import React from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const SKY = '#D9EBF3';
const INK = '#0C2A3E';
const DEEP = '#0B3350';
const BLUE = '#0B6FA4';
const YELLOW = '#FFD43B';
const RED = '#F0445A';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const out = Easing.out(Easing.cubic);
const inOut = Easing.inOut(Easing.cubic);
const HEART = 'M50 88 C18 64 6 46 6 29 C6 14 17 5 29 5 C39 5 46 11 50 19 C54 11 61 5 71 5 C83 5 94 14 94 29 C94 46 82 64 50 88Z';

const useIn = (delay = 0, damping = 200) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping}, durationInFrames: damping === 200 ? 22 : undefined});
};

const Heart = ({size, color = RED, style}) => <svg width={size} height={size} viewBox="0 0 100 92" style={style}><path d={HEART} fill={color} /></svg>;

/* ---------- 가상 인물 얼굴 (실존 인물 아님) ---------- */
const SKIN = ['#FFD9B8', '#F5C49B', '#FFE3CC', '#E8B088'];
const HAIR = ['#22303C', '#5A3A28', '#1B1F27', '#7A4B2C'];
const SHIRT = [YELLOW, '#5FB4DE', '#F28C6A', '#7CC5A0', '#B79BE0'];
const BACK = ['#8CC7E4', '#FFE79A', '#F9C9B6', '#BFE3CF', '#D9CCF2'];
const Face = ({seed, size, photo}) => {
	if (photo) return <Img src={staticFile(photo)} style={{width: size, height: size, borderRadius: '50%', objectFit: 'cover'}} />;
	const hair = HAIR[seed % 4];
	const style = seed % 5;
	return (
		<svg width={size} height={size} viewBox="0 0 100 100" style={{borderRadius: '50%', flexShrink: 0, display: 'block'}}>
			<rect width="100" height="100" fill={BACK[(seed * 3) % 5]} />
			{style === 1 ? <path d="M24 48 Q22 16 50 16 Q78 16 76 48 V80 H24Z" fill={hair} /> : null}
			{style === 3 ? <circle cx="50" cy="14" r="11" fill={hair} /> : null}
			<path d="M14 104 Q16 76 42 74 H58 Q84 76 86 104Z" fill={SHIRT[(seed * 2 + 1) % 5]} />
			<rect x="42" y="62" width="16" height="17" rx="7" fill={SKIN[seed % 4]} />
			<ellipse cx="50" cy="48" rx="22" ry="25" fill={SKIN[seed % 4]} />
			{style === 0 ? <path d="M27 46 Q24 18 52 19 Q78 20 73 46 Q68 32 56 31 Q40 36 27 46Z" fill={hair} /> : null}
			{style === 1 ? <path d="M27 48 Q26 22 50 22 Q74 22 73 48 Q70 34 50 32 Q32 34 27 48Z" fill={hair} /> : null}
			{style === 2 ? <path d="M28 42 Q26 20 50 20 Q74 20 72 42 L66 32 H34Z" fill={hair} /> : null}
			{style === 3 ? <path d="M27 46 Q26 20 50 20 Q74 20 73 46 Q62 28 50 28 Q38 28 27 46Z" fill={hair} /> : null}
			{style === 4 ? <path d="M24 60 Q20 18 50 18 Q80 18 76 60 L70 60 Q72 40 66 36 H34 Q28 40 30 60Z" fill={hair} /> : null}
			<circle cx="41" cy="50" r="2.8" fill={INK} /><circle cx="59" cy="50" r="2.8" fill={INK} />
			{seed % 3 === 1 ? <g fill="none" stroke={INK} strokeWidth="2"><circle cx="41" cy="50" r="7.5" /><circle cx="59" cy="50" r="7.5" /><path d="M48.5 50 H51.5" /></g> : null}
			<path d="M43 60 Q50 66 57 60" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
		</svg>
	);
};

/* ---------- 좋아요 (GitHub Stars) ---------- */
const Wheel = ({turn, size}) => (
	<span style={{display: 'inline-block', height: size, width: size * 0.6, overflow: 'hidden', position: 'relative'}}>
		{[0, 1].map((k) => {
			const n = (Math.floor(turn) + k) % 10;
			return <span key={k} style={{position: 'absolute', left: 0, right: 0, top: (k - (turn % 1)) * size, height: size, lineHeight: `${size}px`, textAlign: 'center'}}>{n}</span>;
		})}
	</span>
);

const Odometer = ({value, digits, size}) => (
	<div style={{display: 'flex', fontSize: size, fontWeight: 900, height: size, lineHeight: `${size}px`}}>
		{Array.from({length: digits}, (_, i) => {
			const unit = 10 ** (digits - 1 - i);
			const raw = value / unit;
			// 아랫자리가 9에서 0으로 넘어갈 때만 윗자리가 굴러감
			const low = unit === 1 ? raw % 1 : Math.max(0, ((value % unit) / unit) * unit - (unit - 1));
			return (
				<React.Fragment key={unit}>
					<span style={{opacity: value >= unit || unit === 1 ? 1 : 0.18}}><Wheel turn={Math.floor(raw + 1e-9) + low} size={size} /></span>
					{unit > 1 && Math.log10(unit) % 3 === 0 ? <span style={{width: size * 0.26, textAlign: 'center', opacity: value >= unit ? 1 : 0.18}}>,</span> : null}
				</React.Fragment>
			);
		})}
	</div>
);

const ROW = 158;
export const Likes = ({title, total, note, people}) => {
	const frame = useCurrentFrame();
	const p = interpolate(frame, [6, 86], [0, 1], {...clamp, easing: Easing.bezier(0.3, 0.1, 0.1, 1)});
	const count = 28;
	const y = 460 - p * (count - 4) * ROW;
	const beat = 1 + 0.12 * Math.max(0, Math.sin(frame / 4)) * (1 - p) + 0.25 * interpolate(frame, [84, 90, 100], [0, 1, 0], clamp);
	const enter = useIn(0);
	return (
		<AbsoluteFill style={{color: '#fff'}}>
			<div style={{position: 'absolute', left: 130, top: 290, opacity: enter}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 30, fontSize: 88, fontWeight: 900, letterSpacing: -4}}><Heart size={96} style={{scale: String(beat)}} />{title}</div>
				<div style={{marginTop: 40, color: YELLOW}}><Odometer value={total * p} digits={String(total).length} size={270} /></div>
				{note ? <div style={{fontSize: 34, fontWeight: 700, color: '#B9D6E6', marginTop: 44}}>{note}</div> : null}
			</div>
			<div style={{position: 'absolute', left: 1090, top: 0, width: 740, height: 1080, maskImage: 'linear-gradient(transparent 4%, #000 26%, #000 74%, transparent 96%)', WebkitMaskImage: 'linear-gradient(transparent 4%, #000 26%, #000 74%, transparent 96%)'}}>
				{Array.from({length: count}, (_, i) => {
					const top = y + i * ROW;
					if (top < -ROW || top > 1080) return null;
					const [name, exam] = people[i % people.length];
					return (
						<div key={i} style={{position: 'absolute', top, left: 0, right: 0, height: ROW, display: 'flex', alignItems: 'center', gap: 32}}>
							<Face seed={i * 7 + 3} size={116} />
							<div style={{flex: 1, whiteSpace: 'nowrap'}}>
								<div style={{fontSize: 50, fontWeight: 900, letterSpacing: -2}}>{name}</div>
								<div style={{fontSize: 34, fontWeight: 700, color: '#B9D6E6', letterSpacing: -1}}>{exam}</div>
							</div>
							<Heart size={48} />
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

/* ---------- 함께하는 사람들 (GitHub Sponsors) ---------- */
const Person = ({label, photo, index}) => {
	const p = useIn(34 + index * 4);
	return (
		<div style={{width: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: p, filter: `blur(${(1 - p) * 16}px)`, translate: `0 ${(1 - p) * 40}px`}}>
			<Face seed={index * 7 + 2} size={190} photo={photo} />
			<div style={{fontSize: 44, fontWeight: 900, letterSpacing: -2, marginTop: 22, whiteSpace: 'nowrap'}}>{label}</div>
		</div>
	);
};

export const People = ({title, note, people}) => {
	const frame = useCurrentFrame();
	const line = interpolate(frame, [2, 20], [0, 1], {...clamp, easing: inOut});
	const fill = interpolate(frame, [16, 24], [0, 1], clamp);
	const dock = interpolate(frame, [24, 40], [0, 1], {...clamp, easing: inOut});
	const text = useIn(32);
	return (
		<AbsoluteFill>
			<svg width="400" height="368" viewBox="0 0 100 92" style={{position: 'absolute', left: 760, top: 356, translate: `0 ${dock * -434}px`, scale: String(1 - dock * 0.72)}}>
				<path d={HEART} fill={RED} opacity={fill} />
				<path d={HEART} fill="none" stroke={RED} strokeWidth="5" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
			</svg>
			<div style={{position: 'absolute', left: 0, right: 0, top: 176, textAlign: 'center', fontSize: 88, fontWeight: 900, letterSpacing: -4, opacity: text, translate: `0 ${(1 - text) * 30}px`}}>{title}</div>
			<div style={{position: 'absolute', left: 160, top: 350, width: 1600, display: 'flex', flexWrap: 'wrap', rowGap: 44}}>
				{people.map((x, i) => <Person key={x.label} {...x} index={i} />)}
			</div>
			{note ? <div style={{position: 'absolute', left: 0, right: 0, top: 976, textAlign: 'center', fontSize: 34, fontWeight: 700, color: '#3B5A6E', opacity: text}}>{note}</div> : null}
		</AbsoluteFill>
	);
};

/* ---------- 릴스 화면 (Reels Feed) ---------- */
const PW = 500;
const PH = 1000;
const SWIPE = 72;
const TAP = 104;

const Icon = ({d, fill = 'none'}) => <svg width="50" height="50" viewBox="0 0 50 50"><path d={d} fill={fill} stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></svg>;

// 홍보 영상(1920×1080)을 절반 크기로 줄여 휴대폰 폭에 맞춰 보여 줌
const Reel = ({top, bg, ink, x, title, caption, brand, liked, children}) => (
	<div style={{position: 'absolute', left: 0, top, width: PW, height: PH, background: bg, color: ink, overflow: 'hidden'}}>
		<div style={{position: 'absolute', left: 30, right: 30, top: 96, textAlign: 'center', fontSize: 50, fontWeight: 900, letterSpacing: -2, lineHeight: 1.2}}>{title}</div>
		<div style={{position: 'absolute', left: 0, top: 210, width: PW, height: 540, overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: -x / 2, top: 0, width: 1920, height: 1080, scale: '0.5', transformOrigin: '0 0'}}>{children}</div>
		</div>
		<AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(6,28,44,.88) 84%)'}} />
		<div style={{position: 'absolute', right: 20, bottom: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26}}>
			{liked > 0 ? <Heart size={52} style={{scale: String(0.7 + 0.3 * liked)}} /> : <Icon d="M25 43 C10 32 5 24 5 16 C5 9 10 5 15 5 C20 5 23 8 25 12 C27 8 30 5 35 5 C40 5 45 9 45 16 C45 24 40 32 25 43Z" />}
			<Icon d="M25 6 C37 6 45 13 45 23 C45 33 37 40 25 40 L12 45 L14 37 C8 34 5 29 5 23 C5 13 13 6 25 6Z" />
			<Icon d="M5 9 L45 6 L25 44 L20 24Z M20 24 L45 6" />
		</div>
		<div style={{position: 'absolute', left: 24, right: 100, bottom: 60, color: '#fff'}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 34, fontWeight: 900, letterSpacing: -1}}><Mark size={54} />{brand}</div>
			<div style={{fontSize: 28, fontWeight: 700, marginTop: 12, letterSpacing: -1, whiteSpace: 'nowrap'}}>{caption}</div>
		</div>
	</div>
);

const Mark = ({size}) => <div style={{width: size, height: size, borderRadius: '50%', background: DEEP, color: YELLOW, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.56, fontWeight: 900, letterSpacing: 0, flexShrink: 0, boxShadow: `inset 0 0 0 ${size * 0.05}px ${YELLOW}`}}>진</div>;

export const Reels = ({title, reels, brand, first, second}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const p = useIn(0);
	const text = useIn(10);
	const swipe = interpolate(frame, [SWIPE, SWIPE + 16], [0, 1], {...clamp, easing: Easing.bezier(0.3, 0, 0.1, 1)});
	const burst = interpolate(frame, [TAP, TAP + 6, TAP + 10, TAP + 24, TAP + 32], [0, 1.25, 1, 1, 0], clamp);
	const liked = interpolate(frame, [TAP + 2, TAP + 10], [0, 1], clamp);
	const finger = interpolate(frame, [SWIPE - 10, SWIPE - 4, SWIPE + 12, SWIPE + 18], [0, 1, 1, 0], clamp) + interpolate(frame, [TAP - 10, TAP - 8, TAP - 5, TAP - 3, TAP, TAP + 4], [0, 1, 0, 1, 1, 0], clamp);
	const fingerY = frame < SWIPE + 30 ? interpolate(swipe, [0, 1], [760, 320]) : 480;
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: 170, top: 340, opacity: text, translate: `0 ${(1 - text) * 34}px`, fontSize: 124, fontWeight: 900, letterSpacing: -7, lineHeight: 1.25, whiteSpace: 'pre'}}>{title}</div>
			<div style={{position: 'absolute', left: 1130, top: 26, width: PW + 28, height: PH + 28, borderRadius: 72, background: '#0A0F14', padding: 14, boxSizing: 'border-box', boxShadow: '0 30px 60px rgba(12,42,62,.35)', translate: `0 ${(1 - p) * 500}px`, opacity: p}}>
				<div style={{position: 'relative', width: PW, height: PH, borderRadius: 58, overflow: 'hidden', background: DEEP}}>
					<Reel {...reels[0]} brand={brand} top={-swipe * PH} bg={DEEP} ink="#fff" x={0} liked={0}>
						<Sequence name="릴스 1" durationInFrames={SWIPE + 30} layout="none">{first}</Sequence>
					</Reel>
					<Reel {...reels[1]} brand={brand} top={(1 - swipe) * PH} bg={SKY} ink={INK} x={460} liked={liked}>
						<Sequence name="릴스 2" from={SWIPE} durationInFrames={durationInFrames - SWIPE + 20} layout="none">{second}</Sequence>
					</Reel>
					{burst > 0 ? <Heart size={220} style={{position: 'absolute', left: PW / 2 - 110, top: 370, scale: String(burst), rotate: '-10deg'}} /> : null}
					<div style={{position: 'absolute', left: PW / 2 - 36, top: fingerY, width: 72, height: 72, borderRadius: 36, background: 'rgba(255,255,255,.55)', boxShadow: '0 0 0 4px rgba(12,42,62,.35)', opacity: finger}} />
				</div>
			</div>
		</AbsoluteFill>
	);
};

/* ---------- 공식 사이트 카드 (X Follow Card) ---------- */
const CLICK = 62;
export const Follow = ({brand, name, photo, label, site, bio, before, after}) => {
	const frame = useCurrentFrame();
	const card = useIn(0, 14);
	const a = useIn(10);
	const b = useIn(16);
	const c = useIn(22);
	const soft = (v) => ({opacity: v, filter: `blur(${(1 - v) * 10}px)`, translate: `0 ${(1 - v) * 20}px`});
	const move = interpolate(frame, [34, CLICK - 4], [0, 1], {...clamp, easing: inOut});
	const press = interpolate(frame, [CLICK - 3, CLICK, CLICK + 5], [0, 1, 0], clamp);
	const done = interpolate(frame, [CLICK, CLICK + 8], [0, 1], clamp);
	const ring = interpolate(frame, [CLICK, CLICK + 16], [0, 1], {...clamp, easing: out});
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: 330, top: 130, width: 1260, height: 820, borderRadius: 48, background: '#fff', overflow: 'hidden', boxShadow: '0 40px 90px rgba(12,42,62,.24)', opacity: Math.min(1, card * 1.5), scale: String(0.86 + 0.14 * card)}}>
				<div style={{position: 'relative', height: 330, overflow: 'hidden', background: DEEP}}>
					<Img src={staticFile(photo)} style={{position: 'absolute', left: -192, top: -725 - frame * 0.2, width: 1886, maxWidth: 'none'}} />
				</div>
				<div style={{position: 'absolute', left: 70, top: 220, borderRadius: '50%', border: '12px solid #fff', ...soft(a)}}><Mark size={210} /></div>
				<div style={{position: 'absolute', left: 76, top: 478, ...soft(b)}}>
					<div style={{fontSize: 104, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, whiteSpace: 'nowrap'}}>{brand}</div>
					<div style={{fontSize: 44, fontWeight: 700, color: BLUE, letterSpacing: -1, marginTop: 4}}>{site || label}</div>
				</div>
				<div style={{position: 'absolute', left: 76, top: 688, fontSize: 48, fontWeight: 700, letterSpacing: -2, ...soft(c)}}>{bio}</div>
				<div style={{position: 'absolute', right: 70, top: 380, width: 330, height: 124, borderRadius: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, fontWeight: 900, letterSpacing: -2, background: done > 0.5 ? '#fff' : INK, color: done > 0.5 ? INK : '#fff', boxShadow: `inset 0 0 0 5px ${INK}`, scale: String(1 - press * 0.07)}}>
					{done > 0.5 ? after : before}
					<div style={{position: 'absolute', inset: -ring * 34, borderRadius: 110, border: `8px solid ${YELLOW}`, opacity: ring > 0 ? 1 - ring : 0}} />
				</div>
			</div>
			<svg width="100" height="116" viewBox="0 0 50 58" style={{position: 'absolute', left: interpolate(move, [0, 1], [1660, 1455]), top: interpolate(move, [0, 1], [1010, 596]), opacity: interpolate(frame, [32, 38], [0, 1], clamp), scale: String(1 - press * 0.14), transformOrigin: '0 0'}}>
				<path d="M4 3 V44 L15 34 L22 52 L31 48 L23 31 H38Z" fill={INK} stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
			</svg>
		</AbsoluteFill>
	);
};
