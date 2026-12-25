<template>
  <PopoverWrapper v-bind:target="props.target" v-on:close="emit('close')">
    <form class="blog-post-popover" v-on:submit.prevent="save()">
      <h3>{{ isNew ? trans('New blog post') : trans('Post details') }}</h3>

      <template v-if="isLoaded && blog === undefined && error === undefined">
        <p>{{ trans('No blog found. Open the folder of your blog first, for example “temporalimprints”.') }}</p>
        <button type="button" v-on:click="openWorkspace()">
          {{ trans('Open workspace…') }}
        </button>
      </template>

      <template v-else-if="blog !== undefined">
        <button v-if="!isNew" type="button" v-on:click="isNew = true">
          {{ trans('Start a new post instead') }}
        </button>

        <TextControl
          ref="titleField"
          v-model="fields.title"
          v-bind:label="trans('Title')"
          v-bind:name="'blog-title'"
        ></TextControl>
        <TextControl
          v-model="fields.title_fil"
          v-bind:label="trans('Title in Filipino (optional)')"
          v-bind:name="'blog-title-fil'"
        ></TextControl>
        <div class="form-control">
          <label for="blog-date">{{ trans('Date') }}</label>
          <input
            id="blog-date" v-model="fields.date" type="date"
            required
          >
        </div>
        <TextControl
          v-model="categoryText"
          v-bind:label="trans('Categories, separated by commas')"
          v-bind:name="'blog-categories'"
        ></TextControl>
        <div class="category-list">
          <button
            v-for="category in blog.categories"
            v-bind:key="category"
            type="button"
            v-bind:class="{ active: fields.categories.includes(category) }"
            v-bind:aria-pressed="fields.categories.includes(category)"
            v-on:click="toggleCategory(category)"
          >
            {{ fields.categories.includes(category) ? '✓ ' : '' }}{{ category }}
          </button>
        </div>

        <TextControl
          v-model="fields.thumbnail"
          v-bind:label="trans('Thumbnail (the image under the title)')"
          v-bind:placeholder="'/assets/img/still.jpg'"
          v-bind:name="'blog-thumbnail'"
        ></TextControl>
        <button type="button" v-on:click="chooseThumbnail()">
          {{ trans('Choose image…') }}
        </button>
        <SelectControl
          v-model="fields.thumbnail_size"
          v-bind:label="trans('Thumbnail size')"
          v-bind:options="sizeOptions"
          v-bind:name="'blog-thumbnail-size'"
        ></SelectControl>
        <TextControl
          v-model="fields.thumbnail_caption"
          v-bind:label="trans('Thumbnail caption')"
          v-bind:placeholder="'*Vivre sa vie* (1962), dir. Jean-Luc Godard'"
          v-bind:name="'blog-caption'"
        ></TextControl>
        <TextControl
          v-model="fields.thumbnail_caption_fil"
          v-bind:label="trans('Thumbnail caption in Filipino (optional)')"
          v-bind:name="'blog-caption-fil'"
        ></TextControl>

        <p class="hint">
          {{ isNew
            ? trans('This creates a draft. It stays off your website until you publish it.')
            : trans('This changes the header of the open post.') }}
        </p>
      </template>

      <p v-if="error !== undefined" class="error" role="alert">
        {{ error }}
      </p>

      <button
        v-if="blog !== undefined" type="submit" class="main-action"
        v-bind:disabled="isSaving"
      >
        {{ isNew ? trans('Create draft') : trans('Save details') }}
      </button>
    </form>
  </PopoverWrapper>
</template>

<script lang="ts">
import type { PostFields } from '@common/modules/blog/types'

// Clicking outside closes the popover, which should not cost the user what they
// have entered for a new post. So this remains until the post is created.
let unfinishedPost: PostFields|undefined
</script>

<script setup lang="ts">
/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Blog post Popover
 * CVM-Role:        View
 * License:         GNU GPL v3
 *
 * Description:     A form to start a blog post, or to edit the details in the
 *                  header of the open post.
 *
 * END HEADER
 */

import { computed, nextTick, ref, watch } from 'vue'
import { trans } from '@common/i18n-renderer'
import PopoverWrapper from '@common/vue/PopoverWrapper.vue'
import SelectControl from '@common/vue/form/elements/SelectControl.vue'
import TextControl from '@common/vue/form/elements/TextControl.vue'
import {
  THUMBNAIL_SIZES,
  type AddImageRequest,
  type BlogInfo,
  type BlogInfoRequest,
  type BlogResponse,
  type NewPostRequest,
  type SavePostDetailsRequest
} from '@common/modules/blog/types'
import type { RequestFilesIPCAPI } from '@providers/windows'

const ipcRenderer = window.ipc

const props = defineProps<{
  target: HTMLElement
  filePath?: string
  /** Whether to start a new post even if a post is open */
  startNew: boolean
  windowId: string
  leafId?: string
}>()

const emit = defineEmits<(e: 'close') => void>()

const blog = ref<BlogInfo|undefined>(undefined)
const isLoaded = ref(false)
const isNew = ref(true)
const isSaving = ref(false)
const error = ref<string|undefined>(undefined)
const fields = ref<PostFields>(emptyPost())
const categoryText = ref('')
const titleField = ref<InstanceType<typeof TextControl>|null>(null)

const sizeOptions = computed(() => {
  const options: Record<string, string> = {
    '': trans('Default (full)'),
    full: trans('Full'),
    wide: trans('Wide'),
    left: trans('Left, text wraps around it'),
    right: trans('Right, text wraps around it')
  }
  const current = fields.value.thumbnail_size
  if (!THUMBNAIL_SIZES.some(size => size === current)) {
    options[current] = current // Do not lose what is in the post
  }
  return options
})

watch(categoryText, text => {
  fields.value.categories = text.split(',').map(category => category.trim()).filter(category => category !== '')
})

watch(isNew, value => {
  showFields(value ? unfinishedPost ?? emptyPost() : blog.value?.post ?? emptyPost())
})

watch(fields, value => {
  if (isNew.value && isLoaded.value) {
    unfinishedPost = value
  }
}, { deep: true })

load().catch(err => console.error(err))

function emptyPost (): PostFields {
  const now = new Date()
  return {
    title: '',
    title_fil: '',
    date: [ now.getFullYear(), now.getMonth() + 1, now.getDate() ].map(n => String(n).padStart(2, '0')).join('-'),
    categories: ['essays'],
    thumbnail: '',
    thumbnail_size: '',
    thumbnail_caption: '',
    thumbnail_caption_fil: ''
  }
}

function showFields (post: PostFields): void {
  fields.value = { ...post, categories: [...post.categories] }
  categoryText.value = post.categories.join(', ')
}

/** Runs a command, and shows the error if there is one */
async function invoke<T> (command: string, payload: unknown): Promise<{ value: T }|undefined> {
  error.value = undefined
  const response: BlogResponse<T> = await ipcRenderer.invoke('application', { command, payload })
  if (response.ok) {
    return { value: response.value }
  }
  error.value = response.error
}

async function load (): Promise<void> {
  const response = await invoke<BlogInfo|undefined>('blog-info', { filePath: props.filePath } satisfies BlogInfoRequest)
  blog.value = response?.value
  isNew.value = props.startNew || blog.value?.post === undefined
  showFields(isNew.value ? unfinishedPost ?? emptyPost() : blog.value!.post!)
  isLoaded.value = true
  await nextTick()
  titleField.value?.focus()
}

async function openWorkspace (): Promise<void> {
  await ipcRenderer.invoke('application', { command: 'root-open-workspaces' })
  await load()
}

function toggleCategory (category: string): void {
  const { categories } = fields.value
  categoryText.value = (categories.includes(category)
    ? categories.filter(other => other !== category)
    : [ ...categories, category ]
  ).join(', ')
}

async function chooseThumbnail (): Promise<void> {
  const [imagePath] = await ipcRenderer.invoke('request-files', {
    filters: [{ name: trans('Images'), extensions: [ 'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif' ] }],
    multiSelection: false
  } satisfies RequestFilesIPCAPI) as string[]

  if (imagePath !== undefined && blog.value !== undefined) {
    const payload: AddImageRequest = { root: blog.value.root, imagePath }
    const response = await invoke<string>('blog-add-image', payload)
    if (response !== undefined) {
      fields.value.thumbnail = response.value
    }
  }
}

async function save (): Promise<void> {
  if (blog.value === undefined || isSaving.value) {
    return
  }

  isSaving.value = true
  try {
    // Vue's reactive objects cannot be sent to the main process
    const post: PostFields = JSON.parse(JSON.stringify(fields.value))
    if (isNew.value) {
      const { windowId, leafId } = props
      const payload: NewPostRequest = { root: blog.value.root, fields: post, windowId, leafId }
      if (await invoke('blog-new-post', payload) !== undefined) {
        unfinishedPost = undefined
        emit('close')
      }
    } else if (props.filePath !== undefined) {
      const payload: SavePostDetailsRequest = { filePath: props.filePath, fields: post }
      if (await invoke('blog-save-details', payload) !== undefined) {
        emit('close')
      }
    }
  } finally {
    isSaving.value = false
  }
}
</script>

<style lang="css" scoped>
body {
  .blog-post-popover {
    width: 340px;
    box-sizing: border-box;
    /* Leaves room for the scrollbar, since this form is long */
    padding: 10px 25px 10px 10px;

    h3 { text-align: center; }

    .form-control { margin: 8px 0; }

    /* Inputs in popovers are made for large numbers by default */
    :deep(input) {
      width: 100%;
      font-size: inherit;
      text-align: left;
    }

    .hint {
      margin: 6px 0;
      font-size: 90%;
      opacity: 0.8;
    }

    .error {
      margin: 6px 0;
      color: rgb(200, 40, 40);
    }

    > button { width: 100%; }

    .category-list {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 8px;

      button {
        font-size: 90%;
        padding: 2px 6px;

        &.active {
          background-color: var(--system-accent-color);
          color: var(--system-accent-color-contrast);
        }
      }
    }

    .main-action { font-weight: bold; }

    .main-action:not(:disabled) {
      background-color: var(--system-accent-color);
      color: var(--system-accent-color-contrast);
    }
  }

  &.dark .blog-post-popover .error { color: rgb(255, 140, 140); }
}
</style>
