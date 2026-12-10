import type { CSSProperties, ReactNode } from 'react';
/** Shared semantic Bento surface used by wedding and portfolio representations. */
export function BentoCard({id,children,className='',style,onClick,selected=false,ariaLabel}: {id?:string;children:ReactNode;className?:string;style?:CSSProperties;onClick?:()=>void;selected?:boolean;ariaLabel?:string}) {
  return <section id={id} aria-label={ariaLabel} data-selected={selected||undefined} className={`aime-bento-card ${className}`} style={{minWidth:0,borderRadius:'var(--aime-radius-card,20px)',overflow:'hidden',...style}} onClick={onClick}>{children}</section>;
}
