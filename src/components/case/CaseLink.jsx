import { forwardRef } from 'react';
import { casePath, navigate } from '../../hooks/useHashRoute';

/* Real link (opens in a new tab on demand) with an animated page change.
   An element marked data-cover inside the link morphs into the case header. */
const CaseLink = forwardRef(function CaseLink({ slug, children, ...rest }, ref) {
  const open = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(casePath(slug), event.currentTarget.querySelector('[data-cover]'));
  };
  return <a ref={ref} href={casePath(slug)} onClick={open} {...rest}>{children}</a>;
});

export default CaseLink;
