import { useCms } from '@/components/cms-content';
export function MeetingRequest(){
 const m=useCms().contact.meeting;
 return <section className="section light-section" id="meeting"><h2>{m.heading}</h2><p>{m.description}</p>{m.url&&<a className="button button-gold" href={m.url} target="_blank" rel="noopener noreferrer">{m.button}</a>}</section>
}
