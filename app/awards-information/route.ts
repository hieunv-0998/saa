import { permanentRedirect } from 'next/navigation';

export function GET(request: Request) {
  const url = new URL(request.url);
  permanentRedirect(`/awards${url.hash}`);
}
