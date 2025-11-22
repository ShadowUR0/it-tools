import messages from '@intlify/unplugin-vue-i18n/messages';
import { get } from '@vueuse/core';
import type { Plugin } from 'vue';
import { createI18n } from 'vue-i18n';

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages,
});

export const i18nPlugin: Plugin = {
  install: (app) => {
    app.use(i18n);
  },
};

export const translate = function (localeKey: string) {
  const currentLocale = get(i18n.global.locale);
  if (i18n.global.te(localeKey, currentLocale)) {
    return i18n.global.t(localeKey);
  }

  if (i18n.global.te(localeKey, 'en')) {
    return i18n.global.t(localeKey, 'en');
  }

  return localeKey;
};
