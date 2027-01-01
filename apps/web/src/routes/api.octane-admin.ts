import { z } from 'zod';
import { apiError,json,readJsonBody,withApi } from '@/lib/api.server';
import { dashboard,endSession,exportLeads,leadStatuses,requestOtp,sameOrigin,sendOtp,sessionCookie,sessionEmail,setLeadStatus,verifyOtp } from '@/lib/octane-admin.server';
const email=z.string().trim().toLowerCase().email().max(254);
const schema=z.discriminatedUnion('type',[
 z.object({type:z.literal('request-code'),email}),
 z.object({type:z.literal('verify-code'),email,code:z.string().regex(/^\d{6}$/)}),
 z.object({type:z.literal('dashboard'),days:z.union([z.literal(1),z.literal(7),z.literal(30)]).default(7),query:z.string().max(200).default(''),status:z.union([z.literal(''),z.enum(leadStatuses)]).default(''),offset:z.number().int().min(0).max(100000).default(0)}),
 z.object({type:z.literal('status'),id:z.string().uuid(),status:z.enum(leadStatuses)}),
 z.object({type:z.literal('export')}),
 z.object({type:z.literal('logout')})
]);
const csv=(value:unknown)=>{let s=String(value??'');if(/^[\s\u0000-\u001f]*[=+@-]/.test(s)||/^[\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
export const loader=()=>apiError(405,'Method not allowed');
export const action=withApi(async({request})=>{
 if(request.method!=='POST'||!sameOrigin(request))return apiError(403,'Invalid request');
 const parsed=schema.safeParse(await readJsonBody<unknown>(request));
 if(!parsed.success)return apiError(400,'Please check the entered details.');
 const v=parsed.data;
 if(v.type==='request-code'){
  const issued=requestOtp(v.email);
  if(issued){try{await sendOtp(v.email,issued.code);}catch{ /* Generic response prevents account discovery. */ }}
  return json({ok:true});
 }
 if(v.type==='verify-code'){
  const token=verifyOtp(v.email,v.code);
  return token?json({ok:true},{headers:{'Set-Cookie':sessionCookie(request,token)}}):apiError(401,'Invalid or expired code. Request a new code if needed.');
 }
 const account=sessionEmail(request);
 if(!account)return apiError(401,'Please sign in.');
 if(v.type==='logout'){endSession(request);return json({ok:true},{headers:{'Set-Cookie':sessionCookie(request,null)}});}
 if(v.type==='dashboard')return json({account,...dashboard(v.days,v.query,v.status,v.offset)});
 if(v.type==='status')return setLeadStatus(v.id,v.status)?json({ok:true}):apiError(404,'Inquiry not found.');
 if(v.type==='export'){
  const fields=['created','name','email','company','website','service','country','message','status','mail'] as const;
  const rows=exportLeads().map(l=>fields.map(f=>csv(f==='created'?new Date(l.created).toISOString():l[f])).join(','));
  return new Response('\ufeff'+[fields.join(','),...rows].join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="octane-inquiries.csv"','Cache-Control':'private, no-store'}});
 }
 return apiError(400,'Invalid request');
});
