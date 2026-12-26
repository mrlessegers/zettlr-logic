<template>
  <WindowChrome
    v-bind:title="windowTitle"
    v-bind:titlebar="true"
    v-bind:menubar="false"
    v-bind:show-statusbar="true"
    v-bind:statusbar-controls="statusbarControls"
    v-bind:disable-vibrancy="true"
    v-on:statusbar-click="handleClick($event)"
  >
    <div id="insert-images">
      <div class="previews">
        <figure v-for="preview in previews" v-bind:key="preview.url">
          <img v-bind:src="preview.url" v-bind:alt="preview.image.name" v-on:load="setDimensions(preview, $event)">
          <figcaption>{{ describe(preview) }}</figcaption>
        </figure>
      </div>

      <TextControl
        v-if="previews.length === 1"
        v-model="fileName"
        v-bind:label="trans('File name')"
        v-bind:name="'file-name'"
        v-bind:autofocus="true"
        v-on:confirm="handleClick('insert')"
        v-on:escape="handleClick('cancel')"
      ></TextControl>
      <File
        v-model="targetDir"
        v-bind:label="trans('Save to folder')"
        v-bind:name="'target-dir'"
        v-bind:directory="true"
      ></File>
      <SelectControl
        v-model="size"
        v-bind:label="trans('Size in the text')"
        v-bind:name="'size'"
        v-bind:options="sizeOptions"
      ></SelectControl>
      <template v-if="canResizeAny && largestSide > 0">
        <NumberControl
          v-model="longestSide"
          v-bind:label="trans('Longest side of the saved file, in pixels')"
          v-bind:name="'longest-side'"
          v-bind:min="1"
          v-bind:max="largestSide"
          v-bind:reset="largestSide"
          v-on:confirm="handleClick('insert')"
          v-on:escape="handleClick('cancel')"
        ></NumberControl>
        <p class="hint">
          {{ trans('Smaller files load faster. Your original photo is not changed.') }}
        </p>
      </template>
      <p v-if="isBlog" class="hint">
        {{ trans('Hidden details, such as the place where a photo was taken, are removed from the copy for your blog.') }}
      </p>
      <p v-if="error !== undefined" class="error" role="alert">
        {{ error }}
      </p>
    </div>
  </WindowChrome>
</template>

<script setup lang="ts">
/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        InsertImages
 * CVM-Role:        View
 * License:         GNU GPL v3
 *
 * Description:     Asks the user how to save images and how large they should
 *                  be, before they are inserted into a document.
 *
 * END HEADER
 */

import WindowChrome from '@common/vue/window/WindowChrome.vue'
import TextControl from '@common/vue/form/elements/TextControl.vue'
import NumberControl from '@common/vue/form/elements/NumberControl.vue'
import SelectControl from '@common/vue/form/elements/SelectControl.vue'
import File from '@common/vue/form/elements/FileControl.vue'
import { trans } from '@common/i18n-renderer'
import { computed, ref } from 'vue'
import { type StatusbarControl } from '@common/vue/window/WindowStatusbar.vue'
import { getImageWidths, type ImageFile, type InsertImagesChoice, type InsertImagesInfo } from '@common/modules/insert-images/types'
import { canResize, createPreviewURL, fitInto, resizeImage } from './resize-image'

interface Preview {
  image: ImageFile
  url: string
  width: number
  height: number
}

/** Large enough for sharp images on websites, but not as large as phone photos */
const LONGEST_SIDE_BLOG = 2000

const ipcRenderer = window.ipc

const previews = ref<Preview[]>([])
const fileName = ref('')
const targetDir = ref('')
const isBlog = ref(false)
const size = ref<'original'|'small'|'medium'|'large'>('original')
const longestSide = ref(0)
const isSaving = ref(false)
const error = ref<string|undefined>(undefined)

const windowTitle = trans('Insert image')
const statusbarControls: StatusbarControl[] = [
  { type: 'button', label: trans('Insert'), id: 'insert' },
  { type: 'button', label: trans('Cancel'), id: 'cancel' }
]

const canResizeAny = computed(() => previews.value.some(({ image }) => canResize(image)))
const largestSide = computed(() => Math.max(0, ...previews.value
  .filter(({ image }) => canResize(image))
  .map(({ width, height }) => Math.max(width, height))
))

const sizeOptions = computed<Record<string, string>>(() => {
  const { small, medium, large } = getImageWidths(isBlog.value)
  return {
    original: trans('Original size'),
    small: `${trans('Small')} (${small})`,
    medium: `${trans('Medium')} (${medium})`,
    large: `${trans('Large')} (${large})`
  }
})

ipcRenderer.invoke('insert-images-info')
  .then((info: InsertImagesInfo) => {
    isBlog.value = info.isBlog
    targetDir.value = info.targetDir
    fileName.value = info.images[0].name
    previews.value = info.images.map(image => ({ image, url: createPreviewURL(image), width: 0, height: 0 }))
  })
  .catch(err => { error.value = String(err) })

function setDimensions (preview: Preview, event: Event): void {
  const { naturalWidth, naturalHeight } = event.target as HTMLImageElement
  preview.width = naturalWidth
  preview.height = naturalHeight
  longestSide.value = isBlog.value ? Math.min(largestSide.value, LONGEST_SIDE_BLOG) : largestSide.value
}

function describe ({ image, width, height }: Preview): string {
  if (width === 0) {
    return image.name
  }

  const before = `${width} × ${height}`
  const fitted = fitInto(width, height, longestSide.value)
  const isSmaller = canResize(image) && fitted.width < width
  return isSmaller ? `${before} → ${fitted.width} × ${fitted.height} px` : `${before} px`
}

async function insert (): Promise<void> {
  if (isSaving.value || previews.value.length === 0) {
    return
  }

  isSaving.value = true
  error.value = undefined
  try {
    const images: ImageFile[] = []
    for (const { image } of previews.value) {
      const { name, data } = longestSide.value > 0 ? await resizeImage(image, longestSide.value) : image
      images.push({ name: previews.value.length === 1 ? fileName.value : name, data })
    }

    const choice: InsertImagesChoice = {
      images,
      targetDir: targetDir.value,
      width: size.value === 'original' ? undefined : getImageWidths(isBlog.value)[size.value]
    }
    ipcRenderer.send('insert-images-ready', choice)
  } catch (err: unknown) {
    error.value = trans('This did not work: %s', err instanceof Error ? err.message : String(err))
    isSaving.value = false
  }
}

function handleClick (controlID: string): void {
  if (controlID === 'insert') {
    insert().catch(err => console.error(err))
  } else if (controlID === 'cancel') {
    ipcRenderer.send('window-controls', { command: 'win-close' })
  }
}
</script>

<style lang="less">
div#insert-images {
  padding: 10px;

  .previews {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    max-height: 45vh;
    overflow: auto;

    figure {
      margin: 0;
      text-align: center;
      font-size: 90%;
    }

    img {
      max-width: 100%;
      max-height: 30vh;
    }
  }

  .form-control { margin: 10px 0; }

  .hint {
    margin: 6px 0;
    font-size: 90%;
    opacity: 0.8;
  }

  .error {
    margin: 6px 0;
    color: rgb(200, 40, 40);
  }
}

body.dark div#insert-images .error { color: rgb(255, 140, 140); }
</style>
