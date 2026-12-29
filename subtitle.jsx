import React from 'react';
import {Interactive,useCurrentFrame,useVideoConfig} from 'remotion';

const SubtitleBoxInner=({captions,style})=>{
 const frame=useCurrentFrame();
 const {fps}=useVideoConfig();
 const ms=frame/fps*1000;
 const current=(captions??[]).find(c=>ms>=c.startMs&&ms<c.endMs);
 if(!current?.text.trim())return null;
 return <div style={style}><span style={{background:'#112849',padding:'16px 23px',borderRadius:12}}>{current.text.trim()}</span></div>;
};

const SubtitleBox=Interactive.create({
 Component:SubtitleBoxInner,
 componentName:'SubtitleBox',
 schema:{...Interactive.captionsSchema,...Interactive.textSchema},
});

// 자막 원본: Studio에서 수정하면 아래 captions에 저장됩니다. (시간 단위: 1000 = 1초)
export const Subtitles=()=><SubtitleBox
 name="자막"
 captions={[
  {text:'신림동에 눈이 내려요.',startMs:1220,endMs:3100,timestampMs:null,confidence:null},
  {text:'외출 전, 미끄러운 길을 조심하세요.',startMs:3640,endMs:6490,timestampMs:null,confidence:null},
 ]}
 style={{position:'absolute',bottom:215,width:'100%',textAlign:'center',fontFamily:'Malgun Gothic, Apple SD Gothic Neo,sans-serif',fontSize:34,fontWeight:700,color:'white'}}
/>;
