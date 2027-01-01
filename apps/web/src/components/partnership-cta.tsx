import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { cmsDefaults,type CmsData } from '@/lib/cms';
export function PartnershipCta({content=cmsDefaults.about.cta}:{content?:CmsData['about']['cta']}){return <section className="partnership-cta stage"><div><span className="eyebrow">{content.label}</span><h2>{content.headline}{content.headline2&&<><br/>{content.headline2}</>}</h2><p>{content.description}{content.description2&&<><br/>{content.description2}</>}</p></div><Link to="/partnerships" className="button button-gold">{content.button} <ArrowUpRight size={19}/></Link></section>}
