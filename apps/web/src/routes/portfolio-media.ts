import { createReadStream } from 'node:fs';
import { createReadableStreamFromReadable } from '@react-router/node';
import { filePath,publicMedia } from '@/lib/portfolio.server';
import type { LoaderFunctionArgs } from 'react-router';
export function loader({request,params}:LoaderFunctionArgs){
 const id=params.id||'';
 const m=/^[0-9a-f-]{36}$/.test(id)?publicMedia(id):null;
 const headers=new Headers({'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox",'Referrer-Policy':'no-referrer'});
 if(!m)return new Response('Not found',{status:404,headers});
 headers.set('Content-Type',m.mime);
 headers.set('Accept-Ranges','bytes');
 if(m.mime==='application/pdf')headers.set('Content-Disposition','attachment; filename="portfolio-document.pdf"');
 let start=0,end=m.size-1,status=200;
 const range=request.headers.get('Range');
 if(range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(match&&(match[1]||match[2])){
   if(!match[1])start=Math.max(0,m.size-Number(match[2]));else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));}
  }else start=m.size;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=m.size||start>end){headers.set('Content-Range','bytes */'+m.size);return new Response(null,{status:416,headers});}
  status=206;headers.set('Content-Range',`bytes ${start}-${end}/${m.size}`);
 }
 headers.set('Content-Length',String(end-start+1));
 return new Response(request.method==='HEAD'?null:createReadableStreamFromReadable(createReadStream(filePath(id),{start,end})),{status,headers});
}
