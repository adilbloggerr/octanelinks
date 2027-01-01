import { Link } from 'react-router';
import { ArrowRight, Globe2, TrendingUp, ShieldCheck, UsersRound } from 'lucide-react';
import { useCms } from '@/components/cms-content';
import type { CSSProperties } from 'react';
const icons=[Globe2,TrendingUp,ShieldCheck,UsersRound];
export function Hero(){const {hero,highlights}=useCms().home;return <><section className="approved-hero" style={hero.background?{'--octane-hero-image':`url("${hero.background}")`} as CSSProperties:undefined}><div className="approved-hero-content"><h1>{hero.line1}{hero.line2&&<><br/>{hero.line2}</>}</h1><p>{hero.description}</p><Link to="/services" className="button button-gold">{hero.button} <ArrowRight size={18}/></Link></div></section><section className="approved-trust">{highlights.map(({title,subtitle},i)=>{const Icon=icons[i%icons.length];return <div key={i}><Icon size={29}/><div><strong>{title}</strong><p>{subtitle}</p></div></div>;})}</section></>}
