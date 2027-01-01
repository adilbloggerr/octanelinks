import { useEffect,useRef } from 'react';
import { useLocation } from 'react-router';
const allowed=new Set(['/','/about','/services','/team','/portfolio','/achievements','/contact','/partnerships']);
export function VisitorAnalytics(){
 const {pathname}=useLocation();
 const state=useRef<{session:string;last:number;page:string}|null>(null);
 useEffect(()=>{
  const page=pathname.replace(/\/$/,'')||'/';
  if(!allowed.has(page)||navigator.doNotTrack==='1'||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl||!globalThis.crypto?.randomUUID)return;
  const now=Date.now();
  if(state.current?.page===page)return;
  const session=state.current&&now-state.current.last<30*60000?state.current.session:crypto.randomUUID();
  state.current={session,last:now,page};
  const ua=navigator.userAgent;
  const device=/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?'Tablet':/Mobile|iPhone|Android/i.test(ua)?'Mobile':'Desktop';
  void fetch('/api/octane-visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),session,page,device}),keepalive:true}).catch(()=>{});
 },[pathname]);
 return null;
}
