import { Link } from 'react-router';
export function meta(){return [{title:'Achievements | Octane Links'},{name:'robots',content:'noindex,follow'}]}
export default function Page(){return <main><section className="page-intro"><h1>Achievements</h1></section><section className="section light-section"><p>Details will be added here when approved for publication.</p><Link className="text-link" to="/contact">Contact our team</Link></section></main>}
