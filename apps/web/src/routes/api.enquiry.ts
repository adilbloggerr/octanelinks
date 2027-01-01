import { saveLead, markMail } from '@/lib/octane-admin.server';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { apiError, json, readJsonBody, withApi } from '@/lib/api.server';
import { clientIdentifier } from '@/lib/rate-limit.server';
import { RateLimiterMemory } from 'rate-limiter-flexible';

const limit = new RateLimiterMemory({ points: 5, duration: 600 });
const base = z.object({
 name: z.string().trim().min(1).max(120),
 email: z.string().trim().email().max(254),
 company: z.string().trim().max(200).optional().default(''),
 consent: z.literal(true),
});
const schema=z.discriminatedUnion('kind',[
 base.extend({kind:z.literal('inquiry'),website:z.string().trim().max(300).refine(v=>!v||/^https?:\/\//i.test(v)).optional().default(''),service:z.string().trim().min(1).max(150),country:z.string().trim().min(1).max(120),message:z.string().trim().min(20).max(4700)}),
 base.extend({kind:z.literal('meeting'),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),time:z.string().trim().min(1).max(100),purpose:z.string().trim().min(1).max(4000)})
]);

export const action=withApi(async ({request})=>{
 if(request.method!=='POST') return apiError(405,'Method not allowed');
 const origin=request.headers.get('origin');
 if(origin && new URL(origin).host!==new URL(request.url).host) return apiError(403,'Invalid origin');
 try { await limit.consume(clientIdentifier(request)); } catch { return apiError(429,'Please wait before trying again.'); }
 const parsed=schema.safeParse(await readJsonBody<unknown>(request));
 if(!parsed.success) return apiError(400,'Please check your details and try again.');
 const v=parsed.data;
 let leadId:string|undefined;
 if(v.kind==='inquiry'){try{leadId=saveLead(v);}catch{ /* Existing email delivery remains available if the dashboard store is temporarily unavailable. */ }}
 const finishMail=(ok:boolean)=>{if(leadId){try{markMail(leadId,ok?'sent':'failed');}catch{ /* Do not lose a received enquiry on a status update failure. */ }}};
 const fallback=(status:number,message:string)=>{finishMail(false);return leadId?json({received:true}):apiError(status,message);};
 const host=process.env.SMTP_HOST, user=process.env.SMTP_USER, pass=process.env.SMTP_PASSWORD, from=process.env.SMTP_FROM||user;
 const recipients=(process.env.ENQUIRY_RECIPIENTS||'').split(',').map(x=>x.trim()).filter(Boolean);
 if(!host||!from||!recipients.length||!user||!pass) return fallback(503,'Email service is unavailable. Please contact us directly.');
 const port=Number(process.env.SMTP_PORT||465);
 const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port!==465,auth:{user,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true});
 const lines=['Full name: '+v.name,'Business email: '+v.email,'Company: '+v.company];
 if(v.kind==='inquiry') lines.push('Website: '+v.website,'Service: '+v.service,'Target country: '+v.country,'Project details: '+v.message);
 else lines.push('Preferred date: '+v.date,'Preferred time / zone: '+v.time,'Meeting purpose: '+v.purpose);
 try {
  const receipt=await transport.sendMail({from,to:recipients,replyTo:v.email,subject:v.kind==='meeting'?'Octane Links — Meeting request':'Octane Links — Website enquiry',text:lines.join('\n')});
  if(!receipt.accepted.length) return fallback(502,'Message not accepted. Please contact us directly.');
  finishMail(true);
  return json({received:true});
 } catch { return fallback(502,'Unable to send message. Please try again or use our direct contacts.'); }
 finally {transport.close();}
});
export const loader=()=>apiError(405,'Method not allowed');
