import type { SectionKey } from './schema';
export type HeaderStyle='left'|'center'|'band'|'split'|'rule'|'outline'|'stack'|'compact';
export type SectionStyle='line'|'bar'|'number'|'caps'|'box'|'dot'|'double'|'label';
export interface ResumeTemplate { id:string; name:string; category:string; audience:string; basic:boolean; ats:boolean; layout:'single'|'left-sidebar'|'right-sidebar'|'balanced'; header:HeaderStyle; section:SectionStyle; font:'sans'|'serif'; accent:'ink'|'teal'|'blue'|'berry'|'forest'; order:SectionKey[]; sidebar:SectionKey[]; margin:number; nameSize:number; gap:number; }
const orders: Record<string,SectionKey[]>={ career:['summary','experience','skills','education','projects','certifications','additional'], education:['summary','education','projects','skills','experience','certifications','additional'], tech:['summary','skills','projects','experience','education','certifications','additional'], leadership:['summary','experience','projects','certifications','education','skills','additional'], credentials:['summary','certifications','education','experience','skills','projects','additional'] };
type Row=[string,string,string,ResumeTemplate['layout'],HeaderStyle,SectionStyle,ResumeTemplate['font'],ResumeTemplate['accent'],keyof typeof orders,number,number,number];
const rows:Row[]=[
 ['Classic Professional','Simple & ATS','Experienced','single','left','line','serif','ink','career',42,26,14],
 ['Modern Minimal','Simple & ATS','Experienced','single','split','caps','sans','teal','career',52,24,22],
 ['ATS Standard','Simple & ATS','All industries','single','compact','line','sans','ink','career',38,23,12],
 ['Executive Classic','Simple & ATS','Management','single','center','double','serif','ink','leadership',48,28,18],
 ['Compact Professional','Simple & ATS','Experienced','single','compact','label','sans','blue','career',32,22,10],
 ['Elegant Monochrome','Simple & ATS','Experienced','single','outline','caps','serif','ink','career',46,30,18],
 ['Corporate Clean','Simple & ATS','All industries','single','rule','double','sans','blue','career',44,25,16],
 ['Professional Structured','Simple & ATS','All industries','single','stack','box','sans','ink','career',40,24,15],
 ['Modern Two Column','Modern & Creative','Experienced','left-sidebar','left','caps','sans','teal','career',36,26,16],
 ['Creative Professional','Modern & Creative','Marketing','right-sidebar','band','number','sans','berry','career',38,28,18],
 ['Modern Accent','Modern & Creative','Experienced','single','band','dot','sans','blue','career',44,28,18],
 ['Elegant Sidebar','Modern & Creative','Experienced','left-sidebar','center','double','serif','forest','career',42,25,18],
 ['Bold Header','Modern & Creative','Marketing','single','band','bar','sans','berry','leadership',36,34,18],
 ['Minimalist Grid','Modern & Creative','All industries','balanced','split','box','sans','teal','tech',42,26,16],
 ['Contemporary Executive','Modern & Creative','Management','right-sidebar','outline','label','serif','blue','leadership',44,30,20],
 ['Modern Timeline','Modern & Creative','Experienced','single','rule','number','sans','forest','career',48,27,20],
 ['Fresher Starter','Fresher & Student','Fresher','single','center','line','sans','blue','education',42,25,16],
 ['Graduate Professional','Fresher & Student','Fresher','single','left','double','serif','forest','education',48,28,18],
 ['Internship Resume','Fresher & Student','Fresher','right-sidebar','compact','dot','sans','teal','education',36,24,14],
 ['Campus Placement','Fresher & Student','Fresher','single','stack','bar','sans','blue','education',40,26,14],
 ['Student Portfolio','Fresher & Student','Fresher','balanced','band','number','sans','berry','education',36,28,18],
 ['Entry-Level Modern','Fresher & Student','Fresher','left-sidebar','split','line','sans','forest','education',38,26,16],
 ['Academic Achievement','Fresher & Student','Fresher','single','outline','box','serif','blue','credentials',46,27,20],
 ['Technical Fresher','Fresher & Student','IT & Software','right-sidebar','rule','caps','sans','blue','tech',36,24,14],
 ['Software Developer','Industry Specific','IT & Software','single','split','label','sans','teal','tech',36,26,14],
 ['IT Professional','Industry Specific','IT & Software','left-sidebar','band','box','sans','blue','tech',38,28,16],
 ['Engineering Professional','Industry Specific','Engineering','single','rule','box','sans','forest','tech',42,25,16],
 ['Mechanical Engineer','Industry Specific','Engineering','right-sidebar','stack','line','sans','ink','tech',38,26,16],
 ['Electrical Engineer','Industry Specific','Engineering','balanced','compact','bar','sans','blue','tech',36,25,14],
 ['Civil Engineer','Industry Specific','Engineering','left-sidebar','outline','label','serif','forest','leadership',40,27,16],
 ['Marketing Professional','Industry Specific','Marketing','balanced','left','dot','sans','berry','leadership',38,30,18],
 ['Finance & Accounting','Industry Specific','Finance','single','center','label','serif','blue','credentials',42,26,16],
 ['HR Professional','Industry Specific','Management','right-sidebar','split','double','sans','forest','career',42,26,18],
 ['Sales Executive','Industry Specific','Marketing','left-sidebar','stack','number','sans','teal','leadership',36,28,16],
 ['Senior Management','Experienced & Specialized','Management','single','center','bar','serif','ink','leadership',50,32,22],
 ['Project Manager','Experienced & Specialized','Management','balanced','outline','double','sans','blue','leadership',40,27,18],
 ['Operations Professional','Experienced & Specialized','Management','right-sidebar','left','box','sans','teal','leadership',38,26,16],
 ['Healthcare Professional','Experienced & Specialized','Healthcare','left-sidebar','rule','dot','serif','forest','credentials',42,26,18],
 ['Hospitality Professional','Experienced & Specialized','Other Industries','balanced','center','caps','serif','berry','career',44,28,20],
 ['International Professional','Experienced & Specialized','Experienced','single','split','double','serif','blue','career',50,30,22],
];
export const templates:ResumeTemplate[]=rows.map(([name,category,audience,layout,header,section,font,accent,order,margin,nameSize,gap],index)=>({id:name.toLowerCase().replace(/ & /g,'-').replace(/[^a-z0-9]+/g,'-'),name,category,audience,layout,header,section,font,accent,order:orders[order]??orders['career']??[],sidebar:layout==='balanced'?['skills','education','certifications','additional']:['skills','certifications','additional'],margin,nameSize,gap,basic:index===0||index===2,ats:layout==='single'&&['Simple & ATS','Fresher & Student'].includes(category)}));
export function getTemplate(id:string) { return templates.find(t=>t.id===id)??templates[0] as ResumeTemplate; }
