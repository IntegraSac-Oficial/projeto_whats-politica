import { useEffect } from 'react';
import { getBackendUrl } from 'config';
import { openApi } from 'services/api';

// ==============================|| DYNAMIC FAVICON ||============================== //

const DynamicFavicon = () => {
  useEffect(() => {
    const updateFavicon = async () => {
      try {
        const res = await openApi.get('/public-settings/appLogoFavicon');
        const faviconFilename = res.data;
        
        if (faviconFilename) {
          const faviconUrl = faviconFilename.startsWith('http') 
            ? faviconFilename 
            : `${getBackendUrl()}/public/${faviconFilename}`;
          
          // Atualiza o favicon no head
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
        // Silently fail - keep default favicon
      }
    };

    updateFavicon();
  }, []);

  return null;
};

export default DynamicFavicon;
