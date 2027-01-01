import { useEffect,useRef,useState } from 'react';
import { BriefcaseBusiness, ExternalLink, ImagePlus, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { portfolioCategories,portfolioChunkSize as mediaChunkSize,portfolioMediaLimit as mediaLimit,portfolioMediaTypes as mediaTypes,portfolioMediaUrl as mediaUrl,validPortfolioUrl,type PortfolioPost,type PortfolioMedia } from '@/lib/portfolio';
import './achievement-manager.css';

const api='/api/octane-admin/portfolio';
async function request(body:Record<string,unknown>|FormData){
 const multipart=body instanceof FormData;
 const r=await fetch(api,{method:'POST',credentials:'same-origin',cache:'no-store',...(multipart?{}:{headers:{'Content-Type':'application/json'}}),body:multipart?body:JSON.stringify(body)});
 const result=await r.json().catch(()=>null);
 if(!r.ok)throw new Error(result?.error||'Request failed. Please try again.');
 return result;
}
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const empty=()=>({title:'',category:'Live Article' as PortfolioPost['category'],description:'',date:today(),website:'',article:'',dr:'',traffic:'',country:'',company:''});
const size=(n:number)=>n<1024*1024?Math.ceil(n/1024)+' KB':(n/1024/1024).toFixed(1)+' MB';
export default function PortfolioManager(){
 const [posts,setPosts]=useState<PortfolioPost[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [editor,setEditor]=useState(false),[editing,setEditing]=useState<PortfolioPost|null>(null),[fields,setFields]=useState(empty),[existing,setExisting]=useState<PortfolioMedia|null>(null),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState<number|null>(null),[filter,setFilter]=useState('All'),[search,setSearch]=useState('');
 const editorRef=useRef<HTMLDivElement>(null),fileRef=useRef<HTMLInputElement>(null),lock=useRef(false);
 const load=async()=>{setLoading(true);try{setPosts((await request({type:'list'})).posts);setError('');}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 useEffect(()=>{void load();},[]);
 useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
 const begin=(p:PortfolioPost|null)=>{setEditing(p);setFields(p?{title:p.title,category:p.category,description:p.description,date:p.date,website:p.website,article:p.article,dr:p.dr===null?'':String(p.dr),traffic:p.traffic===null?'':String(p.traffic),country:p.country,company:p.company}:empty());setExisting(p?.media||null);setFile(null);setError('');setNotice('');setEditor(true);setTimeout(()=>editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'}),50);};
 const close=()=>{setEditor(false);setFile(null);setExisting(null);setError('');};
 const selectFile=(f:File|undefined)=>{
  if(!f)return;
  const ext=f.name.split('.').pop()?.toLowerCase()||'';
  if(!Object.hasOwn(mediaTypes,ext)||!f.size||f.size>mediaLimit){setError('Choose JPG, PNG, WebP or PDF up to 20 MB.');if(fileRef.current)fileRef.current.value='';return;}
  setError('');setFile(f);setExisting(null);
 };
 const save=async(published:boolean)=>{
  if(lock.current)return;
  setError('');setNotice('');
  if(!fields.title.trim()||!fields.date){setError('Please enter a title and date.');return;}
  if(!fields.description.trim()&&!file&&!existing&&!fields.website.trim()&&!fields.article.trim()&&!fields.company.trim()){setError('Add a description, image, website, article or company.');return;}
  if(!validPortfolioUrl(fields.website.trim())||!validPortfolioUrl(fields.article.trim())){setError('Enter valid website and article links beginning with https:// or http://.');return;}
  const dr=fields.dr.trim()===''?null:Number(fields.dr),traffic=fields.traffic.trim()===''?null:Number(fields.traffic);
  if((dr!==null&&(!Number.isFinite(dr)||dr<0||dr>100))||(traffic!==null&&(!Number.isSafeInteger(traffic)||traffic<0||traffic>1000000000000))){setError('DR must be between 0 and 100. Monthly traffic must be a whole number of 0 or more.');return;}
  lock.current=true;setBusy(true);let pending:string|undefined;
  try{
   let attachment=existing?.id||null;
   if(file){
    setProgress(0);
    pending=(await request({type:'upload-start',name:file.name,size:file.size})).id;
    for(let offset=0;offset<file.size;offset+=mediaChunkSize){
     const form=new FormData();form.set('id',pending!);form.set('offset',String(offset));form.set('chunk',file.slice(offset,offset+mediaChunkSize),'chunk');
     const result=await request(form);setProgress(Math.round(result.received/file.size*100));
    }
    attachment=pending!;
   }
   await request({type:'save',...(editing?{id:editing.id}:{}),...fields,dr,traffic,mediaId:attachment,published});
   pending=undefined;close();await load();setNotice(published?'Published successfully. It is now visible on the public Portfolio page.':'Saved as a private draft.');
  }catch(e){
   if(pending)try{await request({type:'upload-cancel',id:pending});}catch{}
   setError((e as Error).message);
  }finally{lock.current=false;setBusy(false);setProgress(null);}
 };
 const change=async(p:PortfolioPost,remove=false)=>{
  if(lock.current)return;
  if(remove&&!window.confirm('Delete "'+p.title+'"? This removes the post and its uploaded file permanently.'))return;
  lock.current=true;setBusy(true);setNotice('');setError('');
  try{await request(remove?{type:'delete',id:p.id}:{type:'publish',id:p.id,published:!p.published});if(editing?.id===p.id)close();await load();setNotice(remove?'Post deleted.':p.published?'Post unpublished. It is now a draft.':'Post published successfully.');}catch(e){setError((e as Error).message);}finally{lock.current=false;setBusy(false);}
 };
 const shown=posts.filter(p=>(filter==='All'||(filter==='Published'?p.published:!p.published))&&(!search||[p.title,p.category,p.description,p.website,p.article,p.company,p.country].some(s=>s.toLowerCase().includes(search.toLowerCase()))));
 return <div className="oa-achievements">
  <div className="oa-ach-top"><div className="oa-ach-stats"><span><strong>{posts.filter(p=>p.published).length}</strong> Published</span><span><strong>{posts.filter(p=>!p.published).length}</strong> Drafts</span></div><div className="oa-ach-buttons"><a className="oa-secondary" href="/portfolio" target="_blank" rel="noreferrer">View public page <ExternalLink size={16}/></a><button className="oa-primary" onClick={()=>begin(null)} disabled={busy}><Plus size={18}/> Create project</button></div></div>
  {notice&&<p className="oa-info" role="status">{notice}</p>}{error&&!editor&&<p className="oa-error" role="alert">{error}</p>}
  {editor&&<div className="oa-panel oa-ach-editor" ref={editorRef}><div className="oa-panel-heading"><BriefcaseBusiness size={20}/><h2>{editing?'Edit project':'New portfolio project'}</h2><button className="oa-ach-close" type="button" onClick={close} disabled={busy} aria-label="Close editor"><X size={20}/></button></div>
   <form onSubmit={e=>{e.preventDefault();void save(true);}}>
    <fieldset disabled={busy} className="oa-ach-fields"><label>Title <input required maxLength={160} value={fields.title} onChange={e=>setFields(v=>({...v,title:e.target.value}))} placeholder="e.g. Guest article placement on a leading industry website"/></label>
    <div className="oa-ach-grid"><label>Category<select aria-label="Category" value={fields.category} onChange={e=>setFields(v=>({...v,category:e.target.value as PortfolioPost['category']}))}>{portfolioCategories.map(c=><option key={c}>{c}</option>)}</select></label><label>Date<input required type="date" value={fields.date} onChange={e=>setFields(v=>({...v,date:e.target.value}))}/></label></div>
    <div className="oa-ach-grid"><label>Website URL<input type="url" value={fields.website} onChange={e=>setFields(v=>({...v,website:e.target.value}))} placeholder="https://example.com"/></label><label>Live article / project URL<input type="url" value={fields.article} onChange={e=>setFields(v=>({...v,article:e.target.value}))} placeholder="https://example.com/article"/></label></div>
    <div className="oa-ach-grid"><label>Domain Rating (DR)<input type="number" min={0} max={100} step={0.1} value={fields.dr} onChange={e=>setFields(v=>({...v,dr:e.target.value}))} placeholder="Optional"/></label><label>Monthly organic traffic<input type="number" min={0} max={1000000000000} step={1} value={fields.traffic} onChange={e=>setFields(v=>({...v,traffic:e.target.value}))} placeholder="Optional"/></label></div>
    <div className="oa-ach-grid"><label>Country<input maxLength={100} value={fields.country} onChange={e=>setFields(v=>({...v,country:e.target.value}))} placeholder="e.g. United Kingdom"/></label><label>Agency / Company (optional)<input maxLength={160} value={fields.company} onChange={e=>setFields(v=>({...v,company:e.target.value}))} placeholder="Only if approved for public disclosure"/></label></div>
    <p className="oa-muted">Enter verified metrics as of the date selected above. Leave unknown values blank.</p>
    <label>Description<textarea rows={4} maxLength={5000} value={fields.description} onChange={e=>setFields(v=>({...v,description:e.target.value}))} placeholder="Describe the published article, placement, campaign or partnership."/></label>
    <div className="oa-ach-media"><h2>Media <span className="oa-muted">(optional)</span></h2>{file||existing?<div className="oa-ach-file">
     {file&&preview&&file.type.startsWith('image/')?<img src={preview} alt="Upload preview"/>:existing&&editing?.published&&existing.mime.startsWith('image/')?<img src={mediaUrl(existing.id)} alt="Current attachment"/>:null}
     <div><strong>{file?.name||existing?.name}</strong><p className="oa-muted">{size(file?.size||existing?.size||0)} · {file?'Ready to upload':'Saved attachment'}</p><button type="button" className="oa-text" onClick={()=>{setFile(null);setExisting(null);if(fileRef.current)fileRef.current.value='';}}>Remove attachment</button></div>
    </div>:<label className="oa-ach-drop"><ImagePlus size={28}/><strong>Select project image or PDF</strong><span>JPG, PNG, WebP, PDF · 20 MB max</span><input aria-label="Select media file" ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={e=>selectFile(e.target.files?.[0])}/></label>}
</div>
    <p className="oa-muted">Only publish client or agency names, metrics and project evidence you have permission to share publicly.</p>
    </fieldset>
    {progress!==null&&<div className="oa-ach-progress" role="status"><div><Upload size={18}/> Uploading media… {progress}%</div><progress max={100} value={progress}/></div>}
    {error&&<p className="oa-error" role="alert">{error}</p>}
    <div className="oa-ach-actions"><button type="button" className="oa-secondary" disabled={busy} onClick={()=>void save(false)}>Save draft</button><button type="submit" className="oa-primary" disabled={busy}>{busy?'Saving…':editing?.published?'Publish changes':'Publish to website'} <Upload size={16}/></button><button type="button" className="oa-text" disabled={busy} onClick={close}>Cancel</button></div>
   </form>
  </div>}
  <section className="oa-panel oa-ach-list"><div className="oa-panel-heading"><BriefcaseBusiness size={19}/><h2>All projects</h2><button className="oa-secondary oa-ach-refresh" disabled={busy||loading} onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
   <div className="oa-ach-filters"><input aria-label="Search portfolio" placeholder="Search projects…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter posts" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Published','Drafts'].map(f=><option key={f}>{f}</option>)}</select></div>
   {loading?<p className="oa-empty">Loading posts…</p>:shown.length===0?<div className="oa-empty-state"><BriefcaseBusiness size={34}/><h2>{posts.length?'No matching projects':'No portfolio projects yet'}</h2><p>{posts.length?'Try a different search or filter.':'Create your first project to showcase an article, link placement or partnership.'}</p></div>:shown.map(p=><article className="oa-ach-row" key={p.id}><div className="oa-ach-thumb">{p.published&&p.media?.mime.startsWith('image/')?<img src={mediaUrl(p.media.id)} alt=""/>:<BriefcaseBusiness size={24}/>}</div><div className="oa-ach-info"><div><span className={'oa-ach-status '+(p.published?'published':'')}>{p.published?'Published':'Draft'}</span> <span className="oa-muted">{p.category} · {p.date}</span></div><h3>{p.title}</h3>{p.media&&<p className="oa-muted">{p.media.name} · {size(p.media.size)}</p>}{(p.website||p.article||p.country||p.company)&&<p className="oa-muted">{[p.website,p.article,p.country,p.company].filter(Boolean).join(" · ")}</p>}{(p.dr!==null||p.traffic!==null)&&<p className="oa-muted">{[p.dr!==null?"DR "+p.dr:"",p.traffic!==null?"Traffic "+p.traffic.toLocaleString():""].filter(Boolean).join(" · ")}</p>}{p.description&&<p className="oa-ach-excerpt">{p.description}</p>}</div><div className="oa-ach-row-buttons"><button className="oa-secondary" disabled={busy} onClick={()=>begin(p)}><Pencil size={15}/> Edit</button><button className="oa-secondary" disabled={busy} onClick={()=>void change(p)}>{p.published?'Unpublish':'Publish'}</button><button className="oa-ach-delete" disabled={busy} aria-label={'Delete '+p.title} onClick={()=>void change(p,true)}><Trash2 size={18}/></button></div></article>)}
  </section>
 </div>;
}
