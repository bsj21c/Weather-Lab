import {lightTrail} from '@remotion/effects/light-trail';
import React from 'react';
import {EARTH_ZOOM_FRAMES, EarthZoom} from './earth-zoom.jsx';
import {SeasonCharacter, monthColor} from './season-characters.jsx';
import {MapFlyover} from './map-flyover.element.tsx';
import {
	AbsoluteFill,
	Easing,
	Sequence,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
	CanvasImage,
	HtmlInCanvas,
	staticFile,
} from 'remotion';

const BG = '#0E1B2E';
const YELLOW = '#FFD43B';
const MUTED = '#AEBFDC';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ko = (n) => Math.round(n).toLocaleString('ko-KR');

const useEnter = (delay = 0, duration = 24) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: duration});
};

// 씬이 끝날 때 8프레임 동안 사라짐
const Scene = ({children, style}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const opacity = interpolate(frame, [durationInFrames - 8, durationInFrames - 1], [1, 0], clamp);
	return <AbsoluteFill style={{opacity, ...style}}>{children}</AbsoluteFill>;
};

// 카운터처럼 숫자가 굴러가다가 글자로 멈춤
const ROLL = 200;
const CounterChar = ({char, index}) => {
	const frame = useCurrentFrame();
	if (char === ' ') return <span style={{width: 40}} />;
	const digits = Array.from({length: 7}, (_, i) => (index * 3 + i * 7 + 1) % 10);
	const p = interpolate(frame, [index * 1.6, index * 1.6 + 22], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<span style={{position: 'relative', height: ROLL, overflow: 'hidden', display: 'block'}}>
			<span style={{visibility: 'hidden'}}>{char}</span>
			<span style={{position: 'absolute', left: 0, right: 0, top: 0, display: 'block', textAlign: 'center', translate: `0 ${-p * digits.length * ROLL}px`}}>
				{[...digits, char].map((c, i) => <span key={i} style={{display: 'block', height: ROLL, color: i === digits.length ? '#fff' : YELLOW}}>{c}</span>)}
			</span>
		</span>
	);
};

// 글자가 멈추는 동안 빛의 꼬리가 길게 남고, 끝나면 짧아짐
const TrailTitle = ({text}) => {
	const frame = useCurrentFrame();
	const distance = interpolate(frame, [0, 18, 44], [520, 520, 150], {...clamp, easing: Easing.out(Easing.cubic)});
	const intensity = interpolate(frame, [0, 18, 44], [4, 4, 2.4], clamp);
	return (
		<div style={{marginLeft: -160, width: 1920, height: 220}}>
			<HtmlInCanvas name="제목 빛 꼬리" width={1920} height={220} effects={[lightTrail({direction: 0, distance, intensity, decay: 0.95, samples: 64, color: YELLOW})]}>
				<div style={{width: 1920, height: 220, boxSizing: 'border-box', paddingLeft: 160, display: 'flex', alignItems: 'center', color: '#fff', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif', fontSize: 150, fontWeight: 900, lineHeight: `${ROLL}px`, whiteSpace: 'nowrap'}}>{[...text].map((char, i) => <CounterChar key={i} char={char} index={i} />)}</div>
			</HtmlInCanvas>
		</div>
	);
};

const Title = ({title, unit, period}) => {
	const line = useEnter(8);
	const b = useEnter(14);
	return (
		<Scene style={{padding: '0 160px', justifyContent: 'center'}}>
			<TrailTitle text={title} />
			<div style={{height: 12, width: 520 * line, background: YELLOW, marginTop: 30}} />
			<div style={{fontSize: 48, fontWeight: 700, color: MUTED, marginTop: 40, opacity: b}}>{period} | 단위: {unit}</div>
		</Scene>
	);
};

const Header = ({title, unit}) => {
	const p = useEnter(0);
	return (
		<Scene>
			<div style={{position: 'absolute', left: 160, right: 160, top: 84, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', opacity: p}}>
				<span style={{fontSize: 60, fontWeight: 900, letterSpacing: -2}}>{title}</span>
				<span style={{fontSize: 34, fontWeight: 700, color: MUTED}}>단위: {unit}</span>
			</div>
		</Scene>
	);
};

const LEFT = 160;
const PLOT_W = 1600;
const BASE_Y = 870;
const PLOT_H = 560;
const LINE_AT = 120; // 막대 장면 4초 뒤 선이 그려지기 시작

// 한쪽 이웃만 훨씬 높으면 선이 숫자를 지나가므로 반대쪽으로 비켜 줌
const labelShift = (bars, i, max) => {
	const rise = (j) => Math.max(0, (bars[j]?.value ?? 0) - bars[i].value) / max;
	const diff = rise(i - 1) - rise(i + 1);
	return Math.abs(diff) > 0.4 ? Math.sign(diff) * 44 : 0;
};

const Bar = ({bar, index, count, max, highlight, shift}) => {
	const frame = useCurrentFrame();
	const p = useEnter(4 + index * 6, 30);
	const step = PLOT_W / count;
	const x = LEFT + step * (index + 0.5);
	const w = step / 1.6;
	const h = (bar.value / max) * PLOT_H * p;
	const dim = interpolate(frame, [LINE_AT - 8, LINE_AT + 10], [0, 1], clamp);
	const color = monthColor(bar.label);
	const pop = spring({frame: frame - 16 - index * 6, fps: 30, config: {damping: 9}});
	return (
		<g>
			<rect x={x - w / 2} y={BASE_Y - h} width={w} height={h} rx={14} fill={color} opacity={1 - dim * 0.6} />
			<SeasonCharacter label={bar.label} x={x} y={BASE_Y - 10} size={pop} seed={index} />
			<text x={x + dim * shift} y={BASE_Y - h - 22 - dim * 26} textAnchor="middle" fontSize={56} fontWeight={900} fill={highlight ? YELLOW : '#fff'} opacity={Math.min(1, p * 4)}>{ko(bar.value * p)}</text>
			<text x={x} y={BASE_Y + 58} textAnchor="middle" fontSize={40} fontWeight={900} fill={color}>{bar.label}</text>
		</g>
	);
};

const BarsAndLine = ({bars, highlightLabel}) => {
	const frame = useCurrentFrame();
	const max = Math.max(...bars.map((b) => b.value));
	const step = PLOT_W / bars.length;
	const pts = bars.map((b, i) => [LEFT + step * (i + 0.5), BASE_Y - (b.value / max) * PLOT_H]);
	const progress = interpolate(frame, [LINE_AT, LINE_AT + 60], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const lengths = pts.map((p, i) => (i === 0 ? 0 : Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])));
	const total = lengths.reduce((a, b) => a + b, 0);
	let acc = 0;
	const at = lengths.map((l) => (acc += l) / total);
	return (
		<Scene>
			<svg width="1920" height="1080">
				<line x1={LEFT} x2={LEFT + PLOT_W} y1={BASE_Y} y2={BASE_Y} stroke="#5A6C8C" strokeWidth={3} />
				{bars.map((bar, i) => <Bar key={bar.label} bar={bar} index={i} count={bars.length} max={max} highlight={bar.label === highlightLabel} shift={labelShift(bars, i, max)} />)}
				{frame >= LINE_AT ? (
					<path d={pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ')} pathLength={1} fill="none" stroke="#fff" strokeWidth={9} strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - progress} />
				) : null}
				{pts.map((p, i) => {
					const r = interpolate(progress, [at[i] - 0.02, at[i] + 0.04], [0, 16], clamp);
					return frame >= LINE_AT ? <circle key={i} cx={p[0]} cy={p[1]} r={r} fill={bars[i].label === highlightLabel ? YELLOW : '#fff'} stroke={BG} strokeWidth={r / 4} /> : null;
				})}
			</svg>
		</Scene>
	);
};

const ROW = 122;
const Ranking = ({bars, highlightLabel}) => {
	const frame = useCurrentFrame();
	const enter = useEnter(0);
	const max = Math.max(...bars.map((b) => b.value));
	const order = [...bars].sort((a, b) => b.value - a.value).map((b) => b.label);
	// 1위부터 한 칸씩 끼워 넣고, 나머지는 아래로 밀려남
	const slots = [bars.map((b) => b.label)];
	order.forEach((label, rank) => {
		const next = slots[rank].filter((l) => l !== label);
		next.splice(rank, 0, label);
		slots.push(next);
	});
	const stage = (k) => interpolate(frame, [22 + k * 14, 36 + k * 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const rows = [...bars].sort((a, b) => order.indexOf(b.label) - order.indexOf(a.label));
	return (
		<Scene>
			<svg width="1920" height="1080" opacity={enter}>
				{rows.map((bar) => {
					const rank = order.indexOf(bar.label);
					const slot = order.reduce((acc, _, k) => acc + (slots[k + 1].indexOf(bar.label) - slots[k].indexOf(bar.label)) * stage(k), slots[0].indexOf(bar.label));
					const badge = interpolate(frame, [32 + rank * 14, 42 + rank * 14], [0, 1], clamp);
					const y = 250 + slot * ROW;
					const hot = bar.label === highlightLabel;
					const w = (bar.value / max) * 1130 * enter;
					return (
						<g key={bar.label} transform={`translate(0 ${y})`} fontWeight={900}>
							<g opacity={badge}>
								<text x={160} y={62} fontSize={44} fill={hot ? YELLOW : MUTED}>{rank + 1}위</text>
							</g>
							<rect x={290} y={-6} width={1470} height={100} fill={BG} />
							<text x={400} y={62} textAnchor="end" fontSize={48} fill={monthColor(bar.label)}>{bar.label}</text>
							<rect x={436} y={0} width={w} height={88} rx={12} fill={monthColor(bar.label)} />
							<SeasonCharacter label={bar.label} x={496} y={84} size={0.46 * enter} seed={rank} />
							<text x={436 + w + 26} y={64} fontSize={54} fill={hot ? YELLOW : '#fff'}>{ko(bar.value * enter)}</text>
						</g>
					);
				})}
			</svg>
		</Scene>
	);
};

const Callout = ({callout, takeaway}) => {
	const p = useEnter(0, 20);
	const q = useEnter(10, 18);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 60}}>
			<div style={{fontSize: 330, fontWeight: 900, letterSpacing: -14, lineHeight: 1.15, color: YELLOW, opacity: p, scale: String(0.8 + 0.2 * p), whiteSpace: 'nowrap'}}>{callout}</div>
			<div style={{fontSize: 60, fontWeight: 700, marginTop: 24, opacity: q}}>{takeaway}</div>
		</AbsoluteFill>
	);
};

export const DataChart = ({title, unit, period, bars, highlightLabel, callout, takeaway, source}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const opacity = interpolate(frame, [0, 6, durationInFrames - 8, durationInFrames - 1], [0, 1, 1, 0], clamp);
	return (
		<>
			<AbsoluteFill style={{backgroundColor: BG}}>
				<AbsoluteFill style={{opacity, color: '#fff', fontVariantNumeric: 'tabular-nums', fontFamily: '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}}>
					<Sequence name="1 제목" durationInFrames={60}><Title title={title} unit={unit} period={period} /></Sequence>
					<Sequence name="상단 제목" from={60} durationInFrames={360}><Header title={title} unit={unit} /></Sequence>
					<Sequence name="2 막대와 선" from={60} durationInFrames={240}><BarsAndLine bars={bars} highlightLabel={highlightLabel} /></Sequence>
					<Sequence name="3 순위" from={300} durationInFrames={120}><Ranking bars={bars} highlightLabel={highlightLabel} /></Sequence>
					<Sequence name="4 콜아웃" from={420} durationInFrames={60}><Callout callout={callout} takeaway={takeaway} /></Sequence>
					<div style={{position: 'absolute', left: 160, bottom: 58, fontSize: 32, fontWeight: 700, color: MUTED}}>출처: {source}</div>
				</AbsoluteFill>
			</AbsoluteFill>
			<CanvasImage
				durationInFrames={60}
				src={staticFile('스크린샷 2026-12-28 162954.png')}
				style={{
					position: 'absolute',
					translate: '1080px 610px',
					width: 760,
					height: 427
				}}
			/>
		</>
	);
};

const FadeIn = ({children}) => <AbsoluteFill style={{opacity: interpolate(useCurrentFrame(), [0, 14], [0, 1], clamp)}}>{children}</AbsoluteFill>;

// 우주 → 신림동 10초, 차트 16초, 비행 지도 순서
export const DataChartWithMap = (props) => (
	<AbsoluteFill style={{backgroundColor: BG}}>
		<Sequence name="우주에서 신림동까지" durationInFrames={EARTH_ZOOM_FRAMES}><EarthZoom /></Sequence>
		<Sequence name="차트" from={EARTH_ZOOM_FRAMES} durationInFrames={480}><DataChart {...props} /></Sequence>
		<Sequence name="비행 지도" from={EARTH_ZOOM_FRAMES + 474} durationInFrames={216}>
			<FadeIn>
				<MapFlyover name="서울 → 부산 비행" origin={[126.978, 37.5665]} originLabel="서울" destination={[129.0756, 35.1796]} destinationLabel="부산" routeColor="#FFD43B" lineWidth={12} plane />
			</FadeIn>
		</Sequence>
	</AbsoluteFill>
);
