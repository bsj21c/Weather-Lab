import { MapStory } from './map-story';
import React from 'react';
import {
	AbsoluteFill, Audio, Easing, Interactive, staticFile, Sequence, Track, interpolate, spring, useCurrentFrame, useVideoConfig,
	type CalculateMetadataFunction,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {ShaderTextReveal} from './shader-text-reveal.element.tsx';

const {fontFamily: noto, waitUntilDone} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});
const FONT = `${noto}, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
const CITY_HALL = {lat: 37.5663, lon: 126.9779, place: '서울시청'};
const YELLOW = '#FFD43B';
const LOOP = 630;

type Kind = 'clear' | 'clouds' | 'rain' | 'thunder' | 'snow' | 'mist';
type Day = {date: string; kind: Kind; max: number; min: number};
type Weather = {
	week: Day[] | null;
	place: string; fallback: boolean; kind: Kind; night: boolean; label: string;
	temp: number; feels: number; humidity: number; wind: number; time: string;
};
export type WeatherVideoProps = {
	/** 비워 두면 브라우저의 현재 위치를 사용 */
	lat: number | null;
	lon: number | null;
	weather: Weather | null;
	error: string | null;
};

/* ---------- 위치와 날씨 ---------- */

const locate = () => new Promise<{lat: number; lon: number} | null>((resolve) => {
	if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(null);
	const timer = setTimeout(() => resolve(null), 15000);
	const done = (v: {lat: number; lon: number} | null) => { clearTimeout(timer); resolve(v); };
	navigator.geolocation.getCurrentPosition(
		(p) => done({lat: p.coords.latitude, lon: p.coords.longitude}),
		() => done(null),
		{timeout: 10000, maximumAge: 600000},
	);
});

const describe = (id: number): [Kind, string] => {
	if (id < 300) return ['thunder', '천둥번개'];
	if (id < 400) return ['rain', '이슬비'];
	if (id === 511) return ['rain', '어는 비'];
	if (id < 600) return ['rain', id === 500 || id === 520 ? '약한 비' : id === 501 || id === 521 ? '비' : '강한 비'];
	if (id >= 611 && id <= 616) return ['snow', '진눈깨비'];
	if (id < 700) return ['snow', id === 600 || id === 620 ? '약한 눈' : id === 602 || id === 622 ? '많은 눈' : '눈'];
	if (id < 800) return ['mist', id === 701 || id === 741 ? '안개' : id === 721 ? '연무' : id === 711 ? '연기' : id === 771 || id === 781 ? '돌풍' : '먼지'];
	if (id === 800) return ['clear', '맑음'];
	return ['clouds', id === 801 ? '구름 조금' : id === 804 ? '흐림' : '구름 많음'];
};

/** Open-Meteo가 쓰는 WMO 날씨 번호 */
const wmoKind = (c: number): Kind => c >= 95 ? 'thunder' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 ? 'rain' : c >= 45 ? 'mist' : c >= 2 ? 'clouds' : 'clear';

const loadWeek = async (lat: number, lon: number): Promise<Day[]> => {
	const {daily: d} = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&past_days=7&forecast_days=1`);
	// 마지막 항목은 오늘이므로 제외하고 어제까지 7일만 사용
	const days = d.time.slice(0, 7).map((date: string, i: number) => ({
		date, kind: wmoKind(d.weather_code[i]), max: Math.round(d.temperature_2m_max[i]) || 0, min: Math.round(d.temperature_2m_min[i]) || 0,
	}));
	if (days.length !== 7 || d.temperature_2m_max.slice(0, 7).includes(null)) throw new Error('자료 부족');
	return days;
};

const getJson = async (url: string) => {
	const res = await fetch(url, {signal: AbortSignal.timeout(10000)});
	if (!res.ok) throw new Error(res.status === 401 ? 'API 키를 확인해 주세요' : `날씨 서버 응답 ${res.status}`);
	return res.json();
};

const loadWeather = async (lat: number | null, lon: number | null): Promise<Weather> => {
	const key = process.env.OPENWEATHER_API_KEY;
	if (!key) throw new Error('.env의 API 키를 찾지 못했어요');
	const here = lat !== null && lon !== null ? {lat, lon} : await locate();
	const spot = here ?? CITY_HALL;
	const q = `lat=${spot.lat}&lon=${spot.lon}&appid=${key}`;
	const [w, geo, week] = await Promise.all([
		getJson(`https://api.openweathermap.org/data/2.5/weather?${q}&units=metric`),
		here ? getJson(`https://api.openweathermap.org/geo/1.0/reverse?${q}&limit=1`).catch(() => []) : [],
		loadWeek(spot.lat, spot.lon).catch(() => null),
	]);
	const [kind, label] = describe(w.weather[0].id);
	const local = new Date((w.dt + w.timezone) * 1000);
	const h = local.getUTCHours();
	return {
		place: here ? geo[0]?.local_names?.ko ?? geo[0]?.name ?? w.name ?? '현재 위치' : CITY_HALL.place,
		week, fallback: !here, kind, label,
		night: String(w.weather[0].icon).endsWith('n'),
		temp: Math.round(w.main.temp) || 0, feels: Math.round(w.main.feels_like) || 0,
		humidity: w.main.humidity, wind: Math.round(w.wind.speed * 10) / 10,
		time: `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(local.getUTCMinutes()).padStart(2, '0')}`,
	};
};

const cache = new Map<string, {at: number; weather: Weather}>();
export const calculateWeather: CalculateMetadataFunction<WeatherVideoProps> = async ({props}) => {
	if (props.weather) return {props};
	const id = `${props.lat},${props.lon}`;
	const hit = cache.get(id);
	if (hit && Date.now() - hit.at < 600000) return {props: {...props, weather: hit.weather}};
	try {
		const weather = await loadWeather(props.lat, props.lon);
		if (!weather.fallback && weather.week) cache.set(id, {at: Date.now(), weather});
		return {props: {...props, weather, error: null}};
	} catch (e) {
		// 주소에 키가 들어 있으므로 네트워크 오류 원문은 표시하지 않음
		const m = e instanceof Error && /API 키|날씨 서버/.test(e.message) ? e.message : '인터넷 연결을 확인해 주세요';
		return {props: {...props, weather: null, error: m}};
	}
};

/* ---------- 문구에 넣을 날씨 값 ---------- */

type Info = {kind: Kind; night: boolean; week: Day[] | null; values: Record<string, string>};
const InfoContext = React.createContext<Info>({kind: 'clear', night: false, week: null, values: {}});
const useInfo = () => React.useContext(InfoContext);

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const dow = (d: Day) => DOW[new Date(`${d.date}T00:00:00Z`).getUTCDay()];
const short = (d: Day) => d.date.slice(5).split('-').map(Number).join('.');

/** 문구 속 {지역}, {기온} 같은 자리에 실제 날씨 값을 넣음 */
const fill = (text: string, values: Record<string, string>) => text.replace(/\{([^{}]+)\}/g, (all, key) => values[key.trim()] ?? all);

const str = (description: string) => ({type: 'string', default: '', description} as const);
const num = (description: string, value: number, min: number, max: number, step = 1) => ({type: 'number', default: value, min, max, step, description, hiddenFromList: false} as const);
const kindText = {
	clear: str('맑을 때 문구'), clouds: str('구름 낄 때 문구'), rain: str('비 올 때 문구'),
	thunder: str('천둥 칠 때 문구'), snow: str('눈 올 때 문구'), mist: str('안개 낄 때 문구'),
} as const;
type KindText = Record<Kind, string>;
type Styled = {style?: React.CSSProperties};

/* ---------- 하늘 ---------- */

const mod = (a: number, b: number) => ((a % b) + b) % b;
const LAYER: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, overflow: 'hidden'};
const colors = (description: string) => ({type: 'array', item: {type: 'color'}, default: ['#1f7fe0', '#cdeeff'], minLength: 3, maxLength: 3, newItemDefault: '#ffffff', description} as const);

const SkyColorInner: React.FC<Styled & Record<Kind | 'nightSky', readonly string[]>> = ({style, nightSky, ...sky}) => {
	const {kind, night} = useInfo();
	const [a, b, c] = night ? nightSky : sky[kind];
	return <div style={{...LAYER, background: `linear-gradient(${a}, ${b} 55%, ${c})`, ...style}} />;
};
const SkyColor = Interactive.create({
	Component: SkyColorInner, componentName: '<SkyColor>',
	schema: {
		clear: colors('맑은 하늘색'), clouds: colors('구름 낀 하늘색'), rain: colors('비 오는 하늘색'), thunder: colors('천둥 하늘색'),
		snow: colors('눈 오는 하늘색'), mist: colors('안개 하늘색'), nightSky: colors('밤하늘색'),
	},
});

const SkyLightInner: React.FC<Styled & {color: string}> = ({style, color}) => {
	const p = useCurrentFrame() / LOOP;
	const {kind, night} = useInfo();
	if (night) return <div style={{...LAYER, ...style}}><svg viewBox="0 0 1080 1920" width="1080" height="1920">
		{Array.from({length: 70}, (_, i) => (
			<circle key={i} cx={(i * 397) % 1080} cy={(i * 283) % 1500} r={1.5 + (i % 4)} fill={color}
				opacity={(0.55 + 0.35 * Math.sin(2 * Math.PI * (p * (3 + (i % 4)) + i / 7))) * (kind === 'clear' ? 1 : 0.35)} />
		))}
	</svg></div>;
	if (kind !== 'clear') return null;
	return <div style={{position: 'absolute', left: 630, top: -200, width: 660, height: 660, ...style}}><svg viewBox="0 0 660 660" width="660" height="660">
		<circle cx="330" cy="330" r="330" fill={color} opacity=".22" /><circle cx="330" cy="330" r="210" fill={color} opacity=".35" />
	</svg></div>;
};
const SkyLight = Interactive.create({
	Component: SkyLightInner, componentName: '<SkyLight>',
	schema: {color: {type: 'color', default: '#ffffff', description: '빛 색'}},
});

const Puff: React.FC<{x: number; y: number; s: number; o: number; color: string}> = ({x, y, s, o, color}) => (
	<g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill={color}>
		<circle cx="70" cy="70" r="50" /><circle cx="140" cy="48" r="68" /><circle cx="215" cy="72" r="48" />
		<rect x="25" y="68" width="236" height="54" rx="27" />
	</g>
);
const CloudsInner: React.FC<Styled & {color: string; amount: number; size: number}> = ({style, color, amount, size}) => {
	const p = useCurrentFrame() / LOOP;
	const {kind, night} = useInfo();
	const o = kind === 'clear' ? (night ? 0.16 : 0.75) : night ? 0.25 : 0.6;
	return <div style={{...LAYER, ...style}}><svg viewBox="0 0 1080 1920" width="1080" height="1920">
		{Array.from({length: Math.round((kind === 'clear' ? 4 : 9) * amount)}, (_, i) => (
			<Puff key={i} color={color} x={mod(i * 463 + p * 1500, 1500) - 380} y={60 + ((i * 617) % 1700)} s={(0.8 + (i % 3) * 0.4) * size} o={o * (0.6 + (i % 3) * 0.2)} />
		))}
	</svg></div>;
};
const Clouds = Interactive.create({
	Component: CloudsInner, componentName: '<Clouds>',
	schema: {color: {type: 'color', default: '#ffffff', description: '구름 색'}, amount: num('구름 양', 1, 0, 3, 0.1), size: num('구름 크기', 1, 0.3, 2, 0.1)},
});

const FallingInner: React.FC<Styled & {amount: number}> = ({style, amount}) => {
	const f = useCurrentFrame();
	const p = f / LOOP;
	const {kind} = useInfo();
	if (kind === 'clear' || kind === 'clouds') return null;
	const n = Math.round(90 * amount);
	return (
		<div style={{...LAYER, ...style}}>
			<svg viewBox="0 0 1080 1920" width="1080" height="1920">
				{(kind === 'rain' || kind === 'thunder') && Array.from({length: n}, (_, i) => {
					const y = mod(i * 271 + p * 2100 * (9 + (i % 4)), 2100) - 100;
					const x = mod(i * 131, 1160) - y * 0.06 + 40;
					return <line key={i} x1={x} y1={y} x2={x - 4} y2={y + 60} stroke="#d8edff" strokeWidth="4" strokeLinecap="round" opacity={0.3 + (i % 3) * 0.12} />;
				})}
				{kind === 'snow' && Array.from({length: n}, (_, i) => (
					<circle key={i} cx={((i * 173) % 1080) + 30 * Math.sin(2 * Math.PI * (p * 3 + i / 9))} cy={mod(i * 211 + p * 2000 * (1 + (i % 3)), 2000) - 40} r={5 + (i % 5) * 2} fill="#fff" opacity=".85" />
				))}
				{kind === 'mist' && Array.from({length: 7}, (_, i) => (
					<rect key={i} x={-300 + 160 * Math.sin(2 * Math.PI * (p + i / 5))} y={120 + i * 260} width="1700" height="90" rx="45" fill="#fff" opacity={Math.min(1, 0.22 * amount)} />
				))}
			</svg>
			{kind === 'thunder' && <AbsoluteFill style={{background: '#fff', opacity: interpolate(f % 150, [70, 74, 84], [0, 0.28, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />}
		</div>
	);
};
const Falling = Interactive.create({
	Component: FallingInner, componentName: '<Falling>',
	schema: {amount: num('비·눈·안개 양', 1, 0, 3, 0.1)},
});

/* ---------- 캐릭터 ---------- */

const Face: React.FC<{x?: number; y?: number; c?: string}> = ({x = 150, y = 150, c = '#3b2b2b'}) => {
	const blink = useCurrentFrame() % 90 > 85 ? 0.12 : 1;
	return <g transform={`translate(${x} ${y})`}>
		{[-34, 34].map((d) => <g key={d}>
			<ellipse cx={d} cy="0" rx="10" ry={14 * blink} fill={c} />
			{blink === 1 && <circle cx={d + 3} cy="-5" r="4" fill="#fff" />}
			<ellipse cx={d * 1.65} cy="22" rx="13" ry="8" fill="#ff8fa3" opacity=".75" />
		</g>)}
		<path d="M-14 16Q0 34 14 16" fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" />
	</g>;
};

const CLOUD_BODY = 'M75 225a52 52 0 0 1-8-103a62 62 0 0 1 105-42a56 56 0 0 1 77 48a49 49 0 0 1-9 97Z';
const Feet: React.FC<{c: string; y: number}> = ({c, y}) => {
	const s = 7 * Math.sin((2 * Math.PI * useCurrentFrame()) / 30);
	return <><ellipse cx="120" cy={y + s} rx="21" ry="13" fill={c} /><ellipse cx="180" cy={y - s} rx="21" ry="13" fill={c} /></>;
};

const Character: React.FC<{kind: Kind; night: boolean}> = ({kind, night}) => {
	const f = useCurrentFrame();
	const wave = 14 * Math.sin((2 * Math.PI * f) / 30);
	if (kind === 'clear' && night) return <>
		<path d="M190 40a112 112 0 1 0 72 170a98 98 0 0 1-72-170Z" fill="#ffe27a" stroke="#f2bd3d" strokeWidth="6" strokeLinejoin="round" />
		<Face x={122} y={158} />
		<path d="M236 66l9 20 22 3-16 15 4 22-19-11-20 11 4-22-16-15 22-3Z" fill="#fff3b8" transform={`rotate(${wave} 236 96)`} />
	</>;
	if (kind === 'clear') return <>
		<g transform={`rotate(${(f / LOOP) * 360} 150 150)`}>
			{Array.from({length: 12}, (_, i) => <rect key={i} x="138" y="8" width="24" height="46" rx="12" fill="#ffb52e" transform={`rotate(${i * 30} 150 150)`} />)}
		</g>
		<circle cx="150" cy="150" r="88" fill="#ffd84d" stroke="#ffb52e" strokeWidth="6" /><Face />
	</>;
	if (kind === 'rain') return <>
		<Feet c="#4b9b4a" y={284} />
		<ellipse cx="150" cy="218" rx="72" ry="64" fill="#74c365" /><ellipse cx="150" cy="238" rx="44" ry="38" fill="#d9f2c4" />
		<circle cx="114" cy="128" r="28" fill="#74c365" /><circle cx="186" cy="128" r="28" fill="#74c365" /><ellipse cx="150" cy="166" rx="84" ry="54" fill="#74c365" />
		<Face y={158} />
		<g transform={`rotate(${wave / 3} 232 200)`}>
			<path d="M232 60V218q0 18-16 18" fill="none" stroke="#7a4b2a" strokeWidth="8" strokeLinecap="round" />
			<path d="M92 88Q150-22 232 14Q290 38 292 98Q262 78 238 96Q212 72 188 92Q160 68 140 90Q114 70 92 88Z" fill="#ff6b6b" stroke="#d94848" strokeWidth="5" strokeLinejoin="round" />
		</g>
		<circle cx="224" cy="206" r="16" fill="#74c365" />
	</>;
	if (kind === 'snow') return <>
		<path d={`M82 190L${34 + wave / 2} ${150 - wave}M218 190L${266 - wave / 2} ${150 + wave}`} stroke="#7a4b2a" strokeWidth="9" strokeLinecap="round" />
		<circle cx="150" cy="218" r="74" fill="#fff" stroke="#bcd3ea" strokeWidth="5" /><circle cx="150" cy="116" r="62" fill="#fff" stroke="#bcd3ea" strokeWidth="5" />
		<Face y={112} />
		<path d="M96 158Q150 188 204 158L208 178Q150 208 92 178Z" fill="#ff6b6b" /><rect x="184" y="172" width="26" height="58" rx="8" fill="#e65353" />
		<path d="M100 72Q106 14 150 14T200 72Z" fill="#4d7fd6" /><rect x="92" y="62" width="116" height="22" rx="11" fill="#fff3cf" /><circle cx="150" cy="14" r="14" fill="#fff3cf" />
		<circle cx="150" cy="222" r="7" fill="#3b2b2b" /><circle cx="150" cy="252" r="7" fill="#3b2b2b" />
	</>;
	if (kind === 'mist') return <>
		<Feet c="#59636e" y={262} />
		<path d={CLOUD_BODY} fill="#f7f3ea" stroke="#d3cbbb" strokeWidth="6" />
		<ellipse cx="150" cy="166" rx="70" ry="52" fill="#6b7682" /><Face y={156} c="#fff" />
		<ellipse cx="78" cy="150" rx="26" ry="13" fill="#59636e" transform={`rotate(${20 + wave} 78 150)`} /><ellipse cx="222" cy="150" rx="26" ry="13" fill="#59636e" transform={`rotate(${-20 - wave} 222 150)`} />
	</>;
	const storm = kind === 'thunder';
	return <>
		{storm ? <path d="M160 214L122 262H150L136 298L188 246H158L176 214Z" fill={YELLOW} stroke="#e0a800" strokeWidth="4" strokeLinejoin="round" transform={`translate(0 ${wave / 3})`} /> : <Feet c="#9db8d3" y={236} />}
		<path d={CLOUD_BODY} fill={storm ? '#a9add0' : '#fff'} stroke={storm ? '#7f84b0' : '#b4cce3'} strokeWidth="6" />
		<Face y={158} />
	</>;
};

/** 카드 위쪽과 아래쪽을 도는 닫힌 경로. 카드와 겹칠 때는 유리 뒤로 지나감 */
const WandererInner: React.FC<Styled & {size: number; rangeX: number; rangeY: number}> = ({style, size, rangeX, rangeY}) => {
	const {kind, night} = useInfo();
	const a = (2 * Math.PI * useCurrentFrame()) / LOOP - 0.5;
	const x = 540 + rangeX * Math.sin(a);
	const y = 1115 - rangeY * (Math.tanh(2.2 * Math.cos(a)) / Math.tanh(2.2)) + 12 * Math.sin(a * 10);
	return (
		<div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, ...style}}>
			<svg viewBox="0 0 300 300" width={size} height={size} style={{display: 'block', overflow: 'visible', rotate: `${6 * Math.sin(a * 5)}deg`, filter: 'drop-shadow(0 14px 18px rgba(10,30,70,.28))'}}><Character kind={kind} night={night} /></svg>
		</div>
	);
};
const Wanderer = Interactive.create({
	Component: WandererInner, componentName: '<Wanderer>',
	schema: {size: num('캐릭터 크기', 280, 80, 700, 10), rangeX: num('좌우 이동 폭', 345, 0, 540, 5), rangeY: num('위아래 이동 폭', 530, 0, 900, 5)},
});

/* ---------- 글자 ---------- */

const shadow = '0 4px 18px rgba(8,24,60,.5)';

const TextInner: React.FC<Styled & {text: string}> = ({style, text}) => <div style={style}>{fill(text, useInfo().values)}</div>;
/** 날씨 값이 들어가는 글자 */
const Text = Interactive.create({
	Component: TextInner, componentName: '<Text>',
	schema: {text: str('문구'), ...Interactive.textSchema},
});

type ShaderLook = Styled & {delay: number; duration: number; intensity: number};
const shaderLook = {
	delay: num('나타나기 시작(프레임)', 0, 0, 120), duration: num('나타나는 시간(프레임)', 40, 5, 150),
	intensity: num('셰이더 세기', 1, 0, 1, 0.05), ...Interactive.textSchema,
} as const;
const ShaderTextInner: React.FC<ShaderLook & {text: string}> = ({text, ...look}) => (
	<ShaderTextReveal text={fill(text, useInfo().values)} fontFamily={FONT} waitForFont={waitUntilDone} {...look} />
);
/** 셰이더 무늬로 나타나는 글자 */
const ShaderText = Interactive.create({
	Component: ShaderTextInner, componentName: '<ShaderText>',
	schema: {text: str('문구'), ...shaderLook},
});
const ShaderKindInner: React.FC<ShaderLook & KindText> = ({clear, clouds, rain, thunder, snow, mist, ...look}) => (
	<ShaderTextInner text={{clear, clouds, rain, thunder, snow, mist}[useInfo().kind]} {...look} />
);
/** 셰이더 무늬로 나타나고, 날씨에 따라 바뀌는 글자 */
const ShaderWeatherText = Interactive.create({
	Component: ShaderKindInner, componentName: '<ShaderWeatherText>',
	schema: {...kindText, ...shaderLook},
});

type CaptionLook = Styled & {seconds: number; highlight: string; highlightText: string};
const CaptionBox: React.FC<CaptionLook & {text: string}> = ({text, seconds, highlight, highlightText, style}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const words = fill(text, useInfo().values).split(' ').filter(Boolean);
	const step = (seconds * fps) / Math.max(1, words.length);
	const now = Math.min(words.length - 1, Math.floor(f / step));
	return (
		<div style={{position: 'absolute', left: 0, right: 0, margin: '0 auto', width: 'max-content', maxWidth: 960, boxSizing: 'border-box', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 4px', padding: '10px 16px', lineHeight: 1.25, ...style}}>
			{words.map((word, i) => {
				const on = i === now;
				const pop = spring({frame: f - i * step, fps, config: {damping: 12}});
				return <span key={i} style={{borderRadius: 14, padding: '2px 14px', color: on ? highlightText : undefined, background: on ? highlight : 'transparent', scale: on ? 0.92 + 0.12 * pop : 1, textShadow: on ? 'none' : shadow}}>{word}</span>;
			})}
		</div>
	);
};
const captionLook = {
	seconds: num('강조가 끝나는 시간(초)', 3, 0.5, 10, 0.1),
	highlight: {type: 'color', default: '#FFD43B', description: '강조 상자 색'},
	highlightText: {type: 'color', default: '#0E1A2B', description: '강조 글자 색'},
	...Interactive.textSchema, ...Interactive.backgroundSchema, ...Interactive.borderRadiusSchema,
} as const;
const Caption = Interactive.create({
	Component: CaptionBox, componentName: '<Caption>',
	schema: {text: str('자막 문구'), ...captionLook},
});
const KindCaptionInner: React.FC<CaptionLook & KindText> = ({clear, clouds, rain, thunder, snow, mist, ...look}) => (
	<CaptionBox text={{clear, clouds, rain, thunder, snow, mist}[useInfo().kind]} {...look} />
);
/** 날씨에 따라 바뀌는 자막 */
const WeatherCaption = Interactive.create({
	Component: KindCaptionInner, componentName: '<WeatherCaption>',
	schema: {...kindText, ...captionLook},
});

/* ---------- 유리 카드 부품 ---------- */

const Shine: React.FC = () => {
	const left = interpolate(useCurrentFrame(), [30, 75], [-500, 1200], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return <div style={{position: 'absolute', top: -100, left, width: 130, height: 760, rotate: '18deg', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.28), transparent)'}} />;
};

type DayProps = Styled & {index: number; iconSize: number; barWidth: number; warmColor: string; coldColor: string};
const DayInner: React.FC<DayProps> = ({index, iconSize, barWidth, warmColor, coldColor, style}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {week} = useInfo();
	if (!week) return null;
	const d = week[index];
	const hi = Math.max(...week.map((v) => v.max));
	const lo = Math.min(...week.map((v) => v.min));
	const px = (t: number) => 120 * ((t - lo) / Math.max(1, hi - lo));
	const s = spring({frame: f - 6 - index * 4, fps, config: {damping: 14}});
	return (
		<div style={{flex: 1, textAlign: 'center', ...style}}>
			<div style={{fontSize: 34, fontWeight: 900, lineHeight: 1.2}}>{dow(d)}</div>
			<div style={{fontSize: 25, fontWeight: 700, lineHeight: 1.2}}>{short(d)}</div>
			<div style={{height: 118, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<svg viewBox="0 0 300 300" width={iconSize} height={iconSize} style={{flex: 'none', overflow: 'visible', scale: s}}><Character kind={d.kind} night={false} /></svg>
			</div>
			<div style={{position: 'relative', height: 210}}>
				<div style={{position: 'absolute', left: 0, right: 0, bottom: 45 + px(d.max), fontSize: 32, fontWeight: 900, lineHeight: '40px'}}>{d.max}°</div>
				<div style={{position: 'absolute', left: '50%', marginLeft: -barWidth / 2, width: barWidth, bottom: 43 + px(d.min), height: Math.max(18, px(d.max) - px(d.min)) * s, borderRadius: 9, background: `linear-gradient(${warmColor}, ${coldColor})`}} />
				<div style={{position: 'absolute', left: 0, right: 0, bottom: px(d.min), fontSize: 32, fontWeight: 700, lineHeight: '40px', color: '#d6ecff'}}>{d.min}°</div>
			</div>
		</div>
	);
};
const DayColumn = Interactive.create({
	Component: DayInner, componentName: '<DayColumn>',
	schema: {
		iconSize: num('캐릭터 크기', 92, 30, 180, 2), barWidth: num('막대 두께', 18, 4, 60),
		warmColor: {type: 'color', default: '#FFD43B', description: '막대 위쪽 색'}, coldColor: {type: 'color', default: '#7cc8ff', description: '막대 아래쪽 색'},
	},
});

/* ---------- 장면: 아래 객체는 Studio에서 선택해 수정할 수 있음 ---------- */

const NowScene: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<div style={{display: frame >= 249 && frame < 549 ? 'none' : 'contents'}}>
			<ShaderText name="현재 제목 위" delay={0} duration={40} intensity={1} text="지금 {지역}" style={{position: 'absolute', top: 222, left: 72, width: 936, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.22, fontSize: 60, fontWeight: 900, color: '#ffffff', textShadow: '0 4px 18px rgba(8,24,60,.5)', opacity: interpolate(frame, [243, 249, 549, 555], [1, 0, 0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
			<ShaderWeatherText name="현재 제목" delay={15} duration={50} intensity={1} clear="하늘이 맑아요" clouds="구름이 떠 있어요" rain="비가 내려요" thunder="천둥이 쳐요" snow="눈이 내려요" mist="시야가 흐려요" style={{position: 'absolute', top: 295, left: 72, width: 936, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.22, fontSize: 104, fontWeight: 900, letterSpacing: -4, color: '#FFD43B', textShadow: '0 4px 18px rgba(8,24,60,.5)', opacity: interpolate(frame, [243, 249, 549, 555], [1, 0, 0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
			<Interactive.Div name="현재 날씨 카드" style={{position: 'absolute', left: 84, top: 735, width: 912, height: 510, borderRadius: 56, overflow: 'hidden', color: '#ffffff', padding: '44px 54px', boxSizing: 'border-box', background: 'linear-gradient(135deg, rgba(255,255,255,.30), rgba(255,255,255,.10)), rgba(20,50,100,.26)', backdropFilter: 'blur(14px) saturate(1.3)', border: '2px solid rgba(255,255,255,.6)', boxShadow: '0 30px 70px rgba(10,30,80,.28)', opacity: interpolate(frame, [243, 249, 549, 555], [1, 0, 0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), scale: interpolate(frame, [0, 30], [0.96, 1], {easing: Easing.spring({damping: 16}), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
				<Shine />
				<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
					<Text name="지역" text="{지역}" style={{fontSize: 46, fontWeight: 900, color: '#ffffff', textShadow: '0 4px 18px rgba(8,24,60,.5)'}} />
					<Text name="기준 시각" text="{시각} 기준" style={{fontSize: 32, fontWeight: 700, color: '#ffffff', textShadow: '0 4px 18px rgba(8,24,60,.5)'}} />
				</div>
				<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 210}}>
					<Text name="기온" text="{기온}°" style={{fontSize: 184, fontWeight: 900, letterSpacing: -8, lineHeight: 1, whiteSpace: 'nowrap', color: '#ffffff', textShadow: '0 4px 18px rgba(8,24,60,.5)'}} />
					<Text name="날씨 상태" text="{날씨}" style={{fontSize: 66, fontWeight: 900, whiteSpace: 'nowrap', color: '#ffffff', textShadow: '0 4px 18px rgba(8,24,60,.5)'}} />
				</div>
				<div style={{display: 'flex', gap: 18, marginTop: 14}}>
					<Interactive.Div name="체감 상자" style={{flex: 1, backgroundColor: 'rgba(12,36,80,.34)', borderRadius: 28, padding: '12px 0 16px', textAlign: 'center'}}>
						<Text name="체감 이름" text="체감" style={{fontSize: 28, fontWeight: 700, color: '#ffffff'}} />
						<Text name="체감 값" text="{체감}°" style={{fontSize: 44, fontWeight: 900, lineHeight: 1.2, color: '#ffffff'}} />
					</Interactive.Div>
					<Interactive.Div name="습도 상자" style={{flex: 1, backgroundColor: 'rgba(12,36,80,.34)', borderRadius: 28, padding: '12px 0 16px', textAlign: 'center'}}>
						<Text name="습도 이름" text="습도" style={{fontSize: 28, fontWeight: 700, color: '#ffffff'}} />
						<Text name="습도 값" text="{습도}%" style={{fontSize: 44, fontWeight: 900, lineHeight: 1.2, color: '#ffffff'}} />
					</Interactive.Div>
					<Interactive.Div name="바람 상자" style={{flex: 1, backgroundColor: 'rgba(12,36,80,.34)', borderRadius: 28, padding: '12px 0 16px', textAlign: 'center'}}>
						<Text name="바람 이름" text="바람" style={{fontSize: 28, fontWeight: 700, color: '#ffffff'}} />
						<Text name="바람 값" text="{바람}m/s" style={{fontSize: 44, fontWeight: 900, lineHeight: 1.2, color: '#ffffff'}} />
					</Interactive.Div>
				</div>
			</Interactive.Div>
		</div>
	);
};

const WeekScene: React.FC = () => {
	const frame = useCurrentFrame();
	const {week} = useInfo();
	return (
		<>
			<Text name="1주일 제목 위" text="{지역}" style={{position: 'absolute', top: 222, left: 72, width: 936, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.22, fontSize: 60, fontWeight: 900, color: '#ffffff', textShadow: '0 4px 18px rgba(8,24,60,.5)', opacity: interpolate(frame, [6, 12, 300, 306], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
			<Text name="1주일 제목" text="지난 1주일 날씨" style={{position: 'absolute', top: 295, left: 72, width: 936, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.22, fontSize: 104, fontWeight: 900, letterSpacing: -4, color: '#FFD43B', textShadow: '0 4px 18px rgba(8,24,60,.5)', opacity: interpolate(frame, [6, 12, 300, 306], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
			<Interactive.Div name="1주일 카드" style={{position: 'absolute', left: 60, top: 715, width: 960, height: 560, borderRadius: 56, color: '#ffffff', padding: '34px 32px', boxSizing: 'border-box', background: 'linear-gradient(135deg, rgba(255,255,255,.30), rgba(255,255,255,.10)), rgba(20,50,100,.34)', backdropFilter: 'blur(14px) saturate(1.3)', border: '2px solid rgba(255,255,255,.6)', boxShadow: '0 30px 70px rgba(10,30,80,.28)', textShadow: '0 4px 18px rgba(8,24,60,.5)', opacity: interpolate(frame, [6, 12, 300, 306], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
				{week ? <>
					<Text name="기간" text="{시작일} ~ {종료일}" style={{fontSize: 40, fontWeight: 900, padding: '0 16px', color: '#ffffff'}} />
					<div style={{display: 'flex', marginTop: 14}}>
						<DayColumn name="첫째 날" index={0} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
						<DayColumn name="둘째 날" index={1} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
						<DayColumn name="셋째 날" index={2} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
						<DayColumn name="넷째 날" index={3} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
						<DayColumn name="다섯째 날" index={4} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
						<DayColumn name="여섯째 날" index={5} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
						<DayColumn name="일곱째 날" index={6} iconSize={92} barWidth={18} warmColor="#FFD43B" coldColor="#7cc8ff" />
					</div>
				</> : <Text name="자료 없음 안내" text="지난 1주일 자료를 불러오지 못했어요" style={{marginTop: 210, textAlign: 'center', fontSize: 44, fontWeight: 900, color: '#ffffff'}} />}
			</Interactive.Div>
		</>
	);
};

export const WeatherVideo: React.FC<WeatherVideoProps> = ({weather: w, error}) => {
	if (!w) return (
		<AbsoluteFill style={{background: 'linear-gradient(#4f7fae, #8fb4d3 55%, #d9e6ef)', fontFamily: FONT, color: '#fff', alignItems: 'center', justifyContent: 'center', textAlign: 'center', textShadow: shadow}}>
			<div style={{fontSize: 68, fontWeight: 900}}>날씨를 불러오지 못했어요</div>
			<div style={{fontSize: 42, fontWeight: 700, marginTop: 24}}>{error}</div>
		</AbsoluteFill>
	);
	const values: Record<string, string> = {
		지역: w.place, 시각: w.time, 날씨: w.label, 기온: `${w.temp}`, 체감: `${w.feels}`, 습도: `${w.humidity}`, 바람: `${w.wind}`,
	};
	if (w.week) {
		const warm = w.week.reduce((a, b) => (b.max > a.max ? b : a));
		const cold = w.week.reduce((a, b) => (b.min < a.min ? b : a));
		Object.assign(values, {시작일: short(w.week[0]), 종료일: short(w.week[6]), 최고요일: dow(warm), 최고기온: `${warm.max}`, 최저요일: dow(cold), 최저기온: `${cold.min}`});
	}
	return (
		<>
			<InfoContext.Provider value={{kind: w.kind, night: w.night, week: w.week, values}}>
				<AbsoluteFill style={{fontFamily: FONT, wordBreak: 'keep-all'}}>
					<SkyColor name="하늘색" clear={['#1f7fe0', '#5db4f5', '#cdeeff']} clouds={['#4f7fae', '#8fb4d3', '#d9e6ef']} rain={['#2c4464', '#4f708f', '#8ba6ba']} thunder={['#1c2040', '#3b3f69', '#6d7096']} snow={['#5479a8', '#93b4d6', '#e6f0fa']} mist={['#64798a', '#9aabb6', '#d3dbdf']} nightSky={['#0a1336', '#1d2f66', '#4a5f9c']} />
					<SkyLight name="햇빛·별" color="#ffffff" />
					<Clouds name="구름" color="#ffffff" amount={1} size={1} />
					<Falling name="비·눈·안개" amount={1} />
					<Wanderer name="날씨 캐릭터" size={280} rangeX={345} rangeY={530} />
					<NowScene />
					<Sequence name="지난 1주일" from={243} durationInFrames={306}><WeekScene /></Sequence>
					<Track name="자막">
						<Caption name="요약 자막 1" from={0} durationInFrames={67} seconds={2} highlight="#FFD43B" highlightText="#0E1A2B" text="지금 서울은 맑고," style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 2" from={67} durationInFrames={45} seconds={1.3} highlight="#FFD43B" highlightText="#0E1A2B" text="기온은 1도예요" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 3" from={112} durationInFrames={78} seconds={2.3} highlight="#FFD43B" highlightText="#0E1A2B" text="체감 온도는 영하 2도로," style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 4" from={190} durationInFrames={53} seconds={1.5} highlight="#FFD43B" highlightText="#0E1A2B" text="조금 더 춥게 느껴져요" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 5" from={250} durationInFrames={68} seconds={2.3} highlight="#FFD43B" highlightText="#0E1A2B" text="지난주에는 수요일이 9도로" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 6" from={318} durationInFrames={46} seconds={1.3} highlight="#FFD43B" highlightText="#0E1A2B" text="가장 포근했어요" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 7" from={364} durationInFrames={36} seconds={1} highlight="#FFD43B" highlightText="#0E1A2B" text="토요일에는" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 8" from={400} durationInFrames={71} seconds={1.8} highlight="#FFD43B" highlightText="#0E1A2B" text="영하 14도까지 떨어졌고," style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 9" from={471} durationInFrames={41} seconds={1.4} highlight="#FFD43B" highlightText="#0E1A2B" text="일요일과 월요일에는" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 10" from={512} durationInFrames={34} seconds={1} highlight="#FFD43B" highlightText="#0E1A2B" text="눈이 내렸어요" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
						<Caption name="요약 자막 11" from={553} durationInFrames={77} seconds={1.7} highlight="#FFD43B" highlightText="#0E1A2B" text="따뜻하게 입고 나가세요" style={{top: 1300, fontSize: 64, fontWeight: 900, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 32}} />
					</Track>
					{/* 소희 요약 음성: 저장된 날씨(weather-voice.data.json) 값을 읽은 녹음 */}
					<Sequence layout="none" name={"소희 요약 음성"}>
						<Precomposition2 />
					</Sequence>
					<Interactive.Div name="자료 출처" style={{position: 'absolute', top: 1436, left: 0, right: 0, margin: '0 auto', width: 'max-content', fontSize: 26, fontWeight: 700, color: '#ffffff', backgroundColor: 'rgba(14,34,72,.45)', borderRadius: 16, padding: '4px 16px'}}>날씨 자료: OpenWeather · Open-Meteo</Interactive.Div>
				</AbsoluteFill>
			</InfoContext.Provider>
			<Sequence
				name="MapStory"
				width={1920}
				height={1080}
				durationInFrames={140}
				style={{
					position: 'absolute',
					scale: 0.399,
					translate: '-577px 1164.5px'
				}}
			>
				<MapStory
					map="map.png"
					mapSize={{width: 3840, height: 2160}}
					start="강남역"
					end="한강공원"
					distance={4.2}
					duration={52}
					credit="© OpenStreetMap contributors"
				/>
			</Sequence>
			<Sequence
				name="MapStory-copy"
				width={1920}
				height={1080}
				durationInFrames={140}
				style={{
					position: 'absolute',
					scale: 0.399,
					translate: '-577px 1164.5px'
				}}
				from={140}
			>
				<MapStory
					map="map.png"
					mapSize={{width: 3840, height: 2160}}
					start="강남역"
					end="한강공원"
					distance={4.2}
					duration={52}
					credit="© OpenStreetMap contributors"
				/>
			</Sequence>
		</>
	);
};

export function Precomposition2() {
	return (
		<>
			<Track name="소희 요약 음성">
				<Sequence name="요약 지금 날씨" layout="none" from={4} durationInFrames={107}><Audio src={staticFile('weather-summary/1.wav')} /></Sequence>
				<Sequence name="요약 체감 온도" layout="none" from={114} durationInFrames={127}><Audio src={staticFile('weather-summary/2.wav')} /></Sequence>
				<Sequence name="요약 포근한 날" layout="none" from={252} durationInFrames={112}><Audio src={staticFile('weather-summary/3.wav')} /></Sequence>
				<Sequence name="요약 추운 날과 눈" layout="none" from={366} durationInFrames={177}><Audio src={staticFile('weather-summary/4.wav')} /></Sequence>
				<Sequence name="요약 마무리" layout="none" from={555} durationInFrames={75}><Audio src={staticFile('weather-summary/5.wav')} /></Sequence>
			</Track>
		</>
	);
}
