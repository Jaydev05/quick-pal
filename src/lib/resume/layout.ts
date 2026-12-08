import type { PDFFont } from 'pdf-lib';
import type { ResumeData, ResumeDesign, SectionKey } from './schema';
import type { ResumeTemplate } from './templates';
import sans from '@/assets/resume-sans.ttf.asset.json';
import sansBold from '@/assets/resume-sans-bold.ttf.asset.json';
import serif from '@/assets/resume-serif.ttf.asset.json';
import serifBold from '@/assets/resume-serif-bold.ttf.asset.json';
export const A4={width:595.28,height:841.89};
export type FontSet={sans:PDFFont;sansBold:PDFFont;serif:PDFFont;serifBold:PDFFont};
export const fontAssets={sans:sans.url,sansBold:sansBold.url,serif:serif.url,serifBold:serifBold.url};
let byteCache:Promise<Record<keyof FontSet,Uint8Array>>|undefined;
let metricCache:Promise<FontSet>|undefined;
export function fontBytes(){return byteCache??=Promise.all(Object.entries(fontAssets).map(async([key,url])=>{const res=await fetch(url);if(!res.ok)throw new Error('Resume fonts could not load. Please retry.');return [key,new Uint8Array(await res.arrayBuffer())] as const;})).then(entries=>Object.fromEntries(entries) as Record<keyof FontSet,Uint8Array>).catch(e=>{byteCache=undefined;throw e;});}
export async function embedResumeFonts(doc:import('pdf-lib').PDFDocument):Promise<FontSet>{const {default:fontkit}=await import('@pdf-lib/fontkit');doc.registerFontkit(fontkit);const bytes=await fontBytes();const entries=await Promise.all(Object.entries(bytes).map(async([key,value])=>[key,await doc.embedFont(value,{subset:true})] as const));return Object.fromEntries(entries) as FontSet;}
async function metrics(){return metricCache??=import('pdf-lib').then(async({PDFDocument})=>embedResumeFonts(await PDFDocument.create())).catch(e=>{metricCache=undefined;throw e;});}
export type Ink='ink'|'muted'|'paper'|'wash'|'teal'|'blue'|'berry'|'forest';
export type Primitive = {kind:'text';x:number;y:number;text:string;size:number;bold:boolean;font:'sans'|'serif';ink:Ink}|{kind:'rect';x:number;y:number;width:number;height:number;ink:Ink}|{kind:'line';x:number;y:number;x2:number;y2:number;ink:Ink;width:number}|{kind:'image';x:number;y:number;width:number;height:number;src:string};
export interface ResumePage { items:Primitive[] }
export interface ContentBlock { title:string; lines:string[]; meta:string; url:string }
export interface ContentSection {key:SectionKey;title:string;blocks:ContentBlock[]}
const sectionTitles:Record<SectionKey,string>={summary:'Professional Summary',experience:'Experience',education:'Education',skills:'Skills',projects:'Projects',certifications:'Certifications',additional:'Additional Information'};
export function contentSections(data:ResumeData,template:ResumeTemplate,design:ResumeDesign):ContentSection[]{
 const order=[...new Set([...design.order,...template.order])];
 return order.map(key=>{
 let blocks:ContentBlock[]=[];
 if(key==='summary')blocks=[{title:'',meta:'',lines:[data.summary,data.objective].filter(Boolean),url:''}];
 else if(key==='skills')blocks=Object.entries(data.skills).filter(([,v])=>v.trim()).map(([k,v])=>({title:({technical:'Technical',soft:'Soft Skills',industry:'Industry',tools:'Tools & Technologies'} as Record<string,string>)[k]??k,meta:'',lines:[v],url:''}));
 else if(key==='additional')blocks=data.additional.map(e=>({title:e.title,meta:'',lines:e.detail.split('\n'),url:''}));
 else blocks=data[key].map(e=>({title:e.title,meta:[e.organization,e.subtitle,e.location,[e.start,e.current?'Present':e.end].filter(Boolean).join(' – '),e.grade].filter(Boolean).join(' | '),lines:[...e.detail.split('\n'),...(e.achievements??'').split('\n')].filter(Boolean),url:e.url}));
 return {key,title:sectionTitles[key],blocks:blocks.filter(b=>b.title||b.meta||b.url||b.lines.some(l=>l.trim()))};
 }).filter(s=>s.blocks.length);
}
export function wrapText(text:string,width:number,font:PDFFont,size:number):string[]{
 const lines:string[]=[];
 for(const paragraph of text.replace(/\r/g,'').split('\n')){
 let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){
 if(font.widthOfTextAtSize(word,size)>width){if(line){lines.push(line);line='';}let chunk='';for(const char of word){if(chunk&&font.widthOfTextAtSize(chunk+char,size)>width){lines.push(chunk);chunk='';}chunk+=char;}line=chunk;}
 else if(line&&font.widthOfTextAtSize(`${line} ${word}`,size)>width){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;
 }lines.push(line);
 }return lines;
}
export async function buildLayout(data:ResumeData,template:ResumeTemplate,design:ResumeDesign,supplied?:FontSet):Promise<ResumePage[]>{
 const fonts=supplied??await metrics();const font=design.font==='template'?template.font:design.font;
 const regular=font==='sans'?fonts.sans:fonts.serif;const bold=font==='sans'?fonts.sansBold:fonts.serifBold;
 const accent:Ink=design.accent==='template'?template.accent:design.accent;
 const pages:ResumePage[]=[];const m=template.margin;const size=design.density==='compact'?9:10;const lineHeight=size*1.5;const gap=design.density==='compact'?template.gap*.7:template.gap;
 const mainWidth=A4.width-m*2;const sidebarWidth=template.layout==='balanced'?mainWidth*.43:mainWidth*.29;const gutter=22;
 let headerBottom=130;
 function text(page:ResumePage,x:number,y:number,value:string,s:number,strong=false,ink:Ink='ink'){page.items.push({kind:'text',x,y,text:value,size:s,bold:strong,font,ink});}
 function line(page:ResumePage,x:number,y:number,w:number,ink:Ink=accent,weight=1){page.items.push({kind:'line',x,y,x2:x+w,y2:y,ink,width:weight});}
 function rect(page:ResumePage,x:number,y:number,w:number,h:number,ink:Ink){page.items.push({kind:'rect',x,y,width:w,height:h,ink});}
 function newPage():ResumePage{
 const p:ResumePage={items:[]};const index=pages.length;pages.push(p);rect(p,0,0,A4.width,A4.height,'paper');
 if(index===0){
 const band=template.header==='band';const center=template.header==='center';const split=template.header==='split';
 const photo=data.personal.photo;const usable=mainWidth-(photo?64:0);let y=m+template.nameSize;
 const names=wrapText(data.personal.name||'Your Name',usable,bold,template.nameSize);
 const titles=wrapText(data.personal.title,usable,regular,12);
 const contacts=[data.personal.email,data.personal.phone,data.personal.location,data.personal.linkedin,data.personal.github,data.personal.website,data.personal.portfolio].filter(Boolean);
 const contactLines=wrapText(contacts.join('  |  '),usable,regular,8.5);
 headerBottom=m+names.length*(template.nameSize+4)+titles.length*18+contactLines.length*13+20;
 if(band)rect(p,0,0,A4.width,headerBottom-8,accent);
 if(template.header==='outline') {line(p,m,m-10,mainWidth);line(p,m,headerBottom-7,mainWidth);}
 if(template.header==='stack')rect(p,m-12,m-4,5,headerBottom-m-5,accent);
 for(const value of names){const x=center?m+(usable-bold.widthOfTextAtSize(value,template.nameSize))/2:m;text(p,x,y,value,template.nameSize,true,band?'paper':accent);y+=template.nameSize+4;}
 for(const value of titles){const x=center?m+(usable-regular.widthOfTextAtSize(value,12))/2:m;text(p,x,y,value,12,false,band?'paper':'ink');y+=18;}
 for(const value of contactLines){const x=center?m+(usable-regular.widthOfTextAtSize(value,8.5))/2:m;text(p,x,y,value,8.5,false,band?'paper':'muted');y+=13;}
 if(photo)p.items.push({kind:'image',x:A4.width-m-54,y:m,width:54,height:54,src:photo});
 if(['rule','split'].includes(template.header))line(p,m,headerBottom-8,split?mainWidth/2:mainWidth,accent,split?3:1);
 }else{text(p,m,32,data.personal.name||'Resume',11,true,accent);line(p,m,44,mainWidth,'wash');}
 const top=index===0?headerBottom:60;
 if(template.layout!=='single'){
 const sx=template.layout==='right-sidebar'?A4.width-m-sidebarWidth:m;
 rect(p,sx-8,top-4,sidebarWidth+16,A4.height-top-m-8,'wash');
 }
 text(p,A4.width-m-12,A4.height-20,String(index+1),8,false,'muted');return p;
 }
 newPage();
 interface Cursor { index:number;y:number;x:number;width:number }
 const mainX=template.layout==='left-sidebar'||template.layout==='balanced'?m+sidebarWidth+gutter:m;
 const sideX=template.layout==='right-sidebar'?A4.width-m-sidebarWidth:m;
 const main:Cursor={index:0,y:headerBottom+4,x:mainX,width:template.layout==='single'?mainWidth:mainWidth-sidebarWidth-gutter};
 const side:Cursor={index:0,y:headerBottom+4,x:sideX,width:sidebarWidth};
 function ensure(c:Cursor,space:number){if(c.y+space>A4.height-m){c.index++;if(!pages[c.index])newPage();c.y=64;}}
 function addText(c:Cursor,value:string,strong=false,s=size,ink:Ink='ink'){
 const f=strong?bold:regular;
 for(const row of wrapText(value,c.width,f,s)){ensure(c,lineHeight);const p=pages[c.index];if(p)text(p,c.x,c.y+s,row,s,strong,ink);c.y+=Math.max(lineHeight,s*1.4);}
 }
 const sections=contentSections(data,template,design);
 for(const [number,section]of sections.entries()){
 const c=template.layout!=='single'&&template.sidebar.includes(section.key)?side:main;ensure(c,55);const p=pages[c.index];if(!p)continue;
 const title=template.section==='number'?`${String(number+1).padStart(2,'0')}  ${section.title}`:section.title;
 if(['bar','box'].includes(template.section))rect(p,c.x-3,c.y-3,c.width+6,22,template.section==='bar'?accent:'wash');
 if(template.section==='dot')rect(p,c.x-9,c.y+4,4,4,accent);
 addText(c,['caps','double','label'].includes(template.section)?title.toUpperCase():title,true,11,template.section==='bar'?'paper':accent);
 if(['line','double'].includes(template.section)){line(p,c.x,c.y+1,c.width);if(template.section==='double')line(p,c.x,c.y+4,c.width,'wash');c.y+=7;}
 c.y+=6;
 for(const block of section.blocks){ensure(c,Math.min(60,(block.title?lineHeight:0)+(block.meta?lineHeight:0)+lineHeight));
 if(block.title)addText(c,block.title,true);
 if(block.meta)addText(c,block.meta,false,8.5,'muted');
 for(const value of block.lines)addText(c,value);
 if(block.url)addText(c,block.url,false,8.5,accent);
 c.y+=8;
 }c.y+=gap;
 }
 return pages;
}
