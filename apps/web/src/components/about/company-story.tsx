import { useCms } from '@/components/cms-content';
export function CompanyStory(){const p=useCms().about;return <section className="section light-section approved-about"><h2>{p.storyHeading}</h2>{p.paragraphs.map((v,i)=><p key={i} style={{whiteSpace:'pre-wrap'}}>{v}</p>)}<h3>{p.visionHeading}</h3><p>{p.visionText}</p></section>}
