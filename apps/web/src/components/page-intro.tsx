import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
export function PageIntro({label,title,description,cta}:{label:string;title:string;description:string;cta?:string}){return <section className="page-intro stage"><span className="eyebrow">OCTANE LINKS / {label}</span><h1>{title}</h1><p>{description}</p>{cta&&<Link className="button button-gold" to="/contact">{cta} <ArrowUpRight size={18}/></Link>}</section>}
