import { IconArrowUpRight } from '@tabler/icons-react';

/* Link text with an arrow that never wraps onto a line of its own. */
export default function ArrowText({ text, size = 18 }) {
  const cut = text.lastIndexOf(' ') + 1;
  return (
    <>
      {text.slice(0, cut)}
      <span style={{ whiteSpace: 'nowrap' }}>{text.slice(cut)} <IconArrowUpRight size={size} aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-0.18em' }} /></span>
    </>
  );
}
