import { isbot } from 'isbot';
import { z } from 'zod';
import { apiError,json,readJsonBody } from '@/lib/api.server';
import { publicPages,recordPage,sameOrigin } from '@/lib/octane-admin.server';
import { createRateLimiter,clientIdentifier } from '@/lib/rate-limit.server';
const limiter=createRateLimiter({maxRequests:150,windowSeconds:60});
const schema=z.object({id:z.string().uuid(),session:z.string().uuid(),page:z.string().refine(p=>publicPages.includes(p)),device:z.enum(['Mobile','Desktop','Tablet'])});
export const loader=()=>apiError(405,'Method not allowed');
export const action=async({request}:{request:Request})=>{
 if(request.method!=='POST'||!sameOrigin(request))return apiError(403,'Invalid request');
 if(request.headers.get('dnt')==='1'||request.headers.get('sec-gpc')==='1'||isbot(request.headers.get('user-agent')||''))return json({ok:true});
 try {
  if(!await limiter(clientIdentifier(request)))return apiError(429,'Too many requests');
  if(Number(request.headers.get('content-length')||0)>2048)return apiError(413,'Request too large');
  const v=schema.safeParse(await readJsonBody<unknown>(request));
  if(!v.success)return apiError(400,'Invalid event');
  // Use only the country code supplied by the hosting proxy; do not geolocate IP addresses.
  const raw=(request.headers.get(process.env.OCTANE_COUNTRY_HEADER||'cf-ipcountry')||'').toUpperCase();
  const country=/^[A-Z]{2}$/.test(raw)&&!['XX','ZZ','T1'].includes(raw)?raw:'Unknown';
  recordPage(v.data,country);return json({ok:true});
 }catch{return apiError(503,'Analytics unavailable');}
};
