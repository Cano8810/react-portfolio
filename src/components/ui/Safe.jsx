import { Component, Suspense } from 'react';

/* Suspense plus a safety net: when a part fails (chunk not reachable, no WebGL),
   only that part is missing and the rest of the page keeps working. `broken` replaces it,
   e.g. with a still picture of the 3D model. */
export default class Safe extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { children, fallback = null, broken = fallback } = this.props;
    return this.state.failed ? broken : <Suspense fallback={fallback}>{children}</Suspense>;
  }
}
