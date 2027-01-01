import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { siteOrigin } from './site-origin.server';

export const adminEmails = ['adil@octanelinks.com', 'bilal@octanelinks.com'];
export const leadStatuses = ['New', 'Contacted', 'In Progress', 'Closed'] as const;
export const publicPages = ['/', '/about', '/services', '/team', '/portfolio', '/achievements', '/contact', '/partnerships'];
type LeadStatus = typeof leadStatuses[number];
let database: DatabaseSync | undefined;
function db() {
 if (database) return database;
 // Outside the release/build directory, so GitHub deployments do not replace the records.
 const dir = resolve(process.env.OCTANE_DATA_DIR || join(homedir(), '.octanelinks-admin'));
 mkdirSync(dir, {recursive:true,mode:0o700});
 chmodSync(dir,0o700);
 const file=join(dir,'dashboard.db');
 const d=new DatabaseSync(file);
 chmodSync(file,0o600);
 d.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY,created INTEGER NOT NULL,name TEXT NOT NULL,email TEXT NOT NULL,company TEXT NOT NULL,website TEXT NOT NULL,service TEXT NOT NULL,country TEXT NOT NULL,message TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'New',mail TEXT NOT NULL DEFAULT 'pending');
 CREATE INDEX IF NOT EXISTS leads_created ON leads(created);
 CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY,session TEXT NOT NULL,created INTEGER NOT NULL,page TEXT NOT NULL,device TEXT NOT NULL,country TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS visits_created ON visits(created);
 CREATE TABLE IF NOT EXISTS codes (email TEXT PRIMARY KEY,digest TEXT NOT NULL,expires INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS code_requests (email TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);
 `);
 d.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('secret',?),('started',?)").run(randomBytes(32).toString('hex'),String(Date.now()));
 database=d;
 return d;
}
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
function digest(value:string) {
 const secret=(db().prepare("SELECT value FROM settings WHERE key='secret'").get() as {value:string}).value;
 return createHmac('sha256',secret).update(value).digest('hex');
}
export function sameOrigin(request:Request) {
 const origin=request.headers.get('origin');
 return !!origin && origin===siteOrigin(request) && request.headers.get('sec-fetch-site')!=='cross-site';
}
export function saveLead(v:{name:string;email:string;company:string;website:string;service:string;country:string;message:string}) {
 const id=randomUUID();
 db().prepare('INSERT INTO leads(id,created,name,email,company,website,service,country,message) VALUES(?,?,?,?,?,?,?,?,?)').run(id,Date.now(),v.name,v.email,v.company,v.website,v.service,v.country,v.message);
 return id;
}
export function markMail(id:string,state:'sent'|'failed') {
 db().prepare('UPDATE leads SET mail=? WHERE id=?').run(state,id);
}
export function recordPage(input:{id:string;session:string;page:string;device:string},country:string) {
 const d=db(), now=Date.now();
 // No visitor IP, URL query, referrer, cookies or identifiable browser fingerprint is stored.
 d.prepare('INSERT OR IGNORE INTO visits VALUES(?,?,?,?,?,?)').run(input.id,hash(input.session),now,input.page,input.device,country);
 if (randomInt(100)===0) d.prepare('DELETE FROM visits WHERE created < ?').run(now-90*86400000);
}
export function requestOtp(email:string): {code:string}|null {
 if (!adminEmails.includes(email)) return null;
 const d=db(),now=Date.now();
 d.prepare('DELETE FROM code_requests WHERE created < ?').run(now-3600000);
 const limits=d.prepare('SELECT COUNT(*) AS count,MAX(created) AS last FROM code_requests WHERE email=?').get(email) as {count:number;last:number|null};
 if(limits.count>=4 || (limits.last && now-limits.last<60000)) return null;
 const code=String(randomInt(0,1000000)).padStart(6,'0');
 d.prepare('INSERT INTO code_requests VALUES(?,?)').run(email,now);
 d.prepare('INSERT INTO codes VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET digest=excluded.digest,expires=excluded.expires,attempts=0').run(email,digest(email+':'+code),now+600000);
 return {code};
}
export async function sendOtp(email:string,code:string) {
 const {SMTP_HOST:host,SMTP_USER:user,SMTP_PASSWORD:pass,SMTP_FROM:from,SMTP_PORT:portRaw}=process.env;
 if(!host||!user||!pass) throw new Error('Admin email service unavailable');
 const port=Number(portRaw||465);
 const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port!==465,auth:{user,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true});
 try {
  const receipt=await transport.sendMail({from:from||user,to:email,subject:'Octane Links admin sign-in code',text:`Your Octane Links admin verification code is ${code}. It expires in 10 minutes. Do not share this code. If you did not request it, ignore this email.`});
  if(!receipt.accepted.length) throw new Error('Admin email not accepted');
 } finally {transport.close();}
}
export function verifyOtp(email:string,code:string) {
 if(!adminEmails.includes(email)) return null;
 const d=db(),now=Date.now();
 const row=d.prepare('SELECT digest,expires,attempts FROM codes WHERE email=?').get(email) as {digest:string;expires:number;attempts:number}|undefined;
 if(!row||row.expires<=now||row.attempts>=5) return null;
 d.prepare('UPDATE codes SET attempts=attempts+1 WHERE email=?').run(email);
 if(!timingSafeEqual(Buffer.from(row.digest,'hex'),Buffer.from(digest(email+':'+code),'hex'))) return null;
 // One successful use only.
 d.prepare('DELETE FROM codes WHERE email=?').run(email);
 d.prepare('DELETE FROM sessions WHERE expires<=?').run(now);
 const token=randomBytes(32).toString('hex');
 d.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),email,now+12*3600000);
 return token;
}
const cookieName='octane_admin';
const getToken=(request:Request)=>request.headers.get('cookie')?.match(/(?:^|;\s*)octane_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
export function sessionEmail(request:Request) {
 const token=getToken(request);
 if(!token) return null;
 const row=db().prepare('SELECT email FROM sessions WHERE token=? AND expires>?').get(hash(token),Date.now()) as {email:string}|undefined;
 return row&&adminEmails.includes(row.email)?row.email:null;
}
export function sessionCookie(request:Request,token:string|null) {
 return `${cookieName}=${token||''}; Path=/api/octane-admin; HttpOnly; SameSite=Strict; Max-Age=${token?43200:0}${siteOrigin(request).startsWith('https:')?'; Secure':''}`;
}
export function endSession(request:Request) {
 const token=getToken(request);
 if(token) db().prepare('DELETE FROM sessions WHERE token=?').run(hash(token));
}
export type Lead={id:string;created:number;name:string;email:string;company:string;website:string;service:string;country:string;message:string;status:LeadStatus;mail:string};
export function setLeadStatus(id:string,status:LeadStatus) {
 return db().prepare('UPDATE leads SET status=? WHERE id=?').run(status,id).changes>0;
}
export function dashboard(days:number,query:string,status:string,offset:number) {
 const d=db(),now=Date.now(),today=new Date(now);
 today.setUTCHours(0,0,0,0);
 const start=today.getTime()-(days-1)*86400000;
 d.prepare('DELETE FROM visits WHERE created < ?').run(now-90*86400000);
 const totals=d.prepare('SELECT COUNT(*) AS views,COUNT(DISTINCT session) AS visits FROM visits WHERE created>=?').get(start);
 const trend=d.prepare("SELECT strftime('%Y-%m-%d',created/1000,'unixepoch') AS day,COUNT(*) AS views,COUNT(DISTINCT session) AS visits FROM visits WHERE created>=? GROUP BY day ORDER BY day").all(start);
 const groups=(column:'page'|'device'|'country')=>d.prepare(`SELECT ${column} AS label,COUNT(*) AS views,COUNT(DISTINCT session) AS visits FROM visits WHERE created>=? GROUP BY ${column} ORDER BY visits DESC,views DESC`).all(start);
 const pattern='%'+query+'%';
 const where="WHERE (?='' OR status=?) AND (?='' OR name LIKE ? OR email LIKE ? OR company LIKE ? OR service LIKE ?)";
 const args=[status,status,query,pattern,pattern,pattern,pattern];
 const leads=d.prepare(`SELECT * FROM leads ${where} ORDER BY created DESC LIMIT 50 OFFSET ?`).all(...args,offset);
 const found=d.prepare(`SELECT COUNT(*) AS total FROM leads ${where}`).get(...args) as {total:number};
 const leadCounts=d.prepare('SELECT status,COUNT(*) AS total FROM leads GROUP BY status').all();
 return {totals,trend,pages:groups('page'),devices:groups('device'),countries:groups('country'),leads,found:found.total,leadCounts,started:Number((d.prepare("SELECT value FROM settings WHERE key='started'").get() as {value:string}).value)};
}
export function exportLeads() {return db().prepare('SELECT * FROM leads ORDER BY created DESC').all() as unknown as Lead[];}
