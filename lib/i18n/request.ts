import { getRequestConfig } from 'next-intl/server';
import { getLocaleFromCookie } from './server-cookie';

export default getRequestConfig(async () => {
  const locale = await getLocaleFromCookie();
  const messages = (await import(`./messages/${locale}.json`)).default;
  return { locale, messages };
});
