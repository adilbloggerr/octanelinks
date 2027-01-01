import { useEffect,useState } from 'react';
import { Link,useLoaderData } from 'react-router';
import { Award,Download } from 'lucide-react';
import { listPosts } from '@/lib/achievements.server';
import { mediaUrl,type AchievementPost } from '@/lib/achievements';
import './achievements.css';
export function meta(){return [{title:'Achievements | Octane Links'},{name:'robots',content:'noindex,follow'}]}
export function loader(){return {posts:listPosts(true)};}
export function headers({parentHeaders}:{parentHeaders:Headers}){const h=new Headers(parentHeaders);h.set('Cache-Control','no-store, max-age=0');return h;}
function PostMedia({p}:{p:AchievementPost}){
 const [failed,setFailed]=useState(false);
 if(p.youtube)return <iframe className="achievement-video" src={'https://www.youtube-nocookie.com/embed/'+p.youtube} title={p.title} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>;
 if(!p.media)return null;
 const src=mediaUrl(p.media.id);
 if(p.media.mime.startsWith('image/'))return <a className="achievement-image" href={src} target="_blank" rel="noreferrer"><img src={src} alt={p.title} loading="lazy"/></a>;
 if(p.media.mime.startsWith('video/'))return <><video className="achievement-video" src={src} controls preload="metadata" playsInline onError={()=>setFailed(true)}>{/* Native controls for supported formats. */}</video>{failed&&<a className="achievement-document" href={src} download><Download size={18}/> Download video (this browser cannot play the format)</a>}</>;
 return <a className="achievement-document" href={src} download><Award size={34}/><span>View certificate / document</span><Download size={20}/></a>;
}
export default function Page(){
 const initial=useLoaderData<typeof loader>(),[posts,setPosts]=useState(initial.posts);
 useEffect(()=>{setPosts(initial.posts);const c=new AbortController();fetch('/api/octane-achievements',{method:'POST',cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(v=>{if(v?.posts)setPosts(v.posts);}).catch(()=>{});return()=>c.abort();},[initial]);
 return <main><section className="page-intro"><h1>Achievements</h1></section><section className="section light-section">{posts.length===0?<><p>Details will be added here when approved for publication.</p><Link className="text-link" to="/contact">Contact our team</Link></>:<div className="achievement-feed">{posts.map(p=><article key={p.id} className="achievement-card"><PostMedia key={p.media?.id||p.youtube} p={p}/><div className="achievement-content"><div className="achievement-meta"><span>{p.category}</span><time dateTime={p.date}>{new Date(p.date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></div><h2>{p.title}</h2>{p.description&&<p>{p.description}</p>}</div></article>)}</div>}</section></main>;
}
