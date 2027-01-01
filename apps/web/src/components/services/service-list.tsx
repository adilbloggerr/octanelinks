import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useCms } from '@/components/cms-content';
export function ServiceList(){const {items:services,serviceButton}=useCms().services;return <section className="section light-section approved-services"><div className="approved-service-grid">{services.map(service=><article id={service.id} className="service-detail" key={service.id}><h2>{service.title}</h2><p>{service.description}</p><Link className="text-link" to={'/contact?service='+encodeURIComponent(service.title)}>{serviceButton} <ArrowUpRight size={17}/></Link></article>)}</div></section>}
