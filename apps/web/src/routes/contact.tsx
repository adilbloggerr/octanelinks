import { MeetingRequest } from '@/components/contact/meeting-request';
import type { Route } from './+types/contact';
import { seo } from '@/lib/seo';
import { heroImage } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { EnquiryForm } from '@/components/contact/enquiry-form';
import { useCms,ExtraSections } from '@/components/cms-content';
import { ContactChannels } from '@/components/contact/contact-channels';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Contact Octane Links | Quotes & Agency Enquiries',description:'Share your off-page SEO brief with Octane Links. Request a tailored quote or discuss agency partnerships, target markets and link-building requirements.',image:heroImage});}
export default function ContactPage(){const p=useCms().contact;return <main><PageIntro {...p.intro}/><ContactChannels/><EnquiryForm/><MeetingRequest/><section className="section light-section"><h2>{p.closingHeading}</h2><p>{p.closingText}</p></section><ExtraSections page="contact"/></main>}
