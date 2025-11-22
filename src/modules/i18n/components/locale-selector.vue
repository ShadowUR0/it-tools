<script setup lang="ts">
const { availableLocales, locale } = useI18n();

const localesLong: Record<string, string> = {
  ar: 'العربية',
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  jp: '日本語',
  zh: '中文',
  vi: 'Tiếng Việt',
  no: 'Norsk',
  pt: 'Português',
  uk: 'Українська',
  tr: 'Türkçe',
  th: 'ไทย',
  sv: 'Svenska',
  ro: 'Română',
  pl: 'Polski',
  nl: 'Nederlands',
  ko: '한국어',
  id: 'Indonesia',
  hu: 'Magyar',
  hi: 'हिन्दी',
  el: 'Ελληνικά',
  da: 'Dansk',
  cs: 'Čeština',
};

const localeOptions = computed(() =>
  availableLocales.map(locale => ({
    label: localesLong[locale] ?? locale,
    value: locale,
  })),
);
</script>

<template>
  <c-select
    v-model:value="locale"
    :options="localeOptions"
    placeholder="Select a language"
    w-100px
  />
</template>
