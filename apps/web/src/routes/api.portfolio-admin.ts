import { z } from 'zod';
import { apiError,json,readFormData,readJsonBody,withApi } from '@/lib/api.server';
import { sessionEmail,sameOrigin } from '@/lib/octane-admin.server';
import { portfolioCategories,portfolioMediaLimit,portfolioChunkSize,validPortfolioUrl } from '@/lib/portfolio';
import { appendChunk,cancelUpload,deletePost,initUpload,listPosts,savePost,setPublished } from '@/lib/portfolio.server';
const id=z.string().uuid();
const url=z.string().trim().max(2048).refine(validPortfolioUrl);
const schema=z.discriminatedUnion('type',[
 z.object({type:z.literal('list')}),
 z.object({type:z.literal('upload-start'),name:z.string().min(1).max(200),size:z.number().int().min(1).max(portfolioMediaLimit)}),
 z.object({type:z.literal('upload-cancel'),id}),
 z.object({type:z.literal('save'),id:id.optional(),title:z.string().trim().min(1).max(160),category:z.enum(portfolioCategories),description:z.string().trim().max(5000),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return !isNaN(+d)&&d.toISOString().slice(0,10)===s;}),website:url,article:url,dr:z.number().min(0).max(100).nullable(),traffic:z.number().int().min(0).max(1000000000000).nullable(),country:z.string().trim().max(100),company:z.string().trim().max(160),mediaId:id.nullable(),published:z.boolean()}),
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
  if(!parsed.success||!Number.isSafeInteger(offset)||offset<0||!(chunk instanceof File)||chunk.size>portfolioChunkSize)return apiError(400,'Invalid file chunk.');
  return json(appendChunk(owner,parsed.data,offset,Buffer.from(await chunk.arrayBuffer())));
 }
 const result=schema.safeParse(await readJsonBody<unknown>(request));
 if(!result.success)return apiError(400,'Check the title, date, links and website metrics.');
 const v=result.data;
 switch(v.type){
 case 'list':return json({posts:listPosts()});
 case 'upload-start':return json(initUpload(owner,v.name,v.size));
 case 'upload-cancel':cancelUpload(owner,v.id);return json({ok:true});
 case 'save':{
  if(!v.description&&!v.mediaId&&!v.article&&!v.website&&!v.company)return apiError(400,'Add a project description, media, website, article or company.');
  return json({post:savePost(owner,v)});
 }
 case 'publish':return setPublished(v.id,v.published)?json({ok:true}):apiError(404,'Post not found.');
 case 'delete':return deletePost(v.id)?json({ok:true}):apiError(404,'Post not found.');
 }
});
