import type { Route } from './+types/about';
import { seo } from '@/lib/seo';
import { teamImage } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { CompanyStory } from '@/components/about/company-story';
import { ProcessSection } from '@/components/process-section';
import { PartnershipCta } from '@/components/partnership-cta';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'About Octane Links | An International SEO Partner',description:'Get to know Octane Links: an international off-page SEO team bringing research, outreach and thoughtful link-building support to agencies and businesses.',image:teamImage});}
export default function AboutPage(){return <main><PageIntro label="ABOUT US" title="Your Trusted Partner in Digital Growth." description="At Octane Links, we believe strong online authority starts with the right connections."/><CompanyStory/><ProcessSection/><PartnershipCta/></main>}
