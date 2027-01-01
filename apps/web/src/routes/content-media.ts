import type { LoaderFunctionArgs } from 'react-router';
import { readImage } from '@/lib/cms.server';
export function loader({request,params}:LoaderFunctionArgs){
 const m=readImage(params.id||'');
 const headers=new Headers({'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox"});
 if(!m)return new Response('Not found',{status:404,headers});
 headers.set('Content-Type',m.mime);headers.set('Content-Length',String(m.bytes.length));
 return new Response(request.method==='HEAD'?null:new Uint8Array(m.bytes),{headers});
}
