import type { Route } from './+types/services';
import { seo } from '@/lib/seo';
import { heroImage, services } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { ServiceList } from '@/components/services/service-list';
import { ProcessSection } from '@/components/process-section';
import { PartnershipCta } from '@/components/partnership-cta';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Our Services | Off-Page SEO & Link Building | Octane Links',description:'Explore guest posting, blogger outreach, niche edits, contextual backlinks and competitor research. Off-page SEO services tailored to your markets and goals.',image:heroImage,jsonLd:services.map(s=>({'@context':'https://schema.org','@type':'Service',name:s.title,description:s.description,provider:{'@type':'Organization',name:'Octane Links'}}))});}
export default function ServicesPage(){return <main><PageIntro label="OUR SERVICES" title="Strategic Off-Page SEO Solutions for Lasting Growth." description="At Octane Links, we provide professional Off-Page SEO services designed to strengthen website authority, improve online visibility, and support long-term organic growth." cta="Discuss Your Requirements"/><ServiceList/><section className="section light-section"><p>We focus on relevance, quality, transparency, and reliable delivery to support your link-building campaigns.</p></section><ProcessSection/><PartnershipCta/></main>}
