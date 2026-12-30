import React from 'react';
import {Audio, Interactive, Sequence, Track, staticFile, interpolate, useCurrentFrame} from 'remotion';

const CaptionInner = ({text, style}) => {
	const p = interpolate(useCurrentFrame(), [0, 5], [0, 1], {extrapolateRight: 'clamp'});
	return (
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 28, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.3, opacity: p, translate: `0 ${(1 - p) * 10}px`, ...style}}>
			<span style={{display: 'inline-block', background: 'rgba(6,24,38,.88)', borderRadius: 18, padding: '11px 34px 13px'}}>{text}</span>
		</div>
	);
};
const PromoCaption = Interactive.create({
	Component: CaptionInner, componentName: '<PromoCaption>',
	schema: {text: {type: 'string', default: '', description: '자막 문구'}, ...Interactive.textSchema},
});

// 자막 문구와 시간은 Studio 타임라인에서 하나씩 고칠 수 있음
export const PromoCaptions = () => (
	<Track name="자막">
		<PromoCaption name="자막 1" from={0} durationInFrames={76} text="공부, 어디서 하고 계세요?" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 2" from={80} durationInFrames={101} text="진짜 공부를 관리하는 곳, 진공관입니다" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 3" from={185} durationInFrames={66} text="공부의 주인은 나니까요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 4" from={255} durationInFrames={60} text="목표를 세우고 계획을 짜고," style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 5" from={315} durationInFrames={61} text="집중한 뒤 되돌아봅니다" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 6" from={380} durationInFrames={66} text="공부한 시간은 타이머로 재고," style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 7" from={446} durationInFrames={100} text="과목별로 한눈에 확인해요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 8" from={550} durationInFrames={66} text="손으로 쓴 필기도, 쌓인 시간도" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 9" from={616} durationInFrames={65} text="모두 나의 기록이 됩니다" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 10" from={685} durationInFrames={101} text="준비하는 시험에 맞춰 시간을 채워요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 11" from={790} durationInFrames={121} text="서로의 공부를 응원해요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 12" from={915} durationInFrames={116} text="가르치는 사람도, 배우는 사람도 함께" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 13" from={1035} durationInFrames={146} text="짧은 영상으로 미리 만나 보세요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 14" from={1185} durationInFrames={116} text="팔로우하고 새 소식을 받아 보세요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
		<PromoCaption name="자막 15" from={1305} durationInFrames={88} text="스탠드를 켜고, 지금 시작하세요" style={{fontSize: 52, fontWeight: 700, letterSpacing: -1.5, color: '#ffffff'}} />
	</Track>
);

// 내 목소리(AI로 따라 읽음): 자막 문구를 바꾸면 음성도 다시 만들어야 함
export const PromoVoice = () => (
	<Track name="내 목소리">
		<Sequence name="음성 1" layout="none" from={3} durationInFrames={73}><Audio src={staticFile('promo-voice/1.wav')} /></Sequence>
		<Sequence name="음성 2" layout="none" from={83} durationInFrames={98}><Audio src={staticFile('promo-voice/2.wav')} /></Sequence>
		<Sequence name="음성 3" layout="none" from={188} durationInFrames={63}><Audio src={staticFile('promo-voice/3.wav')} /></Sequence>
		<Sequence name="음성 4" layout="none" from={258} durationInFrames={57}><Audio src={staticFile('promo-voice/4.wav')} /></Sequence>
		<Sequence name="음성 5" layout="none" from={318} durationInFrames={58}><Audio src={staticFile('promo-voice/5.wav')} /></Sequence>
		<Sequence name="음성 6" layout="none" from={383} durationInFrames={63}><Audio src={staticFile('promo-voice/6.wav')} /></Sequence>
		<Sequence name="음성 7" layout="none" from={449} durationInFrames={97}><Audio src={staticFile('promo-voice/7.wav')} /></Sequence>
		<Sequence name="음성 8" layout="none" from={553} durationInFrames={63}><Audio src={staticFile('promo-voice/8.wav')} /></Sequence>
		<Sequence name="음성 9" layout="none" from={619} durationInFrames={62}><Audio src={staticFile('promo-voice/9.wav')} /></Sequence>
		<Sequence name="음성 10" layout="none" from={688} durationInFrames={98}><Audio src={staticFile('promo-voice/10.wav')} /></Sequence>
		<Sequence name="음성 11" layout="none" from={793} durationInFrames={118}><Audio src={staticFile('promo-voice/11.wav')} /></Sequence>
		<Sequence name="음성 12" layout="none" from={918} durationInFrames={113}><Audio src={staticFile('promo-voice/12.wav')} /></Sequence>
		<Sequence name="음성 13" layout="none" from={1038} durationInFrames={143}><Audio src={staticFile('promo-voice/13.wav')} /></Sequence>
		<Sequence name="음성 14" layout="none" from={1188} durationInFrames={113}><Audio src={staticFile('promo-voice/14.wav')} /></Sequence>
		<Sequence name="음성 15" layout="none" from={1308} durationInFrames={85}><Audio src={staticFile('promo-voice/15.wav')} /></Sequence>
	</Track>
);
