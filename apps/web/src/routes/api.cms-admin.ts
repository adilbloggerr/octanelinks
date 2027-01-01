import {z} from 'zod';
import { apiError,json,readFormData,readJsonBody,withApi } from '@/lib/api.server';
import { sameOrigin,sessionEmail } from '@/lib/octane-admin.server';
import { cmsPages,cmsMediaLimit } from '@/lib/cms';
import { adminCms,saveCms,storeImage,readImage } from '@/lib/cms.server';
const schema=z.discriminatedUnion('type',[z.object({type:z.literal('load'),page:z.enum(cmsPages)}),z.object({type:z.literal('save'),page:z.enum(cmsPages),content:z.unknown(),publish:z.boolean()}),z.object({type:z.literal('preview'),id:z.string().uuid()})]);
export const loader=()=>apiError(405,'Method not allowed');
export const action=withApi(async({request})=>{
 if(request.method!=='POST'||!sameOrigin(request))return apiError(403,'Invalid request.');
 if(!sessionEmail(request))return apiError(401,'Please sign in again.');
 if(request.headers.get('content-type')?.startsWith('multipart/form-data')){
  const f=await readFormData(request),image=f.get('image');
  if(!(image instanceof File)||image.size>cmsMediaLimit)return apiError(400,'Select an image of 5 MB or less.');
  return json(storeImage(Buffer.from(await image.arrayBuffer())));
 }
 const parsed=schema.safeParse(await readJsonBody(request));if(!parsed.success)return apiError(400,'Invalid editor request.');
 const v=parsed.data;
 if(v.type==='load')return json(adminCms(v.page));
 if(v.type==='save')return json(saveCms(v.page,v.content,v.publish));
 const image=readImage(v.id,true);
 return image?new Response(new Uint8Array(image.bytes),{headers:{'Content-Type':image.mime,'Cache-Control':'private, no-store'}}):apiError(404,'Image not found.');
});
