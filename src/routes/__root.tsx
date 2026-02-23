import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router';

import Header from '@/client/components/Header';

import appCss from '../client/styles.css?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'askew',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="bg-dust-grey-950 text-dust-grey-100">
        <Header />
        {children}
        <Scripts />
      </body>
    </html>
  );
}
