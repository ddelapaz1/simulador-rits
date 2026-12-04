import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ca from './locales/ca';
import es from './locales/es';

export const resources = {
  ca: { translation: ca },
  es: { translation: es },
} as const;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: 'ca',
    fallbackLng: 'ca',
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
