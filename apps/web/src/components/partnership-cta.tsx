import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
export function PartnershipCta(){return <section className="partnership-cta stage"><div><span className="eyebrow">MORE THAN A ONE-OFF PROJECT</span><h2>A reliable extension<br/>of your agency.</h2><p>Bring your strategy. We’ll bring the research, outreach and coordination.<br/>Let’s build a working relationship that lasts.</p></div><Link to="/partnerships" className="button button-gold">Partner With Us <ArrowUpRight size={19}/></Link></section>}
