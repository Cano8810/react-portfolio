import { forwardRef } from 'react';
import sizes from '../../data/imageSizes.json';

/* Photo from public/cases with its real dimensions, so nothing jumps while loading. */
const CaseImage = forwardRef(function CaseImage({ name, alt = '', small = false, eager = false, ...rest }, ref) {
  const [width, height] = sizes[name] || [];
  return (
    <img
      ref={ref}
      src={`/cases/${name}${small ? '-s' : ''}.webp`}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      {...rest}
    />
  );
});

export default CaseImage;
