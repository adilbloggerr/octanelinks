import { apiError,json,withApi } from '@/lib/api.server';
import { listPosts } from '@/lib/achievements.server';
import { sameOrigin } from '@/lib/octane-admin.server';
export const loader=()=>apiError(405,'Method not allowed');
export const action=withApi(({request})=>request.method==='POST'&&sameOrigin(request)?json({posts:listPosts(true)}):apiError(403,'Invalid request.'));
