import { Link, NavLink } from 'react-router';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { navigation } from '@/data/site-content';
import { useDisclosure } from '@/hooks/use-disclosure';
export function SiteHeader(){
 const menu=useDisclosure({lockScroll:true});
 return <header className="site-header"><Link to="/" className="brand" aria-label="Octane Links home"><img className="brand-logo" src="/brand/octane-logo.png" alt="Octane Links"/></Link><nav className="desktop-nav" aria-label="Main navigation">{navigation.map(item=><NavLink key={item.path} to={item.path} end={item.path==='/'}>{item.title}</NavLink>)}</nav><Link className="button button-gold header-quote" to="/contact">Get in Touch <ArrowUpRight size={17}/></Link><button className="menu-toggle" {...menu.triggerProps} aria-label={menu.isOpen?'Close menu':'Open menu'}>{menu.isOpen?<X/>:<Menu/>}</button>{menu.isOpen&&<nav className="mobile-nav" {...menu.panelProps} aria-label="Mobile navigation">{navigation.map(item=><Link key={item.path} to={item.path}>{item.title}</Link>)}</nav>}</header>;
}
