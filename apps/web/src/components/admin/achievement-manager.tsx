import { useEffect,useRef,useState } from 'react';
import { Award, ExternalLink, ImagePlus, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { achievementCategories,mediaChunkSize,mediaLimit,mediaTypes,mediaUrl,youtubeId,type AchievementPost,type AchievementMedia } from '@/lib/achievements';
import './achievement-manager.css';

const api='/api/octane-admin/achievements';
async function request(body:Record<string,unknown>|FormData){
 const multipart=body instanceof FormData;
 const r=await fetch(api,{method:'POST',credentials:'same-origin',cache:'no-store',...(multipart?{}:{headers:{'Content-Type':'application/json'}}),body:multipart?body:JSON.stringify(body)});
 const result=await r.json().catch(()=>null);
 if(!r.ok)throw new Error(result?.error||'Request failed. Please try again.');
 return result;
}
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const empty=()=>({title:'',category:'Achievement' as AchievementPost['category'],description:'',date:today(),youtube:''});
const size=(n:number)=>n<1024*1024?Math.ceil(n/1024)+' KB':(n/1024/1024).toFixed(1)+' MB';
export default function AchievementManager(){
 const [posts,setPosts]=useState<AchievementPost[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [editor,setEditor]=useState(false),[editing,setEditing]=useState<AchievementPost|null>(null),[fields,setFields]=useState(empty),[existing,setExisting]=useState<AchievementMedia|null>(null),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[forUpload,setForUpload]=useState(false),[busy,setBusy]=useState(false),[progress,setProgress]=useState<number|null>(null),[filter,setFilter]=useState('All'),[search,setSearch]=useState('');
 const editorRef=useRef<HTMLDivElement>(null),fileRef=useRef<HTMLInputElement>(null),lock=useRef(false);
 const load=async()=>{setLoading(true);try{setPosts((await request({type:'list'})).posts);setError('');}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 useEffect(()=>{void load();},[]);
 useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
 const begin=(p:AchievementPost|null)=>{setEditing(p);setFields(p?{title:p.title,category:p.category,description:p.description,date:p.date,youtube:p.youtube?'https://youtu.be/'+p.youtube:''}:empty());setExisting(p?.media||null);setFile(null);setForUpload(false);setError('');setNotice('');setEditor(true);setTimeout(()=>editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'}),50);};
 const close=()=>{setEditor(false);setFile(null);setExisting(null);setError('');};
 const selectFile=(f:File|undefined)=>{
  if(!f)return;
  const ext=f.name.split('.').pop()?.toLowerCase()||'';
  if(!Object.hasOwn(mediaTypes,ext)||!f.size||f.size>mediaLimit){setError('Choose JPG, PNG, WebP, MP4, WebM, MOV or PDF up to 200 MB.');if(fileRef.current)fileRef.current.value='';return;}
  setError('');setFile(f);setExisting(null);setFields(v=>({...v,youtube:''}));setForUpload(true);
 };
 const save=async(published:boolean)=>{
  if(lock.current)return;
  setError('');setNotice('');
  if(!fields.title.trim()||!fields.date){setError('Please enter a title and date.');return;}
  if(!fields.description.trim()&&!file&&!existing&&!fields.youtube.trim()){setError('Add a description, media file or YouTube video.');return;}
  if(fields.youtube&&youtubeId(fields.youtube)===null){setError('Please enter a valid YouTube video link.');return;}
  if(fields.youtube&&(file||existing)){setError('Remove the file before adding a YouTube link.');return;}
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
   await request({type:'save',...(editing?{id:editing.id}:{}),...fields,mediaId:attachment,published});
   pending=undefined;close();await load();setNotice(published?'Published successfully. It is now visible on the public Achievements page.':'Saved as a private draft.');
  }catch(e){
   if(pending)try{await request({type:'upload-cancel',id:pending});}catch{}
   setError((e as Error).message);
  }finally{lock.current=false;setBusy(false);setProgress(null);}
 };
 const change=async(p:AchievementPost,remove=false)=>{
  if(lock.current)return;
  if(remove&&!window.confirm('Delete "'+p.title+'"? This removes the post and its uploaded file permanently.'))return;
  lock.current=true;setBusy(true);setNotice('');setError('');
  try{await request(remove?{type:'delete',id:p.id}:{type:'publish',id:p.id,published:!p.published});if(editing?.id===p.id)close();await load();setNotice(remove?'Post deleted.':p.published?'Post unpublished. It is now a draft.':'Post published successfully.');}catch(e){setError((e as Error).message);}finally{lock.current=false;setBusy(false);}
 };
 const shown=posts.filter(p=>(filter==='All'||(filter==='Published'?p.published:!p.published))&&(!search||[p.title,p.category,p.description].some(s=>s.toLowerCase().includes(search.toLowerCase()))));
 return <div className="oa-achievements">
  <div className="oa-ach-top"><div className="oa-ach-stats"><span><strong>{posts.filter(p=>p.published).length}</strong> Published</span><span><strong>{posts.filter(p=>!p.published).length}</strong> Drafts</span></div><div className="oa-ach-buttons"><a className="oa-secondary" href="/achievements" target="_blank" rel="noreferrer">View public page <ExternalLink size={16}/></a><button className="oa-primary" onClick={()=>begin(null)} disabled={busy}><Plus size={18}/> Create post</button></div></div>
  {notice&&<p className="oa-info" role="status">{notice}</p>}{error&&!editor&&<p className="oa-error" role="alert">{error}</p>}
  {editor&&<div className="oa-panel oa-ach-editor" ref={editorRef}><div className="oa-panel-heading"><Award size={20}/><h2>{editing?'Edit post':'New achievement'}</h2><button className="oa-ach-close" type="button" onClick={close} disabled={busy} aria-label="Close editor"><X size={20}/></button></div>
   <form onSubmit={e=>{e.preventDefault();void save(true);}}>
    <fieldset disabled={busy} className="oa-ach-fields"><label>Title <input required maxLength={160} value={fields.title} onChange={e=>setFields(v=>({...v,title:e.target.value}))} placeholder="e.g. International agency meeting"/></label>
    <div className="oa-ach-grid"><label>Category<select aria-label="Category" value={fields.category} onChange={e=>setFields(v=>({...v,category:e.target.value as AchievementPost['category']}))}>{achievementCategories.map(c=><option key={c}>{c}</option>)}</select></label><label>Date<input required type="date" value={fields.date} onChange={e=>setFields(v=>({...v,date:e.target.value}))}/></label></div>
    <label>Description<textarea rows={4} maxLength={5000} value={fields.description} onChange={e=>setFields(v=>({...v,description:e.target.value}))} placeholder="Write a short caption, meeting details or client feedback."/></label>
    <div className="oa-ach-media"><h2>Media <span className="oa-muted">(optional)</span></h2>{file||existing?<div className="oa-ach-file">
     {file&&preview&&file.type.startsWith('image/')?<img src={preview} alt="Upload preview"/>:file&&preview&&file.type.startsWith('video/')?<video src={preview} controls preload="metadata" playsInline/>:existing&&editing?.published&&existing.mime.startsWith('image/')?<img src={mediaUrl(existing.id)} alt="Current attachment"/>:null}
     <div><strong>{file?.name||existing?.name}</strong><p className="oa-muted">{size(file?.size||existing?.size||0)} · {file?'Ready to upload':'Saved attachment'}</p><button type="button" className="oa-text" onClick={()=>{setFile(null);setExisting(null);setForUpload(false);if(fileRef.current)fileRef.current.value='';}}>Remove attachment</button></div>
    </div>:<label className="oa-ach-drop"><ImagePlus size={28}/><strong>Select photo, video or PDF</strong><span>JPG, PNG, WebP, MP4, WebM, MOV, PDF · 200 MB max</span><input aria-label="Select media file" ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.mov,.pdf" onChange={e=>selectFile(e.target.files?.[0])}/></label>}
    {!file&&!existing&&<label className="oa-ach-youtube">Or add a YouTube video link <input type="url" value={fields.youtube} onChange={e=>setFields(v=>({...v,youtube:e.target.value}))} placeholder="https://youtu.be/…"/></label>}
    {!file&&!existing&&!forUpload&&<p className="oa-muted">MP4 is recommended for recordings. Use a public or unlisted YouTube video for larger files.</p>}</div>
    <p className="oa-muted">Only publish meetings, testimonials and documents you have permission to share publicly.</p>
    </fieldset>
    {progress!==null&&<div className="oa-ach-progress" role="status"><div><Upload size={18}/> Uploading media… {progress}%</div><progress max={100} value={progress}/></div>}
    {error&&<p className="oa-error" role="alert">{error}</p>}
    <div className="oa-ach-actions"><button type="button" className="oa-secondary" disabled={busy} onClick={()=>void save(false)}>Save draft</button><button type="submit" className="oa-primary" disabled={busy}>{busy?'Saving…':editing?.published?'Publish changes':'Publish to website'} <Upload size={16}/></button><button type="button" className="oa-text" disabled={busy} onClick={close}>Cancel</button></div>
   </form>
  </div>}
  <section className="oa-panel oa-ach-list"><div className="oa-panel-heading"><Award size={19}/><h2>All posts</h2><button className="oa-secondary oa-ach-refresh" disabled={busy||loading} onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
   <div className="oa-ach-filters"><input aria-label="Search achievements" placeholder="Search posts…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter posts" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Published','Drafts'].map(f=><option key={f}>{f}</option>)}</select></div>
   {loading?<p className="oa-empty">Loading posts…</p>:shown.length===0?<div className="oa-empty-state"><Award size={34}/><h2>{posts.length?'No matching posts':'No achievements yet'}</h2><p>{posts.length?'Try a different search or filter.':'Create your first post to share a meeting, video or certificate.'}</p></div>:shown.map(p=><article className="oa-ach-row" key={p.id}><div className="oa-ach-thumb">{p.published&&p.media?.mime.startsWith('image/')?<img src={mediaUrl(p.media.id)} alt=""/>:<Award size={24}/>}</div><div className="oa-ach-info"><div><span className={'oa-ach-status '+(p.published?'published':'')}>{p.published?'Published':'Draft'}</span> <span className="oa-muted">{p.category} · {p.date}</span></div><h3>{p.title}</h3>{p.media&&<p className="oa-muted">{p.media.name} · {size(p.media.size)}</p>}{p.youtube&&<p className="oa-muted">YouTube video</p>}{p.description&&<p className="oa-ach-excerpt">{p.description}</p>}</div><div className="oa-ach-row-buttons"><button className="oa-secondary" disabled={busy} onClick={()=>begin(p)}><Pencil size={15}/> Edit</button><button className="oa-secondary" disabled={busy} onClick={()=>void change(p)}>{p.published?'Unpublish':'Publish'}</button><button className="oa-ach-delete" disabled={busy} aria-label={'Delete '+p.title} onClick={()=>void change(p,true)}><Trash2 size={18}/></button></div></article>)}
  </section>
 </div>;
}
