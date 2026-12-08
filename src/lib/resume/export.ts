import { A4, buildLayout, contentSections, embedResumeFonts, type Ink } from './layout';
import type { ResumeData,ResumeDesign } from './schema';
import type { ResumeTemplate } from './templates';
export function tokenColors():Record<Ink,string>{const css=getComputedStyle(document.documentElement);return Object.fromEntries(['ink','muted','paper','wash','teal','blue','berry','forest'].map(k=>[k,css.getPropertyValue(`--resume-${k}`).trim().replace('#','')])) as Record<Ink,string>;}
export async function generatePDF(data:ResumeData,t:ResumeTemplate,d:ResumeDesign,colors:Record<Ink,string>){
 const {PDFDocument,rgb}=await import('pdf-lib');const pdf=await PDFDocument.create();const fonts=await embedResumeFonts(pdf);const pages=await buildLayout(data,t,d,fonts);
 pdf.setTitle(`${data.personal.name||'Professional'} Resume`);pdf.setAuthor(data.personal.name);pdf.setCreator('Jaydev Associates Resume Builder');
 const color=(key:Ink)=>{const hex=colors[key];return rgb(parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255);};
 for(const page of pages){const p=pdf.addPage([A4.width,A4.height]);for(const item of page.items){
 if(item.kind==='text'){const font=item.font==='serif'?(item.bold?fonts.serifBold:fonts.serif):(item.bold?fonts.sansBold:fonts.sans);p.drawText(item.text,{x:item.x,y:A4.height-item.y,size:item.size,font,color:color(item.ink)});}
 else if(item.kind==='rect')p.drawRectangle({x:item.x,y:A4.height-item.y-item.height,width:item.width,height:item.height,color:color(item.ink)});
 else if(item.kind==='line')p.drawLine({start:{x:item.x,y:A4.height-item.y},end:{x:item.x2,y:A4.height-item.y2},thickness:item.width,color:color(item.ink)});
 else{try{const bytes=await fetch(item.src).then(r=>r.arrayBuffer());const image=await pdf.embedPng(bytes);p.drawImage(image,{x:item.x,y:A4.height-item.y-item.height,width:item.width,height:item.height});}catch{throw new Error('The profile photo could not be exported. Remove it or upload it again.');}}
 }}return new Blob([new Uint8Array(await pdf.save())],{type:'application/pdf'});
}
export async function generateDOCX(data:ResumeData,t:ResumeTemplate,d:ResumeDesign,colors:Record<Ink,string>){
 const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,BorderStyle,AlignmentType,ImageRun}=await import('docx');
 const font=(d.font==='template'?t.font:d.font)==='serif'?'Noto Serif':'Noto Sans';const accent=colors[d.accent==='template'?t.accent:d.accent];
 const s=d.density==='compact'?18:20;
 const paragraph=(text:string,bold=false,size=s,color=colors.ink)=>new Paragraph({children:[new TextRun({text,bold,size,font,color})],spacing:{after:90,line:270},keepNext:bold});
 const heading=(text:string)=>new Paragraph({children:[new TextRun({text:['caps','double','label'].includes(t.section)?text.toUpperCase():text,bold:true,size:23,font,color:t.section==='bar'?colors.paper:accent})],spacing:{before:t.gap*18,after:140},keepNext:true,...(['bar','box'].includes(t.section)?{shading:{fill:t.section==='bar'?accent:colors.wash}}:{}),...(['line','double'].includes(t.section)?{border:{bottom:{color:accent,size:t.section==='double'?8:4,style:t.section==='double'?BorderStyle.DOUBLE:BorderStyle.SINGLE}}}:{})});
 const sections=contentSections(data,t,d).map(section=>({key:section.key,children:[heading(section.title),...section.blocks.flatMap(b=>[...(b.title?[paragraph(b.title,true)]:[]),...(b.meta?[paragraph(b.meta,false,17,colors.muted)]:[]),...b.lines.map(l=>paragraph(l)),...(b.url?[paragraph(b.url,false,17,accent)]:[])])]}));
 const align=t.header==='center'?AlignmentType.CENTER:AlignmentType.LEFT;
 const header=[new Paragraph({children:[new TextRun({text:data.personal.name||'Your Name',bold:true,size:t.nameSize*2,font,color:accent})],alignment:align,spacing:{after:120}}),new Paragraph({children:[new TextRun({text:data.personal.title,size:24,font})],alignment:align,spacing:{after:120}}),new Paragraph({children:[new TextRun({text:[data.personal.email,data.personal.phone,data.personal.location,data.personal.linkedin,data.personal.github,data.personal.website,data.personal.portfolio].filter(Boolean).join(' | '),size:17,font,color:colors.muted})],alignment:align,spacing:{after:200}})];
 if(data.personal.photo){const bytes=new Uint8Array(await fetch(data.personal.photo).then(r=>r.arrayBuffer()));header.unshift(new Paragraph({children:[new ImageRun({type:'png',data:bytes,transformation:{width:72,height:72}})]}));}
 const noBorder={style:BorderStyle.NONE,size:0,color:colors.paper};
 const cell=(children:import('docx').Paragraph[],width:number,shaded=false)=>new TableCell({children:children.length?children:[paragraph('')],width:{size:width,type:WidthType.PERCENTAGE},margins:{top:100,bottom:100,left:140,right:140},...(shaded?{shading:{fill:colors.wash}}:{})});
 let body: (import('docx').Paragraph|import('docx').Table)[];
 if(t.layout==='single')body=sections.flatMap(v=>v.children);
 else{const side=sections.filter(v=>t.sidebar.includes(v.key)).flatMap(v=>v.children);const main=sections.filter(v=>!t.sidebar.includes(v.key)).flatMap(v=>v.children);const sw=t.layout==='balanced'?43:29;const cells=t.layout==='right-sidebar'?[cell(main,100-sw),cell(side,sw,true)]:[cell(side,sw,true),cell(main,100-sw)];body=[new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[new TableRow({children:cells,cantSplit:false})],borders:{top:noBorder,bottom:noBorder,left:noBorder,right:noBorder,insideHorizontal:noBorder,insideVertical:noBorder}})];}
 const doc=new Document({creator:'Jaydev Associates',title:`${data.personal.name||'Professional'} Resume`,styles:{default:{document:{run:{font,size:s,color:colors.ink}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:Math.round(t.margin*20),bottom:Math.round(t.margin*20),left:Math.round(t.margin*20),right:Math.round(t.margin*20)}}},children:[...header,...body]}]});return Packer.toBlob(doc);
}
export function downloadResume(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
