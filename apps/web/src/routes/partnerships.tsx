import type { Route } from './+types/partnerships';
import { seo } from '@/lib/seo';
import { heroImage } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { AgencySupport } from '@/components/partnerships/agency-support';
import { ProcessSection } from '@/components/process-section';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Agency Partnerships | Work With Octane Links',description:'Extend your agency’s off-page SEO capacity with Octane Links. Discuss research, publisher outreach and link-building support for your international clients.',image:heroImage});}
export default function PartnershipsPage(){return <main><PageIntro label="AGENCY PARTNERSHIPS" title="Built to work alongside your agency." description="A specialist partner for the research and outreach your client campaigns need. Clear briefs, thoughtful execution and a long-term outlook." cta="Partner With Us"/><AgencySupport/><ProcessSection/></main>}
