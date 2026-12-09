import {useCallback,useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from '@tanstack/react-router';
import {useServerFn} from '@tanstack/react-start';
import {toast} from 'sonner';
import {Save,Download,ArrowLeft,Undo2,Redo2,ArrowUp,ArrowDown,Check,Loader2,ZoomIn,ZoomOut} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {useAuth} from '@/hooks/useAuth';
import {blankResume,defaultDesign,readDraft,DRAFT_KEY,resumeSchema,designSchema,completeness,type ResumeDraft,type ResumeData,type SectionKey} from '@/lib/resume/schema';
import {templates,getTemplate} from '@/lib/resume/templates';
import {getResume,saveResume} from '@/lib/resume/resumes.functions';
import {ResumePreview} from './ResumePreview';
import {ResumeForm,moveItem} from './ResumeForm';
const sections:[SectionKey|'personal',string][]=[['personal','Personal information'],['summary','Summary'],['experience','Experience'],['education','Education'],['skills','Skills'],['projects','Projects'],['certifications','Certifications'],['additional','Additional sections']];
export function ResumeEditor({id,templateId}:{id?:string;templateId?:string}){
 const {user,loading:authLoading}=useAuth();const navigate=useNavigate();const get=useServerFn(getResume);const save=useServerFn(saveResume);
 const [draft,setDraft]=useState<ResumeDraft>({title:'My professional resume',templateId:templateId??'classic-professional',data:blankResume(),design:defaultDesign()});
 const ref=useRef(draft);ref.current=draft;const dirty=useRef(false);const saving=useRef(false);const initialized=useRef(false);const mounted=useRef(true);
 const [ready,setReady]=useState(false);const [status,setStatus]=useState('');const [section,setSection]=useState<SectionKey|'personal'>('personal');const [panel,setPanel]=useState('edit');const [exporting,setExporting]=useState('');const [prepared,setPrepared]=useState<{blob:Blob;name:string}|null>(null);const [zoom,setZoom]=useState(100);
 const [past,setPast]=useState<ResumeData[]>([]);const [future,setFuture]=useState<ResumeData[]>([]);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useEffect(()=>{
 if(authLoading||initialized.current)return;initialized.current=true;
 const local=readDraft(localStorage.getItem(DRAFT_KEY));
 if(id&&user){void get({data:{id}}).then(row=>{let next:ResumeDraft={id:row.id,owner:user.id,version:row.version,title:row.title,templateId:row.template_id,data:resumeSchema.parse(row.content_json),design:designSchema.parse(row.design_json)};
 if(local?.id===row.id&&local.owner===user.id&&local.version===row.version){next=local;dirty.current=true;}
 if(templateId)next.templateId=templateId;
 setDraft(next);setStatus('Saved to your account');setReady(true);
 }).catch(e=>{toast.error(e.message);setStatus('Resume could not load. Return to My Resumes and retry.');});}
 else{let next=local&&(!local.owner||local.owner===user?.id)?local:ref.current;
 if(id&&!user){setStatus('Sign in to open this saved resume.');}
 if(templateId)next={...next,templateId};setDraft(next);dirty.current=Boolean(user&&local);setReady(true);}
 },[authLoading,user,id,templateId,get]);
 useEffect(()=>{if(!ready)return;try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));if(!user&&!saving.current)setStatus('Draft saved on this device');}catch{setStatus('Device storage is full. Sign in and save your resume.');}},[draft,ready,user]);
 const saveCurrent=useCallback(async()=>{
 if(!user||!ready||saving.current)return;
 const snapshot=ref.current;saving.current=true;setStatus('Saving…');
 try{const row=await save({data:{...(snapshot.id?{id:snapshot.id,version:snapshot.version}:{}),title:snapshot.title.trim()||'Untitled resume',templateId:snapshot.templateId,data:snapshot.data,design:snapshot.design}});
 if(!mounted.current)return;
 const same=JSON.stringify(ref.current)===JSON.stringify(snapshot);dirty.current=!same;
 setDraft(current=>({...current,id:row.id,owner:user.id,version:row.version}));setStatus(same?'Saved to your account':'Changes waiting to save');
 }catch(e){dirty.current=false;setStatus(e instanceof Error?e.message:'Save failed; your local draft is preserved.');}finally{saving.current=false;}
 },[user,ready,save]);
 useEffect(()=>{const timer=setInterval(()=>{if(dirty.current)void saveCurrent();},2500);return()=>clearInterval(timer);},[saveCurrent]);
 function update(next:ResumeDraft){dirty.current=true;setPrepared(null);setDraft(next);}
 function updateData(data:ResumeData){setPast(v=>[...v.slice(-29),draft.data]);setFuture([]);update({...draft,data});}
 function undo(){const prior=past.at(-1);if(!prior)return;setPast(v=>v.slice(0,-1));setFuture(v=>[draft.data,...v]);update({...draft,data:prior});}
 function redo(){const next=future[0];if(!next)return;setFuture(v=>v.slice(1));setPast(v=>[...v,draft.data]);update({...draft,data:next});}
 async function prepare(format:'pdf'|'docx'){
 setExporting(format);setPrepared(null);
 try{const {generatePDF,generateDOCX,tokenColors}=await import('@/lib/resume/export');const colors=tokenColors();const t=getTemplate(draft.templateId);const blob=await (format==='pdf'?generatePDF(draft.data,t,draft.design,colors):generateDOCX(draft.data,t,draft.design,colors));
 const name=`${(draft.data.personal.name||draft.title).replace(/[^\p{L}\p{N}\s-]/gu,'').trim()||'Resume'}.${format}`;setPrepared({blob,name});
 }catch(e){toast.error(e instanceof Error?e.message:'Could not create this document. Please retry.');}finally{setExporting('');}
 }
 const t=getTemplate(draft.templateId);const order=[...new Set([...draft.design.order,...t.order])];
 if(!ready)return <div className="resume-workbench min-h-[60dvh] p-12"><p role="status">{status||'Opening your resume…'}</p>{status&&<Button asChild variant="outline" className="mt-4"><Link to="/dashboard/resumes">My Resumes</Link></Button>}</div>;
 return <div className="resume-workbench"><div className="border-b border-border px-4 py-4"><div className="flex flex-wrap items-center gap-3"><Button asChild variant="ghost" size="icon" aria-label="Back to templates"><Link to="/resume-builder/templates"><ArrowLeft/></Link></Button><Input aria-label="Resume title" value={draft.title} maxLength={120} onChange={e=>update({...draft,title:e.target.value})} className="w-56 max-w-full"/><div className="flex items-center gap-1"><Button variant="ghost" size="icon" title="Undo" aria-label="Undo" disabled={!past.length} onClick={undo}><Undo2/></Button><Button variant="ghost" size="icon" title="Redo" aria-label="Redo" disabled={!future.length} onClick={redo}><Redo2/></Button></div><div className="ml-auto flex flex-wrap gap-2">{user?<Button variant="outline" onClick={()=>{dirty.current=true;void saveCurrent();}} disabled={saving.current}><Save/>Save</Button>:<Button asChild variant="outline"><Link to="/login" search={{redirect:'/resume-builder/editor'}}>Sign in to save</Link></Button>}<Button variant="outline" disabled={Boolean(exporting)} onClick={()=>void prepare('pdf')}>{exporting==='pdf'?<Loader2 className="animate-spin"/>:<Download/>}PDF</Button><Button variant="outline" disabled={Boolean(exporting)} onClick={()=>void prepare('docx')}>{exporting==='docx'?<Loader2 className="animate-spin"/>:<Download/>}Word</Button><Button asChild variant="ghost"><Link to="/dashboard/resumes">My Resumes</Link></Button></div></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs"><p role="status" className="max-w-2xl break-words text-muted-foreground"><Check className="mr-1 inline size-3"/>{status}</p><span className="text-muted-foreground">Profile completeness {completeness(draft.data)}%</span></div>{prepared&&<div className="mt-3 flex flex-wrap items-center gap-3"><span className="text-sm">{prepared.name} is ready.</span><Button onClick={()=>{if(prepared)void import('@/lib/resume/export').then(({downloadResume})=>downloadResume(prepared.blob,prepared.name));}}><Download/>Download {prepared.name.endsWith('.pdf')?'PDF':'Word'}</Button></div>}</div>
 <div className="flex border-b border-border px-4 py-3 xl:hidden" role="tablist" aria-label="Editor views">{[['edit','Edit'],['preview','Preview'],['design','Design']].map(([key,label])=><Button key={key} role="tab" aria-selected={panel===key} variant={panel===key?'default':'ghost'} onClick={()=>setPanel(key??'edit')}>{label}</Button>)}</div>
 <div className="resume-editor-grid"><aside className={`resume-editor-pane border-r border-border p-5 ${panel==='edit'?'block':'hidden xl:block'}`}><h1 className="mb-4 text-xl font-semibold">Resume editor</h1><Label htmlFor="resume-section">Section</Label><select id="resume-section" className="mb-5 mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={section} onChange={e=>setSection(e.target.value as SectionKey|'personal')}>{sections.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><ResumeForm data={draft.data} section={section} onChange={updateData}/></aside>
 <main className={`resume-editor-pane resume-preview-area min-w-0 p-4 sm:p-8 ${panel==='preview'?'block':'hidden xl:block'}`}><div className="mb-5 flex items-center gap-2"><p className="mr-auto text-xs font-medium text-muted-foreground">{t.name} · A4</p><Button variant="outline" size="icon" aria-label="Zoom out" disabled={zoom<=60} onClick={()=>setZoom(v=>v-20)}><ZoomOut/></Button><span className="w-12 text-center text-xs">{zoom}%</span><Button variant="outline" size="icon" aria-label="Zoom in" disabled={zoom>=160} onClick={()=>setZoom(v=>v+20)}><ZoomIn/></Button></div><div className="overflow-auto"><div className="mx-auto max-w-[720px]" style={{width:`${zoom}%`,minWidth:250}}><ResumePreview data={draft.data} template={t} design={draft.design}/></div></div></main>
 <aside className={`resume-editor-pane space-y-6 border-l border-border p-5 ${panel==='design'?'block':'hidden xl:block'}`}><h2 className="text-lg font-semibold">Design</h2><div><Label htmlFor="resume-template">Template</Label><select id="resume-template" aria-label="Resume template" className="mt-2 h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={draft.templateId} onChange={e=>update({...draft,templateId:e.target.value})}>{templates.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></div><div><Label htmlFor="resume-font">Typography</Label><select id="resume-font" className="mt-2 h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={draft.design.font} onChange={e=>update({...draft,design:{...draft.design,font:e.target.value as typeof draft.design.font}})}><option value="template">Template default</option><option value="sans">Noto Sans</option><option value="serif">Noto Serif</option></select></div><div><Label>Accent</Label><div className="mt-3 flex flex-wrap gap-2">{(['ink','teal','blue','berry','forest'] as const).map(color=><Button key={color} variant="outline" size="icon" title={color} aria-label={`${color} accent`} aria-pressed={(draft.design.accent==='template'?t.accent:draft.design.accent)===color} className={`resume-accent-${color}`} onClick={()=>update({...draft,design:{...draft.design,accent:color}})}>{(draft.design.accent==='template'?t.accent:draft.design.accent)===color&&<Check className="text-primary-foreground"/>}</Button>)}</div><Button className="mt-2" variant="ghost" size="sm" onClick={()=>update({...draft,design:{...draft.design,accent:'template'}})}>Template color</Button></div><div><Label htmlFor="resume-density">Spacing</Label><select id="resume-density" className="mt-2 h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={draft.design.density} onChange={e=>update({...draft,design:{...draft.design,density:e.target.value as typeof draft.design.density}})}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div><div><h3 className="mb-3 text-sm font-medium">Section order</h3>{order.map((key,index)=><div key={key} className="flex items-center justify-between gap-1 border-b border-border py-2"><span className="text-xs capitalize">{key}</span><div className="flex"><Button size="icon" variant="ghost" aria-label={`Move ${key} earlier`} disabled={index===0} onClick={()=>update({...draft,design:{...draft.design,order:moveItem(order,index,-1)}})}><ArrowUp/></Button><Button size="icon" variant="ghost" aria-label={`Move ${key} later`} disabled={index===order.length-1} onClick={()=>update({...draft,design:{...draft.design,order:moveItem(order,index,1)}})}><ArrowDown/></Button></div></div>)}</div></aside></div>
 </div>;
}
