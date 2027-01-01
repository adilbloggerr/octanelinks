import type { Route } from './+types/team';
import { seo } from '@/lib/seo';
import { heroImage } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { TeamProfiles } from '@/components/team/team-profiles';
import { useCms,ExtraSections } from '@/components/cms-content';
import { PartnershipCta } from '@/components/partnership-cta';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Our Team | The People Behind Octane Links',description:'Meet Bilal Ahmad, CEO & Founder, Adil Nawaz, Off-Page SEO Manager, and the Octane Links outreach, SEO and email marketing teams supporting international agency campaigns.',image:heroImage});}
export default function TeamPage(){const p=useCms().team;return <main><PageIntro {...p.intro}/><TeamProfiles/><PartnershipCta content={p.cta}/><ExtraSections page="team"/></main>}
