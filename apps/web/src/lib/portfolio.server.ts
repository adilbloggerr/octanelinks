import { DatabaseSync } from 'node:sqlite';
import { chmodSync, mkdirSync, statSync, appendFileSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { type PortfolioPost,type PortfolioMedia,type PortfolioDetails,portfolioMediaTypes as mediaTypes,portfolioMediaLimit as mediaLimit,portfolioChunkSize as mediaChunkSize } from './portfolio';
type MediaType=PortfolioMedia['mime'];
import { apiError } from './api.server';

type Upload=PortfolioMedia & {owner:string;created:number;complete:number};
type Row=Omit<PortfolioPost,'media'|'published'> & {mediaId:string|null;published:number};
type Input=PortfolioDetails & {published:boolean;mediaId:string|null;id?:string};
const root=()=>resolve(process.env.OCTANE_DATA_DIR || join(homedir(),'.octanelinks-admin'),'portfolio');
let database:DatabaseSync|undefined;
function db(){
 if(database)return database;
 const dir=root(); mkdirSync(join(dir,'media'),{recursive:true,mode:0o700}); chmodSync(dir,0o700);
 const file=join(dir,'posts.db');const d=new DatabaseSync(file);chmodSync(file,0o600);
 d.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS uploads (id TEXT PRIMARY KEY, name TEXT NOT NULL, mime TEXT NOT NULL,size INTEGER NOT NULL,owner TEXT NOT NULL,created INTEGER NOT NULL,complete INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,date TEXT NOT NULL,website TEXT NOT NULL,article TEXT NOT NULL,dr REAL,traffic INTEGER,country TEXT NOT NULL,company TEXT NOT NULL,mediaId TEXT UNIQUE REFERENCES uploads(id),published INTEGER NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS published_posts ON posts(published,date,created);`);
 database=d;return d;
}
export const filePath=(id:string)=>join(root(),'media',id);
const upload=(id:string)=>db().prepare('SELECT * FROM uploads WHERE id=?').get(id) as Upload|undefined;
const referenced=(id:string)=>!!db().prepare('SELECT id FROM posts WHERE mediaId=?').get(id);
function removeUpload(id:string){
 if(referenced(id))return;
 db().prepare('DELETE FROM uploads WHERE id=?').run(id);
 try{unlinkSync(filePath(id));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')console.warn('Unable to clean up portfolio media');}
}
function cleanOldUploads(){
 const stale=db().prepare('SELECT id FROM uploads WHERE created<? AND NOT EXISTS(SELECT 1 FROM posts WHERE mediaId=uploads.id)').all(Date.now()-86400000) as {id:string}[];
 for(const {id} of stale) removeUpload(id);
}
function sizeOnDisk(id:string){try{return statSync(filePath(id)).size;}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return 0;throw e;}}
function media(m:Upload|undefined):PortfolioMedia|null{return m?.complete?{id:m.id,name:m.name,mime:m.mime,size:m.size}:null;}
function post(row:Row):PortfolioPost {const {mediaId,published,...rest}=row;return {...rest,published:!!published,media:media(mediaId?upload(mediaId):undefined)};}
export function listPosts(publicOnly=false){
 const rows=db().prepare('SELECT * FROM posts '+(publicOnly?'WHERE published=1 ':'')+'ORDER BY date DESC,created DESC').all() as unknown as Row[];
 return rows.map(row=>{const p=post(row);return publicOnly&&p.media?{...p,media:{...p.media,name:"attachment"}}:p;});
}
export function initUpload(owner:string,name:string,size:number){
 cleanOldUploads();
 const ext=name.split('.').pop()?.toLowerCase() as keyof typeof mediaTypes;
 const mime=mediaTypes[ext];
 if(!Object.hasOwn(mediaTypes,ext)||!mime||size<1||size>mediaLimit)throw apiError(400,'Choose a supported image or PDF up to 20 MB.');
 const used=(db().prepare('SELECT COALESCE(SUM(size),0) AS total FROM uploads').get() as {total:number}).total;
 const quota=Number(process.env.OCTANE_PORTFOLIO_QUOTA_BYTES)||1024*1024*1024;
 if(used+size>quota)throw apiError(507,'Media storage is full. Remove unused media before uploading more.');
 const outstanding=(db().prepare('SELECT COUNT(*) AS total FROM uploads WHERE owner=? AND NOT EXISTS(SELECT 1 FROM posts WHERE mediaId=uploads.id)').get(owner) as {total:number}).total;
 if(outstanding>=5)throw apiError(409,'Too many unfinished uploads. Cancel an upload or try later.');
 const id=randomUUID();
 db().prepare('INSERT INTO uploads VALUES(?,?,?,?,?,?,0)').run(id,name,mime,size,owner,Date.now());
 return {id,mime};
}
function matchesType(bytes:Buffer,mime:MediaType){
 if(mime==='image/jpeg')return bytes.subarray(0,3).equals(Buffer.from([255,216,255]));
 if(mime==='image/png')return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(mime==='image/webp')return bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(mime==='application/pdf')return bytes.toString('ascii',0,5)==='%PDF-';
 return false;
}
export function appendChunk(owner:string,id:string,offset:number,bytes:Buffer){
 const d=db();d.exec('BEGIN IMMEDIATE');
 try{
  const m=upload(id);
  if(!m||m.owner!==owner||referenced(id))throw apiError(404,'Upload not found.');
  const current=sizeOnDisk(id);
  if(offset!==current||m.complete||!bytes.length||bytes.length>mediaChunkSize||current+bytes.length>m.size)throw apiError(409,'Upload interrupted. Please restart the upload.');
  if(offset===0&&!matchesType(bytes,m.mime))throw apiError(400,'This file does not match its selected media format.');
  appendFileSync(filePath(id),bytes,{mode:0o600});
  const received=current+bytes.length;
  if(received===m.size)d.prepare('UPDATE uploads SET complete=1 WHERE id=?').run(id);
  d.exec('COMMIT');return {received,complete:received===m.size};
 }catch(e){d.exec('ROLLBACK');throw e;}
}
export function cancelUpload(owner:string,id:string){
 const m=upload(id);
 if(m?.owner===owner&&!referenced(id))removeUpload(id);
}
export function savePost(owner:string,v:Input){
 const d=db(),old=v.id?d.prepare('SELECT * FROM posts WHERE id=?').get(v.id) as Row|undefined:undefined;
 if(v.id&&!old)throw apiError(404,'Post not found.');
 if(v.mediaId){
  const m=upload(v.mediaId);
  if(!m?.complete||sizeOnDisk(m.id)!==m.size||(old?.mediaId!==m.id&&(m.owner!==owner||referenced(m.id))))throw apiError(400,'Please complete the media upload first.');
 }
 const id=old?.id||randomUUID(),now=Date.now();
 d.prepare(`INSERT INTO posts VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,category=excluded.category,description=excluded.description,date=excluded.date,website=excluded.website,article=excluded.article,dr=excluded.dr,traffic=excluded.traffic,country=excluded.country,company=excluded.company,mediaId=excluded.mediaId,published=excluded.published,updated=excluded.updated`).run(id,v.title,v.category,v.description,v.date,v.website,v.article,v.dr,v.traffic,v.country,v.company,v.mediaId,v.published?1:0,old?.created||now,now);
 if(old?.mediaId&&old.mediaId!==v.mediaId)removeUpload(old.mediaId);
 return post(d.prepare('SELECT * FROM posts WHERE id=?').get(id) as Row);
}
export function setPublished(id:string,published:boolean){
 return !!db().prepare('UPDATE posts SET published=?,updated=? WHERE id=?').run(published?1:0,Date.now(),id).changes;
}
export function deletePost(id:string){
 const old=db().prepare('SELECT mediaId FROM posts WHERE id=?').get(id) as {mediaId:string|null}|undefined;
 if(!old)return false;
 db().prepare('DELETE FROM posts WHERE id=?').run(id);
 if(old.mediaId)removeUpload(old.mediaId);
 return true;
}
export function publicMedia(id:string){
 const m=db().prepare('SELECT uploads.* FROM uploads JOIN posts ON posts.mediaId=uploads.id WHERE uploads.id=? AND uploads.complete=1 AND posts.published=1').get(id) as Upload|undefined;
 if(!m||sizeOnDisk(id)!==m.size)return null;
 return media(m);
}
