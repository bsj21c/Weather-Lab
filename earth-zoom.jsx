import React, {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useDelayRender} from 'remotion';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import data from './earth-zoom.data.json';

export const EARTH_ZOOM_FRAMES = 300;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const YELLOW = '#FFD43B';
const FONT = '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

// 도착 프레임(at)부터 출발 프레임(leave)까지 천천히 머물고, 그 사이는 빠르게 접근
const STOPS = [
	{name: '지구', at: 0, leave: 52, center: [-15, 18], zoom: [0.7, 1.35]},
	{name: '아시아', at: 98, leave: 112, center: [100, 32], zoom: [2.5, 2.6]},
	{name: '대한민국', at: 148, leave: 160, center: [127.9, 36.0], zoom: [6.4, 6.5], area: 'korea'},
	{name: '서울', at: 194, leave: 204, center: [126.985, 37.562], zoom: [10.6, 10.68], area: 'seoul'},
	{name: '관악구', at: 232, leave: 242, center: [126.944, 37.4655], zoom: [12.6, 12.68], area: 'gwanak'},
	{name: '신림동', at: 268, leave: 300, center: [126.933, 37.465], zoom: [13.15, 13.45], area: 'sillim'},
];
// 지도 서버가 잠깐 거절해도 빈칸이 남지 않도록 다시 요청
const loadTile = async ({url}, {signal}) => {
	const address = url.replace('retry://', 'https://');
	for (let attempt = 0; ; attempt++) {
		try {
			const response = await fetch(address, {signal});
			if (!response.ok) throw new Error(`지도 타일 ${response.status}`);
			return {data: await response.arrayBuffer()};
		} catch (error) {
			if (signal.aborted || attempt >= 7) throw error;
			await new Promise((resolve) => setTimeout(resolve, 400 * 1.6 ** attempt));
		}
	}
};

const START_LON = -75;
const AREAS = STOPS.filter((s) => s.area);

const camera = (frame) => {
	const i = Math.max(0, STOPS.findLastIndex((s) => frame >= s.at));
	const a = STOPS[i];
	const b = STOPS[i + 1];
	if (i === 0) {
		// 우주에서 지구가 돌며 다가옴
		const p = interpolate(frame, [0, b.at], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
		const z = interpolate(frame, [0, b.at], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
		return {center: [START_LON + (b.center[0] - START_LON) * p, 12 + (b.center[1] - 12) * p], zoom: a.zoom[0] + (b.zoom[0] - a.zoom[0]) * z};
	}
	if (!b || frame <= a.leave) return {center: a.center, zoom: interpolate(frame, [a.at, a.leave], a.zoom, clamp)};
	const zoom = interpolate(frame, [a.leave, b.at], [a.zoom[1], b.zoom[0]], {...clamp, easing: Easing.inOut(Easing.quad)});
	// 화면에서 목표가 일정하게 가운데로 오도록 중심을 확대 비율에 맞춰 이동
	const rest = (2 ** -zoom - 2 ** -b.zoom[0]) / (2 ** -a.zoom[1] - 2 ** -b.zoom[0]);
	return {center: [0, 1].map((k) => b.center[k] + (a.center[k] - b.center[k]) * rest), zoom};
};

const areaOpacity = (s, frame) => interpolate(frame, [s.at - 12, s.at, s.leave + 4, s.leave + 16], [0, 1, 1, s.area === 'sillim' ? 1 : 0], clamp);

const feature = (geometry) => ({type: 'Feature', properties: {}, geometry});
const outside = ({coordinates, type}, [w, s, e, n]) => feature({
	type: 'Polygon',
	coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]], ...(type === 'Polygon' ? [coordinates[0]] : coordinates.map((p) => p[0]))],
});
const PAD = {korea: 25, seoul: 4, gwanak: 1, sillim: 0.6};

const buildStyle = () => {
	const sources = {
		earth: {type: 'raster', tiles: ['retry://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'], tileSize: 256, maxzoom: 14},
		far: {type: 'raster', tiles: ['retry://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'], tileSize: 256, maxzoom: 8},
	};
	const layers = [{id: 'earth', type: 'raster', source: 'earth', minzoom: 5.5, paint: {'raster-fade-duration': 0, 'raster-brightness-min': 0.04, 'raster-saturation': 0.12, 'raster-contrast': 0.08}}];
	// 멀리서는 구름 없는 NASA 사진, 가까이에서는 선명한 Sentinel 사진
	layers.push({id: 'far', type: 'raster', source: 'far', maxzoom: 9.5, paint: {'raster-fade-duration': 0, 'raster-brightness-min': 0.06, 'raster-saturation': 0.1, 'raster-contrast': 0.12, 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 8.2, 1, 9.6, 0]}});
	const road = (id, color, width, minzoom) => {
		sources[id] = {type: 'geojson', data: feature(data.roads[id])};
		layers.push({id, type: 'line', source: id, minzoom, layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': color, 'line-width': ['interpolate', ['linear'], ['zoom'], 11.5, width * 0.35, 14, width], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 11.5, 0, 12.6, 0.8]}});
	};
	road('minor', '#ffffff', 1.4, 11.5);
	road('mid', '#ffffff', 3.2, 11.5);
	road('major', '#FFE8A3', 5.5, 11.5);
	for (const {area, center} of AREAS) {
		const d = PAD[area];
		sources[`${area}-out`] = {type: 'geojson', data: outside(data.area[area], [center[0] - d, center[1] - d, center[0] + d, center[1] + d])};
		sources[area] = {type: 'geojson', data: feature(data.area[area])};
		layers.push({id: `${area}-out`, type: 'fill', source: `${area}-out`, paint: {'fill-color': '#06101f', 'fill-opacity': 0, 'fill-antialias': false}});
		layers.push({id: `${area}-glow`, type: 'line', source: area, layout: {'line-join': 'round'}, paint: {'line-color': YELLOW, 'line-width': area === 'korea' ? 9 : 18, 'line-blur': area === 'korea' ? 7 : 14, 'line-opacity': 0}});
		layers.push({id: `${area}-line`, type: 'line', source: area, layout: {'line-join': 'round'}, paint: {'line-color': YELLOW, 'line-width': area === 'korea' ? 2.5 : 5, 'line-opacity': 0}});
	}
	return {
		version: 8, projection: {type: 'globe'}, transition: {duration: 0, delay: 0}, sources, layers,
		sky: {'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 3, 0.7, 6, 0]},
	};
};

const applyFrame = (map, frame) => {
	map.jumpTo({...camera(frame), bearing: 0, pitch: 0});
	for (const s of AREAS) {
		const o = areaOpacity(s, frame);
		map.setPaintProperty(`${s.area}-out`, 'fill-opacity', o * (s.area === 'korea' ? 0.38 : 0.5));
		map.setPaintProperty(`${s.area}-glow`, 'line-opacity', o * 0.7);
		map.setPaintProperty(`${s.area}-line`, 'line-opacity', o);
	}
};

const EarthMap = () => {
	const frame = useCurrentFrame();
	const {delayRender, continueRender} = useDelayRender();
	const container = useRef(null);
	const [map, setMap] = useState(null);
	const [loading] = useState(() => delayRender('지구 지도 불러오는 중', {timeoutInMilliseconds: 60000}));

	useEffect(() => {
		maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([`import "https://unpkg.com/maplibre-gl@${maplibregl.getVersion()}/dist/maplibre-gl-worker.mjs";`], {type: 'text/javascript'})));
		maplibregl.addProtocol('retry', loadTile);
		const instance = new maplibregl.Map({
			container: container.current, style: buildStyle(), ...camera(0),
			interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 1, maxPitch: 0,
			canvasContextAttributes: {preserveDrawingBuffer: true, antialias: true},
		});
		instance.on('load', () => {
			setMap(instance);
		});
	}, []);

	useEffect(() => {
		if (!map) return undefined;
		const handle = delayRender(`지구 지도 ${frame}`, {timeoutInMilliseconds: 60000});
		// 타일이 모두 들어온 뒤 한 번 더 그려서, 덜 그려진 화면이 찍히지 않게 함
		let settled = 0;
		const release = () => {
			map.off('idle', onIdle);
			continueRender(handle);
			continueRender(loading);
		};
		const onIdle = () => {
			settled = map.areTilesLoaded() ? settled + 1 : 0;
			if (settled >= 2) release();
			else map.triggerRepaint();
		};
		applyFrame(map, frame);
		map.on('idle', onIdle);
		map.triggerRepaint();
		return () => {
			map.off('idle', onIdle);
			continueRender(handle);
		};
	}, [map, frame, loading, delayRender, continueRender]);

	return <div ref={container} style={{position: 'absolute', width: 1920, height: 1080, background: 'transparent'}} />;
};

const Stars = () => {
	const frame = useCurrentFrame();
	return (
		<svg width="1920" height="1080" style={{position: 'absolute'}}>
			{Array.from({length: 260}, (_, i) => {
				// 다가가는 느낌이 들도록 별이 중심에서 바깥으로 조금씩 흐름
				const depth = 0.3 + random(`d${i}`) * 0.7;
				const spread = 1 + (frame / 100) * 0.22 * depth;
				return <circle key={i} cx={960 + (random(`x${i}`) - 0.5) * 2100 * spread} cy={540 + (random(`y${i}`) - 0.5) * 1250 * spread} r={0.8 + depth * 1.7 * random(`r${i}`)} fill="#fff" opacity={0.35 + 0.6 * random(`o${i}`)} />;
			})}
		</svg>
	);
};

const Labels = () => {
	const frame = useCurrentFrame();
	const changes = STOPS.map((s, i) => (i === 0 ? 0 : Math.round(STOPS[i - 1].leave + (s.at - STOPS[i - 1].leave) * 0.6)));
	const current = changes.findLastIndex((c) => frame >= c);
	const p = interpolate(frame, [changes[current], changes[current] + 10], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 120, bottom: 96, color: '#fff', fontFamily: FONT, textShadow: '0 4px 22px rgba(0,0,0,.85)'}}>
			<div style={{fontSize: 150, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, opacity: p, translate: `0 ${(1 - p) * 36}px`}}>{STOPS[current].name}</div>
			<div style={{display: 'flex', gap: 16, marginTop: 14, fontSize: 36, fontWeight: 700}}>
				{STOPS.slice(0, current + 1).map((s, i) => (
					<React.Fragment key={s.name}>
						{i ? <span style={{opacity: 0.6}}>›</span> : null}
						<span style={{color: i === current ? YELLOW : '#fff'}}>{s.name}</span>
					</React.Fragment>
				))}
			</div>
		</div>
	);
};

export const EarthZoom = () => {
	const frame = useCurrentFrame();
	const opacity = interpolate(frame, [0, 10, EARTH_ZOOM_FRAMES - 9, EARTH_ZOOM_FRAMES - 1], [0, 1, 1, 0], clamp);
	return (
		<AbsoluteFill style={{backgroundColor: '#03060f', opacity, overflow: 'hidden'}}>
			<Stars />
			<EarthMap />
			<AbsoluteFill style={{background: 'linear-gradient(to top, rgba(3,6,15,.75), rgba(3,6,15,0) 42%)'}} />
			<Labels />
			<div style={{position: 'absolute', right: 20, bottom: 16, color: '#fff', fontFamily: FONT, fontSize: 18, opacity: 0.85}}>NASA EOSDIS GIBS · Sentinel-2 cloudless by EOX (CC BY 4.0, modified Copernicus Sentinel data 2016) · © OpenStreetMap contributors</div>
		</AbsoluteFill>
	);
};
