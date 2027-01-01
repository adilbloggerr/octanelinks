import type { Route } from './+types/services';
import { seo } from '@/lib/seo';
import { heroImage, services } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { ServiceList } from '@/components/services/service-list';
import { ProcessSection } from '@/components/process-section';
import { useCms,ExtraSections } from '@/components/cms-content';
import { PartnershipCta } from '@/components/partnership-cta';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Our Services | Off-Page SEO & Link Building | Octane Links',description:'Explore guest posting, blogger outreach, niche edits, contextual backlinks and competitor research. Off-page SEO services tailored to your markets and goals.',image:heroImage,jsonLd:services.map(s=>({'@context':'https://schema.org','@type':'Service',name:s.title,description:s.description,provider:{'@type':'Organization',name:'Octane Links'}}))});}
export default function ServicesPage(){const p=useCms().services;return <main><PageIntro {...p.intro}/><ServiceList/><section className="section light-section"><p>{p.commitment}</p></section><ProcessSection content={p.process}/><PartnershipCta content={p.cta}/><ExtraSections page="services"/></main>}
