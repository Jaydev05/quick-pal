import {useEffect,useState} from 'react';
import {buildLayout,A4,type ResumePage} from '@/lib/resume/layout';
import type {ResumeData,ResumeDesign} from '@/lib/resume/schema';
import type {ResumeTemplate} from '@/lib/resume/templates';
export function ResumePreview({data,template,design,thumbnail=false}:{data:ResumeData;template:ResumeTemplate;design:ResumeDesign;thumbnail?:boolean}){
 const [pages,setPages]=useState<ResumePage[]>([]);const [error,setError]=useState('');
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{void buildLayout(data,template,design).then(v=>{if(active){setPages(v);setError('');}}).catch(e=>{if(active)setError(e.message);});},thumbnail?0:180);return()=>{active=false;clearTimeout(timer);};},[data,template,design,thumbnail]);
 if(error)return <p role="alert" className="p-4 text-sm text-destructive">{error}</p>;
 if(!pages.length)return <div className="resume-loading animate-pulse" aria-label="Loading resume preview"/>;
 return <div className="space-y-5" aria-label={`${template.name} resume preview`}>{(thumbnail?pages.slice(0,1):pages).map((page,i)=><div key={i} className="resume-paper"><svg viewBox={`0 0 ${A4.width} ${A4.height}`} className="block h-auto w-full" role="img" aria-label={`Resume page ${i+1}`}>
 {page.items.map((item,k)=>item.kind==='text'?<text key={k} x={item.x} y={item.y} fontFamily={item.font==='serif'?'Resume Serif':'Resume Sans'} fontSize={item.size} fontWeight={item.bold?700:400} fill={`var(--resume-${item.ink})`}>{item.text}</text>:item.kind==='rect'?<rect key={k} x={item.x} y={item.y} width={item.width} height={item.height} fill={`var(--resume-${item.ink})`}/>:item.kind==='line'?<line key={k} x1={item.x} y1={item.y} x2={item.x2} y2={item.y2} stroke={`var(--resume-${item.ink})`} strokeWidth={item.width}/>:<image key={k} href={item.src} x={item.x} y={item.y} width={item.width} height={item.height}/>)}
 </svg>{!thumbnail&&<div className="bg-muted py-1 text-center text-xs text-muted-foreground">{i+1} / {pages.length}</div>}</div>)}</div>;
}
