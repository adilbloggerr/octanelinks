import { DatabaseSync } from 'node:sqlite';
import { chmodSync,mkdirSync,writeFileSync,unlinkSync,statSync,readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join,resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { cmsDefaults,cmsPages,cmsSchemas,collectMedia,cmsMediaLimit,type CmsData,type CmsPage } from './cms';
import { apiError } from './api.server';
const root=()=>resolve(process.env.OCTANE_DATA_DIR||join(homedir(),'.octanelinks-admin'),'content');
let database:DatabaseSync|undefined;
function db(){
 if(database)return database;
 const dir=root();mkdirSync(join(dir,'media'),{recursive:true,mode:0o700});chmodSync(dir,0o700);
 const file=join(dir,'content.db');const d=new DatabaseSync(file);chmodSync(file,0o600);
 d.exec(`PRAGMA journal_mode=WAL;PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS pages (page TEXT PRIMARY KEY,published TEXT,draft TEXT,publishedAt INTEGER,draftAt INTEGER);
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,mime TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL);`);
 database=d;return d;
}
type Row={page:CmsPage;published:string|null;draft:string|null;publishedAt:number|null;draftAt:number|null};
function rows(){return db().prepare('SELECT * FROM pages').all() as unknown as Row[];}
function validated<P extends CmsPage>(page:P,raw:string|null|undefined):CmsData[P]{
 if(!raw)return cmsDefaults[page];
 try{const result=cmsSchemas[page].safeParse(JSON.parse(raw));if(result.success)return result.data as CmsData[P];}catch{}
 return cmsDefaults[page];
}
export function publicCms():CmsData{
 const data=structuredClone(cmsDefaults);
 try{for(const r of rows())if(cmsPages.includes(r.page))Object.assign(data,{[r.page]:validated(r.page,r.published)});}catch(e){console.warn('CMS unavailable; serving approved content');}
 return data;
}
export function adminCms(page:CmsPage){
 const row=db().prepare('SELECT * FROM pages WHERE page=?').get(page) as Row|undefined;
 return {published:validated(page,row?.published),draft:row?.draft?validated(page,row.draft):null,publishedAt:row?.publishedAt??null,draftAt:row?.draftAt??null};
}
export const cmsMediaFile=(id:string)=>join(root(),'media',id);
function mediaRow(id:string){return db().prepare('SELECT * FROM media WHERE id=?').get(id) as {id:string;mime:string;size:number;created:number}|undefined;}
const isReferenced=(id:string,includeDraft:boolean)=>rows().some(r=>[r.published,...(includeDraft?[r.draft]:[])].some(raw=>raw&&collectMedia(JSON.parse(raw)).has(id)));
function cleanMedia(){
 const stale=db().prepare('SELECT id FROM media WHERE created<?').all(Date.now()-86400000) as {id:string}[];
 for(const {id} of stale)if(!isReferenced(id,true)){db().prepare('DELETE FROM media WHERE id=?').run(id);try{unlinkSync(cmsMediaFile(id));}catch{}}
}
export function storeImage(bytes:Buffer){
 if(!bytes.length||bytes.length>cmsMediaLimit)throw apiError(413,'Images must be 5 MB or smaller.');
 let mime='';
 if(bytes.subarray(0,3).equals(Buffer.from([255,216,255])))mime='image/jpeg';
 else if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';
 else if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')mime='image/webp';
 if(!mime)throw apiError(400,'Choose a JPG, PNG or WebP image.');
 cleanMedia();
 const used=(db().prepare('SELECT COALESCE(SUM(size),0) AS total FROM media').get() as {total:number}).total;
 if(used+bytes.length>1024*1024*1024)throw apiError(507,'Website image storage is full.');
 const id=randomUUID();
 writeFileSync(cmsMediaFile(id),bytes,{mode:0o600,flag:'wx'});
 try{db().prepare('INSERT INTO media VALUES(?,?,?,?)').run(id,mime,bytes.length,Date.now());}catch(e){try{unlinkSync(cmsMediaFile(id));}catch{}throw e;}
 return {url:'/content-media/'+id,id};
}
export function saveCms(page:CmsPage,raw:unknown,publish:boolean){
 const parsed=cmsSchemas[page].safeParse(raw);
 if(!parsed.success)throw apiError(400,'Please check required fields and links. '+parsed.error.issues.slice(0,3).map(x=>x.path.join('.')+': '+x.message).join('; '));
 for(const id of collectMedia(parsed.data))if(!mediaRow(id)||!statSync(cmsMediaFile(id)).isFile())throw apiError(400,'One image is missing. Upload it again.');
 const value=JSON.stringify(parsed.data),now=Date.now();
 if(publish)db().prepare('INSERT INTO pages VALUES(?,?,NULL,?,NULL) ON CONFLICT(page) DO UPDATE SET published=excluded.published,publishedAt=excluded.publishedAt,draft=NULL,draftAt=NULL').run(page,value,now);
 else db().prepare('INSERT INTO pages VALUES(?,NULL,?,NULL,?) ON CONFLICT(page) DO UPDATE SET draft=excluded.draft,draftAt=excluded.draftAt').run(page,value,now);
 return adminCms(page);
}
export function readImage(id:string,privatePreview=false){
 if(!/^[a-f0-9-]{36}$/.test(id))return null;
 const m=mediaRow(id);if(!m||(!privatePreview&&!isReferenced(id,false)))return null;
 try{const bytes=readFileSync(cmsMediaFile(id));if(bytes.length!==m.size)return null;return {bytes,mime:m.mime};}catch{return null;}
}
