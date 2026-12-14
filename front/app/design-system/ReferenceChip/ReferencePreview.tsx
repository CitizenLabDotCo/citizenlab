import React from 'react';

import styles from './ReferenceChip.module.css';

type Props = {
  // The source's title; undefined while it loads.
  title: string | undefined;
  // Who wrote it and how it came in, e.g. "Luc V. · 94 likes · Online".
  meta?: string;
  // The words the answer quotes from it.
  passage?: string;
};

// What a reference chip's card says about its source.
const ReferencePreview = ({ title, meta, passage }: Props) => (
  <>
    {title && <p className={styles.title}>{title}</p>}
    {meta && <p className={styles.meta}>{meta}</p>}
    {passage && <p className={styles.passage}>{passage}</p>}
  </>
);

export default ReferencePreview;
