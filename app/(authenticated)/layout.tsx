// Route-group layout for authenticated routes. Pass-through — the auth check
// is enforced by middleware.ts. This file exists to signal at the filesystem
// level that any route under this group requires authentication.

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
