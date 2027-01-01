import { Link } from 'react-router';
import { ArrowRight, FileText, Link2, Puzzle, MessageCircle, Search, Target } from 'lucide-react';
import { useCms } from '@/components/cms-content';
const icons=[FileText,Link2,Puzzle,MessageCircle,Search,Target];
export function Expertise(){const {home,services:{items:services}}=useCms();return <section className="section approved-expertise" id="expertise"><div className="approved-centered"><h2>{home.servicesHeading}</h2><p>{home.servicesIntro}</p></div><div className="approved-services-preview">{services.map((service,index)=>{const Icon=icons[index%icons.length];return <Link to={'/services#'+service.id} key={service.id} className="approved-service-card"><Icon size={28}/><h3>{service.title}</h3><p>{service.description}</p><span>{home.serviceLink} <ArrowRight size={15}/></span></Link>})}</div></section>}
