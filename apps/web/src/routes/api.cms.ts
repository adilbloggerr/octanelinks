import { apiError,json,withApi } from '@/lib/api.server';
import { publicCms } from '@/lib/cms.server';
import { sameOrigin } from '@/lib/octane-admin.server';
export const loader=()=>apiError(405,'Method not allowed');
export const action=withApi(({request})=>request.method==='POST'&&sameOrigin(request)?json(publicCms()):apiError(403,'Invalid request.'));
