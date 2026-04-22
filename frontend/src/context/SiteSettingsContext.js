import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const DEFAULT_GENERAL_SETTINGS = {
  site_name: 'EduCatta',
  site_description: 'Educational Management System',
  contact_email: 'admin@educatta.com',
  timezone: 'UTC',
  date_format: 'DD/MM/YYYY',
  time_format: '24h',
  wwcc_document_url: '',
  wwcc_document_name: ''
};

const SiteSettingsContext = createContext(null);

export const useSiteSettings = () => {
  const context = useContext(SiteSettingsContext);

  if (!context) {
    throw new Error('useSiteSettings must be used within a SiteSettingsProvider');
  }

  return context;
};

export const SiteSettingsProvider = ({ children }) => {
  const [generalSettings, setGeneralSettings] = useState(DEFAULT_GENERAL_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const response = await api.get('/settings/general');
      const nextGeneral = {
        ...DEFAULT_GENERAL_SETTINGS,
        ...(response.data?.general || {})
      };

      setGeneralSettings(nextGeneral);
      return nextGeneral;
    } catch (error) {
      console.error('Error fetching public site settings:', error);
      setGeneralSettings(DEFAULT_GENERAL_SETTINGS);
      return DEFAULT_GENERAL_SETTINGS;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    const siteName = generalSettings.site_name || DEFAULT_GENERAL_SETTINGS.site_name;
    const siteDescription = generalSettings.site_description || DEFAULT_GENERAL_SETTINGS.site_description;

    document.title = siteName;

    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', siteDescription);
  }, [generalSettings]);

  const value = useMemo(
    () => ({
      loading,
      generalSettings,
      siteName: generalSettings.site_name || DEFAULT_GENERAL_SETTINGS.site_name,
      siteDescription: generalSettings.site_description || DEFAULT_GENERAL_SETTINGS.site_description,
      contactEmail: generalSettings.contact_email || DEFAULT_GENERAL_SETTINGS.contact_email,
      wwccDocumentUrl: generalSettings.wwcc_document_url || '',
      wwccDocumentName: generalSettings.wwcc_document_name || '',
      refreshSettings
    }),
    [generalSettings, loading, refreshSettings]
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
};