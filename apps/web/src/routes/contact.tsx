import { MeetingRequest } from '@/components/contact/meeting-request';
import type { Route } from './+types/contact';
import { seo } from '@/lib/seo';
import { heroImage } from '@/data/site-content';
import { PageIntro } from '@/components/page-intro';
import { EnquiryForm } from '@/components/contact/enquiry-form';
import { ContactChannels } from '@/components/contact/contact-channels';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Contact Octane Links | Quotes & Agency Enquiries',description:'Share your off-page SEO brief with Octane Links. Request a tailored quote or discuss agency partnerships, target markets and link-building requirements.',image:heroImage});}
export default function ContactPage(){return <main><PageIntro label="CONTACT US" title="Let’s Start a Conversation" description="Have a project in mind? Looking for a reliable Off-Page SEO and Link Building partner? We’re here to help. Whether you’re an agency looking for a long-term partnership or a business seeking quality link-building solutions, our team is ready to discuss your requirements."/><ContactChannels/><EnquiryForm/><MeetingRequest/><section className="section light-section"><h2>Let’s Build Something Valuable Together.</h2><p>At Octane Links, we believe strong partnerships begin with the right conversations. Get in touch with our team and let’s explore how we can work together.</p></section></main>}
