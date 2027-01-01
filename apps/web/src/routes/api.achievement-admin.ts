import { z } from 'zod';
import { apiError,json,readFormData,readJsonBody,withApi } from '@/lib/api.server';
import { sessionEmail,sameOrigin } from '@/lib/octane-admin.server';
import { achievementCategories,mediaLimit,mediaChunkSize,youtubeId } from '@/lib/achievements';
import { appendChunk,cancelUpload,deletePost,initUpload,listPosts,savePost,setPublished } from '@/lib/achievements.server';
const id=z.string().uuid();
const schema=z.discriminatedUnion('type',[
 z.object({type:z.literal('list')}),
 z.object({type:z.literal('upload-start'),name:z.string().min(1).max(200),size:z.number().int().min(1).max(mediaLimit)}),
 z.object({type:z.literal('upload-cancel'),id}),
 z.object({type:z.literal('save'),id:id.optional(),title:z.string().trim().min(1).max(160),category:z.enum(achievementCategories),description:z.string().trim().max(5000),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return !isNaN(+d)&&d.toISOString().slice(0,10)===s;}),youtube:z.string().max(500),mediaId:id.nullable(),published:z.boolean()}),
 z.object({type:z.literal('publish'),id,published:z.boolean()}),
 z.object({type:z.literal('delete'),id}),
]);
export const loader=()=>apiError(405,'Method not allowed');
export const action=withApi(async({request})=>{
 if(request.method!=='POST'||!sameOrigin(request))return apiError(403,'Invalid request.');
 const owner=sessionEmail(request);
 if(!owner)return apiError(401,'Please sign in again.');
 if(request.headers.get('content-type')?.startsWith('multipart/form-data')){
  const form=await readFormData(request),parsed=id.safeParse(form.get('id')),offset=Number(form.get('offset')),chunk=form.get('chunk');
  if(!parsed.success||!Number.isSafeInteger(offset)||offset<0||!(chunk instanceof File)||chunk.size>mediaChunkSize)return apiError(400,'Invalid file chunk.');
  return json(appendChunk(owner,parsed.data,offset,Buffer.from(await chunk.arrayBuffer())));
 }
 const result=schema.safeParse(await readJsonBody<unknown>(request));
 if(!result.success)return apiError(400,'Please check the title, date and other details.');
 const v=result.data;
 switch(v.type){
 case 'list':return json({posts:listPosts()});
 case 'upload-start':return json(initUpload(owner,v.name,v.size));
 case 'upload-cancel':cancelUpload(owner,v.id);return json({ok:true});
 case 'save':{
  const youtube=youtubeId(v.youtube);
  if(youtube===null)return apiError(400,'Enter a valid YouTube video link.');
  if(!v.description&&!v.mediaId&&!youtube)return apiError(400,'Add a description, file or video link.');
  return json({post:savePost(owner,{...v,youtube})});
 }
 case 'publish':return setPublished(v.id,v.published)?json({ok:true}):apiError(404,'Post not found.');
 case 'delete':return deletePost(v.id)?json({ok:true}):apiError(404,'Post not found.');
 }
});
