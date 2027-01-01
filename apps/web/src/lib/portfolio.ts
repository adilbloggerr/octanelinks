export const portfolioCategories=['Live Article','Link Placement','Agency Partnership','Case Study','Project'] as const;
export const portfolioMediaLimit=20*1024*1024;
export const portfolioChunkSize=5*1024*1024;
export const portfolioMediaTypes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf'} as const;
export type PortfolioMedia={id:string;name:string;mime:typeof portfolioMediaTypes[keyof typeof portfolioMediaTypes];size:number};
export type PortfolioDetails={title:string;category:typeof portfolioCategories[number];description:string;date:string;website:string;article:string;dr:number|null;traffic:number|null;country:string;company:string};
export type PortfolioPost=PortfolioDetails&{id:string;media:PortfolioMedia|null;published:boolean;created:number;updated:number};
export const portfolioMediaUrl=(id:string)=>'/portfolio-media/'+id;
export function validPortfolioUrl(value:string){if(!value)return true;try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}}
export function websiteLabel(value:string){try{return new URL(value).hostname;}catch{return value;}}
