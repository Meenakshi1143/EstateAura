import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AppRoutes, ApplicationProviders } from './App';
import { SEOCollectorContext } from './components/SEOHead';

export function render(url, initialData = null) {
  const seoCollector = { current: null };
  const appHtml = renderToString(
    <StaticRouter location={url}>
      <SEOCollectorContext.Provider value={seoCollector}>
        <ApplicationProviders deferAuthStorage>
          <AppRoutes initialData={initialData} />
        </ApplicationProviders>
      </SEOCollectorContext.Provider>
    </StaticRouter>
  );

  return { appHtml, metadata: seoCollector.current };
}
