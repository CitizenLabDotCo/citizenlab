import React, { CSSProperties, ReactNode } from 'react';

import Link from 'utils/cl-router/Link';

import { LinkTarget } from './link';

type Props = {
  target: LinkTarget | null;
  // A theme styles the item with styled(ItemLink), which passes its class name here.
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
};

// An item that is a link as a whole: a page of the platform through the router, an address
// elsewhere in a new tab, or no link at all when its address is missing or unsafe.
const ItemLink = ({ target, className, style, children }: Props) => {
  if (!target) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  if (target.internal) {
    return (
      <Link to={target.path as never} className={className} style={style}>
        {children}
      </Link>
    );
  }
  const web = !target.url.toLowerCase().startsWith('mailto:');
  return (
    <a
      href={target.url}
      className={className}
      style={style}
      target={web ? '_blank' : undefined}
      rel={web ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  );
};

export default ItemLink;
