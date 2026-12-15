// Rich text keeps its markup when emptied, e.g. "<p><br></p>".
const hasText = (text: string | undefined) =>
  !!text &&
  (text.replace(/<[^>]*>/g, '').trim().length > 0 ||
    /<(img|iframe)/.test(text));

export default hasText;
