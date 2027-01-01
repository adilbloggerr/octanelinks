import { useEffect,useState } from 'react';
import { Link,useLoaderData } from 'react-router';
import { ArrowUpRight,BriefcaseBusiness,Download } from 'lucide-react';
import { listPosts } from '@/lib/portfolio.server';
import { portfolioMediaUrl,websiteLabel,type PortfolioPost } from '@/lib/portfolio';
import './portfolio.css';
export function meta(){return [{title:'Portfolio | Octane Links'},{name:'robots',content:'noindex,follow'}]}
export function loader(){return {posts:listPosts(true)};}
export function headers({parentHeaders}:{parentHeaders:Headers}){const h=new Headers(parentHeaders);h.set('Cache-Control','no-store, max-age=0');return h;}
function Media({p}:{p:PortfolioPost}){
 if(!p.media)return null;
 const src=portfolioMediaUrl(p.media.id);
 if(p.media.mime.startsWith('image/'))return <a className="portfolio-image" href={src} target="_blank" rel="noreferrer"><img src={src} alt={p.title} loading="lazy"/></a>;
 return <a className="portfolio-document" href={src} download><BriefcaseBusiness size={28}/><span>View project document</span><Download size={20}/></a>;
}
export default function Page(){
 const initial=useLoaderData<typeof loader>(),[posts,setPosts]=useState(initial.posts);
 useEffect(()=>{setPosts(initial.posts);const c=new AbortController();fetch('/api/octane-portfolio',{method:'POST',cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(v=>{if(v?.posts)setPosts(v.posts);}).catch(()=>{});return()=>c.abort();},[initial]);
 return <main><section className="page-intro"><h1>Portfolio</h1></section><section className="section light-section">{posts.length===0?<><p>Details will be added here when approved for publication.</p><Link className="text-link" to="/contact">Contact our team</Link></>:<div className="portfolio-feed">{posts.map(p=><article key={p.id} className="portfolio-card"><Media p={p}/><div className="portfolio-copy"><div className="portfolio-meta"><span>{p.category}</span><time dateTime={p.date}>{new Date(p.date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></div><h2>{p.title}</h2>{p.website&&<a className="portfolio-website" href={p.website} target="_blank" rel="noopener noreferrer">{websiteLabel(p.website)} <ArrowUpRight size={14}/></a>}
 {(p.dr!==null||p.traffic!==null||p.country)&&<dl className="portfolio-metrics">{p.dr!==null&&<div><dt>DR</dt><dd>{p.dr}</dd></div>}{p.traffic!==null&&<div><dt>Monthly traffic</dt><dd>{p.traffic.toLocaleString('en-US')}</dd></div>}{p.country&&<div><dt>Country</dt><dd>{p.country}</dd></div>}</dl>}
 {p.company&&<p className="portfolio-company"><strong>Agency / Company:</strong> {p.company}</p>}{p.description&&<p className="portfolio-description">{p.description}</p>}{p.article&&<a className="portfolio-link" href={p.article} target="_blank" rel="noopener noreferrer">View live article / project <ArrowUpRight size={17}/></a>}</div></article>)}</div>}</section></main>;
}
