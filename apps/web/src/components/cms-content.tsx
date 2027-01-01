import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { cmsDefaults,type CmsData,type CmsPage } from '@/lib/cms';
const Context=createContext<CmsData>(cmsDefaults);
export function CmsProvider({initial,children}:{initial:CmsData;children:ReactNode}){
 const [data,setData]=useState(initial),{pathname}=useLocation();
 useEffect(()=>{setData(initial);},[initial]);
 useEffect(()=>{if(!['/','/about','/services','/team','/contact'].includes(pathname.replace(/\/$/,'')||'/'))return;const c=new AbortController();fetch('/api/octane-content',{method:'POST',cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(d=>{if(d?.home&&d?.team)setData(d);}).catch(()=>{});return()=>c.abort();},[pathname]);
 return <Context.Provider value={data}>{children}</Context.Provider>;
}
export const useCms=()=>useContext(Context);
export function ExtraSections({page}:{page:CmsPage}){
 const {extra}=useCms()[page];
 return <>{extra.map(s=><section className="section light-section cms-extra" key={s.id}><h2>{s.title}</h2>{s.image&&<img src={s.image} alt={s.title} loading="lazy"/>}{s.body&&<p>{s.body}</p>}{s.linkUrl&&<a className="text-link" href={s.linkUrl} target="_blank" rel="noopener noreferrer">{s.linkLabel||'Learn More'} <ArrowUpRight size={16}/></a>}</section>)}</>;
}
