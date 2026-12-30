import {Precomposition2} from './weather-video';
import {Precomposition} from './weather-voice';
import {Audio} from '@remotion/media';
import React from 'react';
import {AbsoluteFill,Composition,staticFile,useCurrentFrame,Sequence,interpolate} from 'remotion';
import {Subtitles} from './subtitle.jsx';
import {CylinderText} from './cylinder-text.element.tsx';
import {SpeedLines} from './speed-lines.element.tsx';
import {MapFlyover} from './map-flyover.element.tsx';
import {NewsBrief} from './news-brief.jsx';
import {DataChartWithMap} from './data-chart.jsx';
import {ReelsCaption} from './reels-caption.jsx';
import {CardNews} from './card-news.jsx';
import {CardToday,cardTodayFrames} from './card-today.jsx';
import {ProductPromo} from './product-promo.jsx';
import {StudyPromo} from './study-promo.jsx';
import {MapStory} from './map-story.jsx';
import {MapStory3D} from './map-story-3d.jsx';
import {BIKE_FRAMES,MapStoryBike} from './map-story-bike.jsx';
import {WeatherVideo,calculateWeather} from './weather-video.tsx';
import {WeatherVoice} from './weather-voice.tsx';
import heamiWeather from './weather-voice.data.json';
const words=['신림동에 눈이 내려요.','외출 전, 미끄러운 길을 조심하세요.'];
function Forecast({answer=false,cylinderTitle=false}){
 const f=useCurrentFrame(), t=f/30;
 const caption=t>=1.22&&t<3.1?words[0]:t>=3.64&&t<6.49?words[1]:'';
 return <AbsoluteFill style={{background:'linear-gradient(#122859,#487bc1 61%,#cde6ff)',color:'white',fontFamily:'Malgun Gothic, Apple SD Gothic Neo,sans-serif',textAlign:'center'}}>
 <div style={{marginTop:100,fontSize:27,letterSpacing:4,color:'#bbdbff'}}>서울  /  신림동</div>
 <div style={{marginTop:20,fontSize:76,fontWeight:900,letterSpacing:-4}}>{cylinderTitle?'\u00a0':t<3.55?'오늘은 눈':'빙판길 주의'}</div>
 <div style={{fontSize:28,color:'#d2edff',marginTop:16}}>{t<3.55?'하얗게 물드는 거리':'천천히 걸어가세요'}</div>
 <svg viewBox="0 0 720 1280" style={{position:'absolute',inset:0}}>
 <circle cx="518" cy="460" r="84" fill="#fff1bd"/>
 <path d="M0 650L165 490L390 710L530 596L720 742V1280H0Z" fill="#628dc9"/>
 <path d="M0 747Q250 600 720 800V1280H0" fill="#e4f1ff"/>
 {Array.from({length:16},(_,i)=><g transform={'translate('+((i*171)%750)+' '+(665+i*14)+') scale('+(0.48+i*.036)+')'} key={i}>
 <path d="M-6 0V-60H6V0" fill="#1a3560"/><path d="M0-180L-69-32H69Z" fill="#183c65"/><path d="M0-186L-42-98L-6-117L20-98L43-98Z" fill="white"/></g>)}
 <path d="M0 880Q300 790 720 920V1280H0" fill="#f8fbff"/>
 {Array.from({length:125},(_,i)=><circle key={i} cx={(i*173)%720+Math.sin(i+f/36)*16} cy={(i*251+f*(1+i%4))%940} r={1+i%5} fill="white" opacity=".76"/>)}</svg>
 <div style={{position:'absolute',bottom:78,width:'100%',fontSize:22,color:'#395789'}}>날씨 릴스 실습용 가상 예보</div>
 <Sequence from={30} name="내레이션"><Audio src={staticFile('voice.mp3')}/></Sequence>
 {answer&&caption&&<div style={{position:'absolute',bottom:215,width:'100%',fontSize:34,fontWeight:700}}><span style={{background:'#112849',padding:'16px 23px',borderRadius:12}}>{caption}</span></div>}
 </AbsoluteFill>
}
const FadeIn=({children})=><AbsoluteFill style={{opacity:interpolate(useCurrentFrame(),[0,15],[0,1],{extrapolateRight:'clamp'})}}>{children}</AbsoluteFill>;
const EditableForecast=()=><AbsoluteFill><Forecast cylinderTitle/><SpeedLines name="스피드 라인" durationInFrames={107}/><CylinderText name="회전 제목 1" durationInFrames={107} text="오늘은 눈"/><CylinderText name="회전 제목 2" from={107} durationInFrames={133} text="빙판길 주의" marker/><Subtitles/>
 <Sequence from={225} durationInFrames={180} name="지도 비행"><FadeIn><MapFlyover name="서울 → 부산" origin={[126.978,37.5665]} originLabel="서울" destination={[129.0756,35.1796]} destinationLabel="부산" routeColor="#ff5c4d" lineWidth={16}/></FadeIn></Sequence></AbsoluteFill>;
export const Root=()=><>{['Practice','Answer'].map(id=><Composition key={id} id={id} component={Forecast} defaultProps={{answer:id==='Answer'}} durationInFrames={240} fps={30} width={720} height={1280}/>)}
 <Composition id="Subtitle" component={EditableForecast} durationInFrames={405} fps={30} width={720} height={1280}/>
 <Composition id="NewsBrief" component={NewsBrief} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{
  title:'뉴스 브리핑',
  headline:'AI 반도체 수출 역대 최대',
  highlight:'역대 최대',
  sub:'12월 1~20일 87억 달러 · 전년 대비 +21%',
  dateLabel:'12월 1~20일 수출 집계',
  stats:[
   {label:'12월 1~20일 수출액',value:87,prefix:'',unit:'억 달러'},
   {label:'전년 대비 증감률',value:21,prefix:'+',unit:'%'},
   {label:'수출 실적',text:'역대 최대'},
  ],
  points:['12월 1~20일 수출액 87억 달러','전년 대비 21% 증가','AI 반도체 수출 역대 최대 기록'],
  sources:['산업통상자원부','관세청'],
 }}/>
 <Composition id="DataChart" component={DataChartWithMap} durationInFrames={990} fps={30} width={1920} height={1080} defaultProps={{
  title: '주요 상반기 구독자 수',
  unit: '명',
  period: '1월~5월',
  bars: [{
   label: '1월',
   value: 100,
  }, {
   label: '2월',
   value: 49,
  }, {
   label: '3월',
   value: 41,
  }, {
   label: '4월',
   value: 76,
  }, {
   label: '5월',
   value: 92,
  }],
  highlightLabel: '5월',
  callout: '5월 92명',
  takeaway: '1~5월 중 가장 많은 신규 구독자',
  source: '구글 검색',
 }}/>
 <Composition id="ReelsCaption" component={ReelsCaption} durationInFrames={450} fps={30} width={1080} height={1920} defaultProps={{
  hookLines:['왜 이 영상,','3초면 끝?'],
  hookHighlight:'3초',
  words:['오늘의','핵심은','자막입니다'],
  cta:'저장 · 팔로우',
 }}/>
 <Composition id="CardNews" component={CardNews} durationInFrames={450} fps={30} width={1080} height={1080} defaultProps={{slides:[
  {type:'cover',title:'하루 20분\n공부법',sub:'매일 이어 가는 네 단계'},
  {type:'body',title:'시간과 장소\n정하기',bullets:['매일 같은 시간에 시작','책상에는 책 한 권만'],visual:'desk'},
  {type:'body',title:'타이머\n20분 켜기',bullets:['휴대폰은 다른 방에','알람이 울리면 바로 끝'],visual:'timer'},
  {type:'body',title:'한 줄로\n정리하기',bullets:['책을 덮고 기억나는 것만','모르는 건 물음표로 표시'],visual:'note'},
  {type:'body',title:'한 달이면\n10시간',bullets:['20분 × 30일 = 600분','달력에 매일 체크하기'],visual:'calendar'},
  {type:'cta',title:'저장 · 공유',sub:'오늘부터 20분'},
 ]}}/>
 <Composition id="CardToday" component={CardToday} durationInFrames={cardTodayFrames(7)} fps={30} width={1080} height={1080} defaultProps={{slides:[
  {type:'cover',title:['하루 동안','말로 만든 영상'],sub:'2026년 12월 29일 작업 기록',image:'bike',credit:'건물 국토교통부 GIS건물통합정보 · 지도 © OpenStreetMap contributors'},
  {type:'prompt',image:'building',prompt:'(건물 자료를) 넣었어.',result:'서울 건물 약 3만 6천 채를\n높이에 맞춰 세웠습니다'},
  {type:'prompt',dark:true,image:'icons',prompt:'자기주도학습과 관련된 적절한 아이콘 생성해서 넣어줘.',result:'목표부터 되돌아보기까지\n아이콘 4개를 새로 그렸습니다'},
  {type:'prompt',image:'polaroid',prompt:'Polaroid Pictures로 note_*, timer_* 붙은 파일로 넣어줘.',result:'필기와 공부 기록이\n즉석 사진으로 붙습니다'},
  {type:'prompt',dark:true,image:'orbit',prompt:'Orbit Lock 제품명 처음 화면에\n이 효과로 넣어줘.',result:'점 3개가 돌다 부딪히면\n"진공관"이 나타납니다'},
  {type:'prompt',image:'bike',prompt:'mapstory를 자전거를 타고 가는 시점으로 변경해줘',result:'강남역에서 한강공원까지\n4.2km를 달립니다'},
  {type:'end',title:'영상 두 편,\n깃허브까지',items:[['polaroid','진공관 홍보 영상','46초, 가로 화면'],['bike','자전거 지도 영상','42초, 가로 화면']]},
 ]}}/>
 <Composition id="ProductPromo" component={StudyPromo} durationInFrames={1393} fps={30} width={1920} height={1080} defaultProps={{
  brand:'진공관',
  meaning:['진짜','공부','관리'],
  name:'자기주도학습실',
  photo:'room-2.jpg',
  focus:{text:'자기주도',tag:'진짜 공부'},
  timer:'timer-daily-soft.png',
  headline:'스스로 세우고 스스로 채우는 공부',
  steps:[
   {icon:'goal',label:'목표 세우기'},
   {icon:'plan',label:'계획 짜기'},
   {icon:'focus',label:'집중하기'},
   {icon:'review',label:'되돌아보기'},
  ],
  study:{
   title:'하루 공부시간',
   total:793,
   subjects:[
    {label:'자료해석',value:430},
    {label:'계산연습',value:156},
    {label:'국제경제학',value:142},
    {label:'영어',value:65},
   ],
   source:'예시 수치입니다',
  },
  photos:{
   title:'손으로 쓰고 시간으로 남기고',
   items:[
    {src:'note-ipad.webp',caption:'아이패드 필기',size:[951,928],crop:[20,85,630]},
    {src:'note-notebook.webp',caption:'노트 정리',size:[1468,970],crop:[390,20,760]},
    {src:'timer-daily-soft.png',caption:'하루 기록',size:[455,985],crop:[12,125,430]},
    {src:'timer-weekly.png',caption:'한 주 기록',size:[826,1027],crop:[45,145,742]},
   ],
  },
  exams:{
   title:'시험 종류별 하루 공부시간',
   rows:[
    {label:'변호사시험',value:11},
    {label:'5급공채',value:11},
    {label:'감정평가사',value:10},
    {label:'공인노무사',value:10},
   ],
   note:'예시 수치입니다',
  },
  likes:{
   title:'좋아요',
   total:1000,
   note:'예시 수치입니다',
   people:[['새벽네시','공무원 준비'],['한장만더','공인노무사 준비'],['오늘도착석','감정평가사 준비'],['펜끝집중','공인중개사 준비'],['스탠드불빛','공무원 준비'],['열람실단골','공인노무사 준비'],['복습왕','공무원 준비'],['타이머켜고','감정평가사 준비'],['노트한권','공인중개사 준비']],
  },
  people:{
   title:'강사들도 쓰는 진공관',
   note:'가상 인물 예시입니다',
   people:[{label:'행정법 강사'},{label:'노동법 강사'},{label:'민법 강사'},{label:'경제학 강사'},{label:'영어 강사'},{label:'자료해석 강사'},{label:'부동산학 강사'},{label:'감정평가 강사'}],
  },
  reels:{
   title:'릴스로 보는\n진공관',
   reels:[
    {title:'자리에 앉는 순간',caption:'스탠드 켜고 시작'},
    {title:'오늘 몇 시간 했나요?',caption:'타이머로 남기는 하루'},
   ],
  },
  follow:{label:'공식 사이트',site:'',bio:'진짜 공부 관리, 자기주도학습실',before:'팔로우',after:'팔로잉'},
  closing:'오늘 공부,\n여기서 시작',
  cta:'지금 시작하기',
 }}/>
 <Composition
  id="ProductPromo1"
  component={ProductPromo}
  durationInFrames={450}
  fps={30}
  width={1920}
  height={1080}
  defaultProps={{
   brand: '아름드리',
   name: '데일리 수분 크림',
   points: ['24시간 보습', '민감성 테스트 완료', '식물 유래 성분'],
   listPrice: 29000,
   discount: 30,
   salePrice: 20300,
   cta: '지금 주문하기'
  }}
 />
 <Composition id="MapStory" component={MapStoryBike} durationInFrames={BIKE_FRAMES} fps={30} width={1920} height={1080} defaultProps={{
  map:'map.png',
  mapSize:{width:3840,height:2160},
  start:'강남역',
  end:'한강공원',
  distance:4.2,
  duration:17,
  credit:'건물 국토교통부 GIS건물통합정보 · 지도 © OpenStreetMap contributors',
 }}/>
 <Composition id="MapStoryFly" component={MapStory3D} durationInFrames={540} fps={30} width={1920} height={1080} defaultProps={{
  map:'map.png',
  mapSize:{width:3840,height:2160},
  start:'강남역',
  end:'한강공원',
  distance:4.2,
  duration:52,
  credit:'건물 국토교통부 GIS건물통합정보 · 지도 © OpenStreetMap contributors',
 }}/>
 <Composition
  id="MapStory1"
  component={MapStory}
  durationInFrames={540}
  fps={30}
  width={1920}
  height={1080}
  defaultProps={{
   map: 'map.png',

   mapSize: {
    width: 3840,
    height: 2160
   },

   start: '강남역',
   end: '한강공원',
   distance: 4.2,
   duration: 52,
   credit: '© OpenStreetMap contributors'
  }}
 />
	 <Composition id="WeatherVoice" component={WeatherVoice} durationInFrames={570} fps={30} width={1080} height={1920} defaultProps={{lat:null,lon:null,weather:heamiWeather,error:null}}/>
	 <Composition id="WeatherVideo" component={WeatherVideo} calculateMetadata={calculateWeather} durationInFrames={630} fps={30} width={1080} height={1920} defaultProps={{lat:null,lon:null,weather:heamiWeather,error:null}}/>
 <Composition
  id="Precomposition"
  component={Precomposition}
  durationInFrames={570}
  fps={30}
  width={1080}
  height={1920}
 />
 <Composition
  id="Precomposition2"
  component={Precomposition2}
  durationInFrames={630}
  fps={30}
  width={1080}
  height={1920}
 />
</>;
