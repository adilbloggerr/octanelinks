import type { Route } from './+types/about';
import { seo } from '@/lib/seo';
import { teamImage } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { CompanyStory } from '@/components/about/company-story';
import { ProcessSection } from '@/components/process-section';
import { useCms,ExtraSections } from '@/components/cms-content';
import { PartnershipCta } from '@/components/partnership-cta';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'About Octane Links | An International SEO Partner',description:'Get to know Octane Links: an international off-page SEO team bringing research, outreach and thoughtful link-building support to agencies and businesses.',image:teamImage});}
export default function AboutPage(){const p=useCms().about;return <main><PageIntro {...p.intro}/><CompanyStory/><ProcessSection content={p.process}/><PartnershipCta content={p.cta}/><ExtraSections page="about"/></main>}
