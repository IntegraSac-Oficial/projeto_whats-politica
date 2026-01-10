import { useState, useEffect } from 'react';
import useSettings from '../useSettings';
import { openApi } from '../../services/api';

const useLandingSettings = () => {
  const { getPublicSetting } = useSettings();
  const [settings, setSettings] = useState({
    heroTitle: '',
    heroSubtitle: '',
    heroDescription: '',
    ctaText: '',
    featuresTitle: '',
    plansTitle: '',
    plansSubtitle: '',
    heroImage: null,
    featureImage1: null,
    featureImage2: null,
    featureImage3: null,
    showPlans: true,
    showFeatures: true,
    footerDescription: '',
    footerCopyright: '',
    footerIcon: '💬',
    showFooter: true,
    // Colors
    colorBackground: '#0f172a',
    colorPrimary: '#10b981',
    colorTextPrimary: '#ffffff',
    colorTextSecondary: '#94a3b8',
    colorBorder: '#1e293b',
    loading: true
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [
          heroTitle,
          heroSubtitle,
          heroDescription,
          ctaText,
          featuresTitle,
          plansTitle,
          plansSubtitle,
          heroImage,
          featureImage1,
          featureImage2,
          featureImage3,
          showPlans,
          showFeatures,
          footerDescription,
          footerCopyright,
          footerIcon,
          showFooter,
          colorBackground,
          colorPrimary,
          colorTextPrimary,
          colorTextSecondary,
          colorBorder
        ] = await Promise.all([
          getPublicSetting('landingHeroTitle'),
          getPublicSetting('landingHeroSubtitle'),
          getPublicSetting('landingHeroDescription'),
          getPublicSetting('landingCtaText'),
          getPublicSetting('landingFeaturesTitle'),
          getPublicSetting('landingPlansTitle'),
          getPublicSetting('landingPlansSubtitle'),
          getPublicSetting('landingHeroImage'),
          getPublicSetting('landingFeatureImage1'),
          getPublicSetting('landingFeatureImage2'),
          getPublicSetting('landingFeatureImage3'),
          getPublicSetting('landingShowPlans'),
          getPublicSetting('landingShowFeatures'),
          getPublicSetting('landingFooterDescription'),
          getPublicSetting('landingFooterCopyright'),
          getPublicSetting('landingFooterIcon'),
          getPublicSetting('landingFooterShow'),
          getPublicSetting('landingColorBackground'),
          getPublicSetting('landingColorPrimary'),
          getPublicSetting('landingColorTextPrimary'),
          getPublicSetting('landingColorTextSecondary'),
          getPublicSetting('landingColorBorder')
        ]);

        console.log('Landing settings carregadas (RAW):', {
          heroImage,
          featureImage1,
          featureImage2,
          featureImage3,
          colorBackground: { value: colorBackground, type: typeof colorBackground, isNull: colorBackground === null, isUndefined: colorBackground === undefined },
          colorPrimary: { value: colorPrimary, type: typeof colorPrimary, isNull: colorPrimary === null, isUndefined: colorPrimary === undefined },
          colorTextPrimary: { value: colorTextPrimary, type: typeof colorTextPrimary, isNull: colorTextPrimary === null, isUndefined: colorTextPrimary === undefined },
          colorTextSecondary: { value: colorTextSecondary, type: typeof colorTextSecondary, isNull: colorTextSecondary === null, isUndefined: colorTextSecondary === undefined },
          colorBorder: { value: colorBorder, type: typeof colorBorder, isNull: colorBorder === null, isUndefined: colorBorder === undefined }
        });

        setSettings({
          heroTitle: heroTitle || 'Bem-vindo ao HelpchatsV2',
          heroSubtitle: heroSubtitle || 'Sua solução completa para atendimento ao cliente',
          heroDescription: heroDescription || 'Gerencie tickets, organize conversas e ofereça suporte excepcional aos seus clientes.',
          ctaText: ctaText || 'Começar Agora',
          featuresTitle: featuresTitle || 'Recursos Poderosos',
          plansTitle: plansTitle || 'Escolha seu Plano',
          plansSubtitle: plansSubtitle || 'Planos flexíveis para atender sua necessidade',
          heroImage: heroImage || null,
          featureImage1: featureImage1 || null,
          featureImage2: featureImage2 || null,
          featureImage3: featureImage3 || null,
          showPlans: showPlans === 'true' || showPlans === true,
          showFeatures: showFeatures === 'true' || showFeatures === true,
          footerDescription: footerDescription || 'A solução definitiva para empresas que buscam excelência no atendimento via WhatsApp utilizando o poder da Inteligência Artificial.',
          footerCopyright: footerCopyright || `© ${new Date().getFullYear()} HelpchatsV2. Todos os direitos reservados.`,
          footerIcon: footerIcon || '💬',
          showFooter: showFooter === 'true' || showFooter === true,
          colorBackground: (colorBackground !== null && colorBackground !== undefined && colorBackground !== '') ? colorBackground : '#0f172a',
          colorPrimary: (colorPrimary !== null && colorPrimary !== undefined && colorPrimary !== '') ? colorPrimary : '#10b981',
          colorTextPrimary: (colorTextPrimary !== null && colorTextPrimary !== undefined && colorTextPrimary !== '') ? colorTextPrimary : '#ffffff',
          colorTextSecondary: (colorTextSecondary !== null && colorTextSecondary !== undefined && colorTextSecondary !== '') ? colorTextSecondary : '#94a3b8',
          colorBorder: (colorBorder !== null && colorBorder !== undefined && colorBorder !== '') ? colorBorder : '#1e293b',
          loading: false
        });
      } catch (error) {
        console.error('Erro ao carregar configurações da landing page:', error);
        setSettings(prev => ({ ...prev, loading: false }));
      }
    };

    loadSettings();
  }, [getPublicSetting]);

  const loadPlans = async () => {
    try {
      const { data } = await openApi.request({
        url: '/plans/list?listPublic=false',
        method: 'GET'
      });
      return data || [];
    } catch (error) {
      console.error('Erro ao carregar planos:', error);
      return [];
    }
  };

  return {
    ...settings,
    loadPlans
  };
};

export default useLandingSettings;

