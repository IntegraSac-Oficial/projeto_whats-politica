import { useEffect } from 'react';
import { getBackendUrl } from 'config';
import { openApi } from 'services/api';

// ==============================|| DYNAMIC FAVICON & TITLE ||============================== //

const DynamicFavicon = () => {
  useEffect(() => {
    const updateBranding = async () => {
      try {
        const [faviconRes, nameRes] = await Promise.allSettled([
          openApi.get('/public-settings/appLogoFavicon'),
          openApi.get('/public-settings/appName')
        ]);

        // Atualiza o título da aba do navegador
        const appName = nameRes.status === 'fulfilled' ? nameRes.value.data : null;
        if (appName) {
          document.title = appName;
          localStorage.setItem('appName', appName);
        }

        // Atualiza o favicon no head
        const faviconFilename = faviconRes.status === 'fulfilled' ? faviconRes.value.data : null;
        if (faviconFilename) {
          const faviconUrl = faviconFilename.startsWith('http') 
            ? faviconFilename 
            : `${getBackendUrl()}/public/${faviconFilename}`;
          
          let link = document.querySelector("link[rel*='icon']");
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
          }
          link.type = 'image/png';
          link.href = faviconUrl;
        }
      } catch (err) {
        // Silently fail - keep defaults
      }
    };

    updateBranding();
  }, []);

  return null;
};

export default DynamicFavicon;
