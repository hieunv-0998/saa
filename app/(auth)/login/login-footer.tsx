import { SiteFooter } from '@/components/layout/site-footer';

// Login footer — thin wrapper around the shared <SiteFooter />.
// Login passes nav={undefined} to render the centred-copyright variant.
// Year is hardcoded `2025` inside SiteFooter per plan Q16.
export function LoginFooter() {
  return <SiteFooter />;
}
