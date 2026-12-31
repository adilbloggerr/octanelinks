import { Link } from 'react-router';
import { ArrowRight, FileText, Link2, Puzzle, MessageCircle, Search, Target } from 'lucide-react';
import { services } from '@/data/site-content';
const icons=[FileText,Link2,Puzzle,MessageCircle,Search,Target];
export function Expertise(){return <section className="section approved-expertise" id="expertise"><div className="approved-centered"><h2>Our Services</h2><p>Strategic Off-Page SEO Solutions for Lasting Growth.</p></div><div className="approved-services-preview">{services.map((service,index)=>{const Icon=icons[index];return <Link to={'/services#'+service.id} key={service.id} className="approved-service-card"><Icon size={28}/><h3>{service.title}</h3><p>{service.description}</p><span>Learn More <ArrowRight size={15}/></span></Link>})}</div></section>}
