<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useCopy } from '@/composable/copy';
import { formatBytes } from '@/utils/convert';

type FormatOption = {
  label: string;
  mime: string;
  extension: string;
  supportsQuality: boolean;
};

const formats: FormatOption[] = [
  { label: 'PNG (.png)', mime: 'image/png', extension: 'png', supportsQuality: false },
  { label: 'JPEG (.jpg)', mime: 'image/jpeg', extension: 'jpg', supportsQuality: true },
  { label: 'WebP (.webp)', mime: 'image/webp', extension: 'webp', supportsQuality: true },
  { label: 'AVIF (.avif)', mime: 'image/avif', extension: 'avif', supportsQuality: true },
  { label: 'GIF (.gif)', mime: 'image/gif', extension: 'gif', supportsQuality: false },
  { label: 'BMP (.bmp)', mime: 'image/bmp', extension: 'bmp', supportsQuality: false },
];

const selectedFormat = ref<FormatOption>(formats[0]);
const quality = ref(90); // percentage

const sourceFile = ref<File | null>(null);
const sourcePreview = ref('');
const sourceError = ref('');

const convertedBlob = ref<Blob | null>(null);
const convertedPreview = ref('');
const convertedBase64 = ref('');
const converting = ref(false);
const convertError = ref('');

const { copy: copyBase64 } = useCopy({
  source: convertedBase64,
  text: 'Converted image (base64) copied to the clipboard',
});

const sourceSize = computed(() => (sourceFile.value ? formatBytes(sourceFile.value.size) : '–'));
const convertedSize = computed(() => (convertedBlob.value ? formatBytes(convertedBlob.value.size) : '–'));
const sourceName = computed(() => sourceFile.value?.name ?? 'No file selected');
const convertedName = computed(() => {
  const baseName = sourceFile.value?.name?.replace(/\.[^.]+$/, '') || 'converted-image';
  return `${baseName}.${selectedFormat.value.extension}`;
});
const showQuality = computed(() => selectedFormat.value.supportsQuality);

watch(selectedFormat, () => {
  resetConverted();
});

function resetConverted() {
  convertedBlob.value = null;
  convertedPreview.value = '';
  convertedBase64.value = '';
  convertError.value = '';
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Unable to read file'));
    reader.readAsDataURL(file);
  });
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Unable to process converted image'));
    reader.readAsDataURL(blob);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to load image preview'));
    img.src = src;
  });
}

async function onFileUpload(file: File) {
  sourceError.value = '';
  convertError.value = '';
  resetConverted();

  if (!file.type.startsWith('image/')) {
    sourceError.value = 'Only image files are supported.';
    return;
  }

  sourceFile.value = file;
  try {
    sourcePreview.value = await readFileAsDataUrl(file);
  }
  catch (error) {
    sourceError.value = (error as Error).message;
    sourceFile.value = null;
    sourcePreview.value = '';
  }
}

async function convertImage() {
  if (!sourcePreview.value) {
    convertError.value = 'Please upload an image first.';
    return;
  }

  converting.value = true;
  convertError.value = '';
  resetConverted();

  try {
    const img = await loadImage(sourcePreview.value);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Unable to create drawing context.');
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (output) => {
          if (output) {
            resolve(output);
          }
          else {
            reject(new Error('Conversion failed. Your browser may not support the selected format.'));
          }
        },
        selectedFormat.value.mime,
        selectedFormat.value.supportsQuality ? quality.value / 100 : undefined,
      );
    });

    convertedBlob.value = blob;
    convertedBase64.value = await blobToDataUrl(blob);
    convertedPreview.value = convertedBase64.value;
  }
  catch (error) {
    convertError.value = (error as Error).message;
  }
  finally {
    converting.value = false;
  }
}

function downloadConverted() {
  if (!convertedBase64.value) {
    return;
  }

  const a = document.createElement('a');
  a.href = convertedBase64.value;
  a.download = convertedName.value;
  a.click();
}
</script>

<template>
  <c-card title="Image format converter">
    <n-grid cols="1 900:3" x-gap="12" y-gap="12">
      <n-gi span="2">
        <c-file-upload
          title="Drag and drop an image here, or click to select one"
          accept="image/*"
          @file-upload="onFileUpload"
        />

        <n-space vertical size="large" mt-4>
          <n-grid cols="1 600:2" x-gap="12" y-gap="12">
            <n-gi>
              <c-select
                v-model:value="selectedFormat"
                label="Target format"
                label-position="left"
                label-width="120px"
                :options="formats.map((format) => ({
                  label: format.label,
                  value: format,
                }))"
              />
            </n-gi>
            <n-gi v-if="showQuality">
              <n-form-item label="Quality">
                <n-slider v-model:value="quality" :step="1" :min="1" :max="100" />
              </n-form-item>
            </n-gi>
          </n-grid>

          <div flex gap-4 items-center>
            <n-statistic label="Source" :value="sourceName" />
            <n-statistic label="Size" :value="sourceSize" />
            <n-tag v-if="sourceFile?.type" round type="success">
              {{ sourceFile?.type }}
            </n-tag>
          </div>

          <div flex gap-3>
            <c-button strong type="primary" :disabled="!sourcePreview" :loading="converting" @click="convertImage">
              Convert
            </c-button>
            <c-button :disabled="!convertedBase64" @click="downloadConverted">
              Download
            </c-button>
            <c-button tertiary :disabled="!convertedBase64" @click="copyBase64">
              Copy base64
            </c-button>
          </div>

          <n-alert v-if="sourceError" type="error" closable @close="sourceError = ''">
            {{ sourceError }}
          </n-alert>
          <n-alert v-if="convertError" type="error" closable @close="convertError = ''">
            {{ convertError }}
          </n-alert>
        </n-space>
      </n-gi>

      <n-gi>
        <div flex flex-col gap-3>
          <n-card size="small" title="Original">
            <div v-if="sourcePreview" flex flex-col items-center gap-2>
              <n-image
                :src="sourcePreview"
                object-fit="contain"
                :img-props="{ style: { maxWidth: '100%', maxHeight: '320px', objectFit: 'contain' } }"
              />
              <n-text depth="3">
                {{ sourceSize }}
              </n-text>
            </div>
            <n-empty v-else description="No image selected" />
          </n-card>

          <n-card size="small" title="Converted">
            <div v-if="convertedPreview" flex flex-col items-center gap-2>
              <n-image
                :src="convertedPreview"
                object-fit="contain"
                :img-props="{ style: { maxWidth: '100%', maxHeight: '320px', objectFit: 'contain' } }"
              />
              <n-space>
                <n-tag type="info" round>
                  {{ convertedName }}
                </n-tag>
                <n-tag type="success" round>
                  {{ selectedFormat.label }}
                </n-tag>
                <n-tag round>
                  {{ convertedSize }}
                </n-tag>
              </n-space>
            </div>
            <n-empty v-else description="Convert an image to preview" />
          </n-card>
        </div>
      </n-gi>
    </n-grid>
  </c-card>
</template>
