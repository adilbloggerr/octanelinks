import { useEffect,useRef,useState } from 'react';
import { ArrowDown,ArrowUp,ExternalLink,ImagePlus,Plus,Save,Trash2,Upload } from 'lucide-react';
import { cmsDefaults,cmsMediaLimit,cmsPages,cmsSchemas,pageLabels,type CmsPage } from '@/lib/cms';
import './content-manager.css';
const api='/api/octane-admin/content';
type Obj=Record<string,unknown>;
type PageState={published:Obj;draft:Obj|null;publishedAt:number|null;draftAt:number|null};
type Path=(string|number)[];
const labels:Record<string,string>={hero:'Home banner',line1:'Headline — first line',line2:'Headline — second line',background:'Banner background image',highlights:'Trust highlights',servicesHeading:'Services heading',servicesIntro:'Services subtitle',serviceLink:'Service card button',aboutHeading:'About preview heading',aboutTitle:'About preview title',aboutText:'About preview text',aboutButton:'About preview button',whyHeading:'Why choose us heading',whyPoints:'Why choose us points',experienceHeading:'International experience heading',experienceText:'International experience text',teamHeading:'Team preview heading',teamText:'Team preview text',teamButton:'Team preview button',portfolioHeading:'Portfolio preview heading',portfolioButton:'Portfolio button',achievementsHeading:'Achievements preview heading',achievementsButton:'Achievements button',contactHeading:'Contact heading',contactText:'Contact text',contactButton:'Contact button',intro:'Page introduction',label:'Section label',title:'Title',description:'Description',cta:'Call to action',storyHeading:'Who we are heading',paragraphs:'Company introduction paragraphs',visionHeading:'Vision heading',visionText:'Vision statement',process:'Our process',steps:'Process steps',footnote:'Process note',headline:'Heading — line 1',headline2:'Heading — line 2',description2:'Description — line 2',items:'Services',serviceButton:'Service button',commitment:'Our commitment',members:'Team members',name:'Full name',role:'Designation',bio:'Short biography',photo:'Profile picture',socials:'Social and contact links',facebook:'Facebook URL',linkedin:'LinkedIn URL',whatsapp:'WhatsApp URL',telegram:'Telegram URL',email:'Email address',directHeading:'Direct contact heading',contacts:'Direct contacts',linkedinHeading:'Company LinkedIn heading',linkedinUrl:'Company LinkedIn URL',linkedinButton:'LinkedIn button',form:'Inquiry form — public text',audienceHeading:'Audience heading',audienceText:'Audience description',focusHeading:'Market focus heading',focusText:'Market focus text',successHeading:'Success heading',successText:'Success message',againButton:'Send another enquiry button',meeting:'Meeting request',url:'Destination URL',closingHeading:'Closing heading',closingText:'Closing message',extra:'Additional sections',body:'Section text',image:'Section image',linkLabel:'Link button label',linkUrl:'Link destination',heading:'Heading',button:'Button text',subtitle:'Subtitle',text:'Description'};
const long=new Set(['description','description2','aboutText','experienceText','teamText','contactText','visionText','commitment','bio','footnote','paragraphs','text','intro','audienceText','focusText','successText','closingText','body','servicesIntro']);
const images=new Set(['background','photo','image']);
const urls=new Set(['facebook','linkedin','whatsapp','telegram','linkedinUrl','url','linkUrl']);
const pagePath:Record<CmsPage,string>={home:'/',about:'/about',services:'/services',team:'/team',contact:'/contact'};
const pageGroups:Record<CmsPage,{label:string;keys:string[]}[]>={
 home:[{label:'Hero banner',keys:['hero']},{label:'Trust highlights',keys:['highlights']},{label:'Services preview',keys:['servicesHeading','servicesIntro','serviceLink']},{label:'About and experience',keys:['aboutHeading','aboutTitle','aboutText','aboutButton','whyHeading','whyPoints','experienceHeading','experienceText']},{label:'Team, portfolio and achievements',keys:['teamHeading','teamText','teamButton','portfolioHeading','portfolioButton','achievementsHeading','achievementsButton']},{label:'Contact preview',keys:['contactHeading','contactText','contactButton']},{label:'Additional sections',keys:['extra']}],
 about:[{label:'Page introduction',keys:['intro']},{label:'Company and vision',keys:['storyHeading','paragraphs','visionHeading','visionText']},{label:'Our process',keys:['process']},{label:'Partnership call to action',keys:['cta']},{label:'Additional sections',keys:['extra']}],
 services:[{label:'Page introduction',keys:['intro']},{label:'Services list',keys:['items','serviceButton','commitment']},{label:'Our process',keys:['process']},{label:'Partnership call to action',keys:['cta']},{label:'Additional sections',keys:['extra']}],
 team:[{label:'Page introduction',keys:['intro','heading']},{label:'Team members',keys:['members']},{label:'Partnership call to action',keys:['cta']},{label:'Additional sections',keys:['extra']}],
 contact:[{label:'Page introduction',keys:['intro']},{label:'Direct contact details',keys:['directHeading','contacts','linkedinHeading','linkedinUrl','linkedinButton']},{label:'Inquiry form text',keys:['form']},{label:'Meeting request',keys:['meeting']},{label:'Closing message',keys:['closingHeading','closingText']},{label:'Additional sections',keys:['extra']}]
};
const caption=(key:string)=>labels[key]||key.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase());
function template(key:string):unknown{
 switch(key){
 case 'highlights':return {title:'New highlight',subtitle:''};
 case 'whyPoints':case 'paragraphs':return '';
 case 'items':return {id:crypto.randomUUID(),title:'New service',description:''};
 case 'members':return {id:crypto.randomUUID(),name:'New team member',role:'Role',bio:'',photo:'',socials:{facebook:'',linkedin:'',whatsapp:'',telegram:'',email:''}};
 case 'contacts':return {title:'New contact',email:'',whatsapp:'',button:'Contact us'};
 case 'steps':return {title:'New step',text:''};
 case 'extra':return {id:crypto.randomUUID(),title:'New section',body:'',image:'',linkLabel:'',linkUrl:''};
 default:return '';
 }
}
async function call(body:Obj|FormData,blob=false){
 const multipart=body instanceof FormData;
 const r=await fetch(api,{method:'POST',credentials:'same-origin',cache:'no-store',...(multipart?{}:{headers:{'Content-Type':'application/json'}}),body:multipart?body:JSON.stringify(body)});
 if(!r.ok){const data=await r.json().catch(()=>null);throw new Error(data?.error||'Request failed. Please try again.');}
 return blob?r.blob():r.json();
}
function ImageInput({value,onChange,onError,busy,onBusy,label}:{value:string;onChange:(s:string)=>void;onError:(s:string)=>void;busy:boolean;onBusy:(x:boolean)=>void;label:string}){
 const [preview,setPreview]=useState(''),[uploading,setUploading]=useState(false);
 useEffect(()=>{let canceled=false,url='';setPreview('');if(!value)return;if(value.startsWith('/content-media/')){call({type:'preview',id:value.split('/').pop()},true).then((b:Blob)=>{if(canceled)return;url=URL.createObjectURL(b);setPreview(url);}).catch(()=>{});}else setPreview(value);return()=>{canceled=true;if(url)URL.revokeObjectURL(url);};},[value]);
 const upload=async(file?:File)=>{if(!file)return;if(file.size>cmsMediaLimit){onError('Choose a JPG, PNG or WebP image up to 5 MB.');return;}setUploading(true);onBusy(true);onError('');try{const form=new FormData();form.set('image',file);const r=await call(form);onChange(r.url);}catch(e){onError((e as Error).message);}finally{setUploading(false);onBusy(false);}};
 return <div className="oa-cms-image"><strong>{label}</strong>{preview&&<img src={preview} alt={label+' preview'}/>}<label className="oa-cms-file"><ImagePlus size={19}/> {uploading?'Uploading…':value?'Replace image':'Upload image'}<input aria-label={label+' upload'} disabled={busy} type="file" accept=".jpg,.jpeg,.png,.webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/></label><span className="oa-muted">JPG, PNG or WebP · 5 MB maximum</span>{value&&<button type="button" className="oa-text" disabled={busy} onClick={()=>onChange('')}>Remove image</button>}</div>;
}
function readAt(obj:unknown,path:Path):unknown{return path.reduce((v,k)=>(v as Record<string|number,unknown>)?.[k],obj);}
function itemName(item:unknown,index:number){if(item&&typeof item==='object'){const v=item as Obj;return String(v.name||v.title||'Item '+(index+1));}return 'Item '+(index+1);}
export default function ContentManager(){
 const [page,setPage]=useState<CmsPage>('home'),[content,setContent]=useState<Obj|null>(null),[state,setState]=useState<PageState|null>(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[uploads,setUploads]=useState(0),[dirty,setDirty]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const requestId=useRef(0);
 const load=async(p:CmsPage)=>{const id=++requestId.current;setLoading(true);setNotice('');setError('');try{const data=await call({type:'load',page:p}) as PageState;if(id!==requestId.current)return;setState(data);setContent(structuredClone(data.draft||data.published));setDirty(false);}catch(e){if(id===requestId.current)setError((e as Error).message);}finally{if(id===requestId.current)setLoading(false);}};
 useEffect(()=>{void load(page);},[page]);
 const busy=saving||uploads>0||loading;
 const update=(path:Path,value:unknown)=>{setContent(old=>{if(!old)return old;const next=structuredClone(old);const parent=readAt(next,path.slice(0,-1)) as Record<string|number,unknown>;parent[path[path.length-1]]=value;return next;});setDirty(true);};
 const switchPage=(next:CmsPage)=>{if(next===page||busy)return;if(dirty&&!window.confirm('Leave this page without saving your changes?'))return;setPage(next);};
 const save=async(publish:boolean)=>{if(!content||busy)return;const parsed=cmsSchemas[page].safeParse(content);if(!parsed.success){setError(parsed.error.issues.slice(0,5).map(x=>x.path.map(k=>typeof k==='number'?k+1:caption(String(k))).join(' / ')+': '+x.message).join(' · '));return;}
  setSaving(true);setError('');setNotice('');
  try{const result=await call({type:'save',page,content:parsed.data,publish}) as PageState;setState(result);setContent(structuredClone(result.draft||result.published));setDirty(false);setNotice(publish?pageLabels[page]+' published successfully. Your live website is updated.':'Private draft saved. The live website is unchanged.');}catch(e){setError((e as Error).message);}finally{setSaving(false);}
 };
 const render=(value:unknown,path:Path,key:string):React.ReactNode=>{
  if(key==='id')return null;
  if(Array.isArray(value)){
   const move=(i:number,dir:number)=>{const arr=[...value];[arr[i],arr[i+dir]]=[arr[i+dir],arr[i]];update(path,arr);};
   return <div className="oa-cms-array" key={path.join('.')}><div className="oa-cms-row-head"><strong>{caption(key)} ({value.length})</strong><button className="oa-secondary" disabled={busy} type="button" onClick={()=>update(path,[...value,template(key)])}><Plus size={15}/> Add item</button></div>{value.map((item,i)=><div className="oa-cms-item" key={(item&&typeof item==='object'&&(item as Obj).id as string)||i}><div className="oa-cms-item-head"><strong>{itemName(item,i)}</strong><div><button type="button" aria-label={'Move item '+(i+1)+' up'} disabled={busy||i===0} onClick={()=>move(i,-1)}><ArrowUp size={16}/></button><button type="button" aria-label={'Move item '+(i+1)+' down'} disabled={busy||i===value.length-1} onClick={()=>move(i,1)}><ArrowDown size={16}/></button><button type="button" aria-label={'Remove item '+(i+1)} disabled={busy} onClick={()=>update(path,value.filter((_,j)=>i!==j))}><Trash2 size={16}/></button></div></div>{item&&typeof item==='object'?Object.entries(item).map(([name,v])=>render(v,[...path,i,name],name)):render(item,[...path,i],key)}</div>)}</div>;
  }
  if(value&&typeof value==='object')return <div className="oa-cms-group" key={path.join('.')}><h3>{key==='cta'?'Call to action':caption(key)}</h3>{Object.entries(value as Obj).map(([k,v])=>render(v,[...path,k],k))}</div>;
  if(typeof value!=='string')return null;
  if(images.has(key))return <ImageInput key={path.join('.')} value={value} label={caption(key)} busy={busy} onChange={v=>update(path,v)} onError={setError} onBusy={v=>setUploads(n=>Math.max(0,n+(v?1:-1)))}/>;
  const label=caption(key);
  return <label className="oa-cms-field" key={path.join('.')}><span>{label}</span>{long.has(key)?<textarea aria-label={label} disabled={busy} rows={3} value={value} onChange={e=>update(path,e.target.value)}/>:<input aria-label={label} disabled={busy} type={key==='email'?'email':urls.has(key)?'url':'text'} value={value} onChange={e=>update(path,e.target.value)}/>}</label>;
 };
 return <div className="oa-cms"><div className="oa-cms-nav">{cmsPages.map(p=><button key={p} className={page===p?'oa-primary':'oa-secondary'} aria-pressed={page===p} disabled={busy} onClick={()=>switchPage(p)}>{pageLabels[p]}</button>)}</div><div className="oa-panel oa-cms-status"><div><h2>{pageLabels[page]} editor</h2><p>{state?.draft?'Private draft available':state?.publishedAt?'Published '+new Date(state.publishedAt).toLocaleString():'Using the existing approved website content'}{dirty?' · Unsaved changes':''}</p></div><a className="oa-secondary" href={pagePath[page]} target="_blank" rel="noreferrer">View live page <ExternalLink size={16}/></a></div>
 {notice&&<p className="oa-info" role="status">{notice}</p>}{error&&<p className="oa-error" role="alert">{error}</p>}
 {loading?<p>Loading content…</p>:content?<><p className="oa-muted">Edit existing fields or add items and sections. Save a draft to keep changes private, then publish when ready. Images and links must be authorized for public use.</p>{page==='contact'&&<p className="oa-info">These are public contact details and form messages. Existing secure form delivery, inquiry fields, admin logins and email recipients are not changed here.</p>}
 {pageGroups[page].map((g,i)=><details open={i===0} key={page+g.label} className="oa-panel oa-cms-section"><summary>{g.label}</summary><div>{g.keys.map(k=>render(content[k],[k],k))}</div></details>)}
 <div className="oa-cms-actions"><button className="oa-secondary" disabled={busy} onClick={()=>void save(false)}><Save size={17}/> Save draft</button><button className="oa-primary" disabled={busy} onClick={()=>void save(true)}><Upload size={17}/> {saving?'Saving…':'Publish to website'}</button><button className="oa-text" disabled={busy} onClick={()=>{if(window.confirm('Load currently published content into the editor? Unsaved changes will be replaced.')){setContent(structuredClone(state?.published||cmsDefaults[page] as Obj));setDirty(true);setError('');setNotice('Published content loaded into the editor.');}}}>Load published version</button></div></>:<button className="oa-secondary" onClick={()=>void load(page)}>Retry loading content</button>}
 </div>;
}
