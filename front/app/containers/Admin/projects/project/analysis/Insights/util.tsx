import React from 'react';

import reactStringReplace from 'react-string-replace';

import ReferenceLink from './ReferenceLink';

export const refRegex =
  /\[?([0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12})\]?/g;

export const refRegexWithInitialEmptySpace =
  /\s\[?([0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12})\]?(,)?/g;

export const removeRefs = (input: string) => {
  return input.replace(refRegexWithInitialEmptySpace, '');
};

export const escapeHtml = (input: string) =>
  input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// The LLM answers in markdown. Report text widgets store HTML, so we convert
// the subset the LLM uses (bold, italic, headings, lists) and escape the rest.
const inlineMarkdownToHtml = (escaped: string) =>
  escaped
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<![\w])__(?=\S)(.+?)(?<=\S)__(?![\w])/g, '<strong>$1</strong>')
    .replace(/\*(?=[^\s*])(.+?)(?<=[^\s*])\*/g, '<em>$1</em>')
    .replace(/(?<![\w])_(?=[^\s_])(.+?)(?<=[^\s_])_(?![\w])/g, '<em>$1</em>');

export const markdownToHtml = (input: string) => {
  const lines = escapeHtml(removeRefs(input)).split(/\r\n|\n|\r/);
  const html: string[] = [];
  let openList: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (openList) html.push(`</${openList}>`);
    openList = null;
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    // Blank lines between items don't end a list: the next paragraph,
    // heading or different list type closes it.
    if (!line) return;

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const listItem = line.match(/^([-*+]|\d+[.)])\s+(.*)$/);

    if (heading) {
      closeList();
      // The report text editor only supports h2 and h3, so every heading
      // level is mapped to h3.
      html.push(`<h3>${inlineMarkdownToHtml(heading[2])}</h3>`);
    } else if (listItem) {
      const listType = /\d/.test(listItem[1]) ? 'ol' : 'ul';
      if (openList !== listType) {
        closeList();
        html.push(`<${listType}>`);
        openList = listType;
      }
      html.push(`<li>${inlineMarkdownToHtml(listItem[2])}</li>`);
    } else {
      closeList();
      html.push(`<p>${inlineMarkdownToHtml(line)}</p>`);
    }
  });
  closeList();

  return html.join('');
};

export const deleteTrailingIncompleteIDs = (str: string | null) => {
  if (!str) return str;
  return str.replace(/\[?[0-9a-f-]{0,35}$/, '');
};

export const replaceIdRefsWithLinks = ({
  insight,
  analysisId,
  projectId,
  phaseId,
  selectedInputId,
}: {
  insight: string | null;
  analysisId: string;
  projectId: string;
  phaseId?: string | null;
  selectedInputId?: string;
}) => {
  if (!insight) return null;
  return reactStringReplace(insight, refRegex, (match, i) => (
    <ReferenceLink
      match={match}
      key={i}
      analysisId={analysisId}
      projectId={projectId}
      phaseId={phaseId || ''}
      selectedInputId={selectedInputId || ''}
    />
  ));
};
