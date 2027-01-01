export const achievementCategories = ['Video','Meeting','Certificate','Review','Testimonial','Achievement'] as const;
export const mediaLimit = 200 * 1024 * 1024;
export const mediaChunkSize = 5 * 1024 * 1024;
export const mediaTypes = {
 jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp',
 mp4:'video/mp4', webm:'video/webm', mov:'video/quicktime', pdf:'application/pdf',
} as const;
export type MediaType = typeof mediaTypes[keyof typeof mediaTypes];
export type AchievementMedia = {id:string; name:string; mime:MediaType; size:number};
export type AchievementPost = {id:string; title:string; category:typeof achievementCategories[number]; description:string; date:string; youtube:string; media:AchievementMedia|null; published:boolean; created:number; updated:number};
export const mediaUrl = (id:string) => '/achievement-media/'+id;
export function youtubeId(value:string) {
 if (!value.trim()) return '';
 try {
  const u=new URL(value.trim());
  if(u.protocol!=='https:' || u.username || u.password || u.port) return null;
  let id='';
  if(u.hostname==='youtu.be') id=u.pathname.split('/')[1]||'';
  else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)) {
   id=u.pathname==='/watch'?(u.searchParams.get('v')||''):(/^\/(shorts|embed|live)\//.test(u.pathname)?u.pathname.split('/')[2]||'':'');
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
 } catch{return null;}
}
