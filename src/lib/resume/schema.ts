import { z } from 'zod';
const text = z.string().max(20000);
export const entrySchema = z.object({ id: z.string(), title: text, organization: text, location: text, start: text, end: text, current: z.boolean(), detail: text, url: text, subtitle: text.optional(), achievements: text.optional(), grade: text.optional() });
export const sectionKeys = ['summary','experience','education','skills','projects','certifications','additional'] as const;
export type SectionKey = typeof sectionKeys[number];
export const resumeSchema = z.object({
 personal: z.object({ name: text, title: text, email: text, phone: text, location: text, linkedin: text, github: text, website: text, portfolio: text, photo: z.string().max(3000000) }),
 summary: text, objective: text,
 experience: z.array(entrySchema).max(60), education: z.array(entrySchema).max(60), projects: z.array(entrySchema).max(60), certifications: z.array(entrySchema).max(60),
 skills: z.object({ technical: text, soft: text, industry: text, tools: text }),
 additional: z.array(z.object({ id: z.string(), title: text, detail: text })).max(30),
});
export type ResumeData = z.infer<typeof resumeSchema>;
export type ResumeEntry = z.infer<typeof entrySchema>;
export const designSchema = z.object({ font: z.enum(['template','sans','serif']).default('template'), accent: z.enum(['template','ink','teal','blue','berry','forest']).default('template'), density: z.enum(['comfortable','compact']).default('comfortable'), order: z.array(z.enum(sectionKeys)).max(7).default([]) });
export type ResumeDesign = z.infer<typeof designSchema>;
export const defaultDesign = (): ResumeDesign => ({ font: 'template', accent: 'template', density: 'comfortable', order: [] });
export function emptyEntry(): ResumeEntry { return { id: crypto.randomUUID(), title:'',organization:'',location:'',start:'',end:'',current:false,detail:'',url:'' }; }
export function blankResume(): ResumeData { return { personal:{name:'',title:'',email:'',phone:'',location:'',linkedin:'',github:'',website:'',portfolio:'',photo:''},summary:'',objective:'',experience:[],education:[],projects:[],certifications:[],skills:{technical:'',soft:'',industry:'',tools:''},additional:[] }; }
export function sampleResume(): ResumeData {
 const data=blankResume();
 data.personal={...data.personal,name:'Ananya Sharma',title:'Software Engineer',email:'ananya@example.com',phone:'+91 90000 00000',location:'Pune, India',linkedin:'linkedin.com/in/ananya-sharma',github:'github.com/ananya'};
 data.summary='Software engineer focused on reliable, accessible digital products. Experienced in collaborating with cross-functional teams and translating business needs into maintainable applications.';
 data.experience=[{id:'sample-work',title:'Software Engineer',organization:'Example Technologies',location:'Pune',start:'2022',end:'Present',current:true,detail:'Developed accessible web applications with React and TypeScript.\nCollaborated with product and design teams to improve customer workflows.\nMaintained automated tests and reviewed code for reliability.',url:''}];
 data.education=[{id:'sample-edu',title:'B.Tech in Computer Science',organization:'Example Institute of Technology',location:'Pune',start:'2018',end:'2022',current:false,detail:'Graduated with distinction. Coursework in algorithms, databases and software engineering.',url:''}];
 data.skills={technical:'TypeScript, JavaScript, React, SQL',soft:'Collaboration, Communication, Problem solving',industry:'Software development',tools:'Git, PostgreSQL, Figma'};
 data.projects=[{id:'sample-project',title:'Community Job Portal',organization:'React · TypeScript · PostgreSQL',location:'',start:'',end:'',current:false,detail:'Built a searchable job portal with accessible forms and a mobile-friendly interface.',url:'github.com/ananya/job-portal'}];
 data.certifications=[{id:'sample-cert',title:'Cloud Fundamentals',organization:'Example Learning Academy',location:'',start:'2023',end:'',current:false,detail:'Fundamentals of cloud services and application deployment.',url:''}];
 data.additional=[{id:'sample-lang',title:'Languages',detail:'English, Hindi, Marathi'}];return data;
}
export function completeness(data: ResumeData) { return Math.round([data.personal.name,data.personal.email||data.personal.phone,data.summary||data.objective,data.education.length,data.experience.length||data.projects.length,Object.values(data.skills).some(Boolean)].filter(Boolean).length/6*100); }
export const DRAFT_KEY='jaydev-resume-draft-v1';
export interface ResumeDraft { id?: string; owner?: string; title: string; templateId: string; data: ResumeData; design: ResumeDesign; version?: number }
export function readDraft(raw: string | null): ResumeDraft | null { try { if(!raw)return null; const p=JSON.parse(raw); return { ...p, data:resumeSchema.parse(p.data),design:designSchema.parse(p.design),title:z.string().min(1).max(120).parse(p.title),templateId:z.string().parse(p.templateId) }; } catch {return null;} }
