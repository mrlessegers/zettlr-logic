<template>
  <PopoverWrapper v-bind:target="props.target" v-on:close="emit('close')">
    <div class="publish-popover">
      <h3>{{ heading }}</h3>

      <template v-if="result !== undefined">
        <p>{{ result.message }}</p>
        <p v-if="result.url !== undefined">
          <a v-bind:href="result.url">{{ result.url }}</a>
        </p>
        <button v-on:click="emit('close')">
          {{ trans('Close') }}
        </button>
      </template>

      <p v-else-if="props.filePath === undefined">
        {{ trans('Open the document that you want to publish first.') }}
      </p>

      <template v-else>
        <template v-if="status !== undefined">
          <p><strong>{{ status.title }}</strong></p>
          <p class="hint">
            {{ stateLabel }}
          </p>

          <CheckboxControl
            v-if="status.kind === 'draft' && status.date !== undefined && status.date !== today"
            v-model="useToday"
            v-bind:label="trans('Change the date from %s to today', status.date)"
            v-bind:name="'publish-use-today'"
            v-bind:disabled="isWorking"
          ></CheckboxControl>

          <template v-if="usedFiles.length > 0">
            <p>{{ trans('Images and files in this document:') }}</p>
            <CheckboxControl
              v-for="file in usedFiles"
              v-bind:key="file.path"
              v-bind:model-value="included.includes(file.path)"
              v-bind:label="file.path"
              v-bind:name="`publish-${file.path}`"
              v-bind:disabled="isWorking"
              v-on:update:model-value="toggleFile(file.path, $event)"
            ></CheckboxControl>
          </template>

          <details v-if="unrelatedFiles.length > 0">
            <summary>{{ trans('Other changes that stay on this computer (%s)', unrelatedFiles.length) }}</summary>
            <div class="other-files">
              <CheckboxControl
                v-for="file in unrelatedFiles"
                v-bind:key="file.path"
                v-bind:model-value="included.includes(file.path)"
                v-bind:label="file.path"
                v-bind:name="`publish-${file.path}`"
                v-bind:disabled="isWorking"
                v-on:update:model-value="toggleFile(file.path, $event)"
              ></CheckboxControl>
            </div>
            <p class="hint">
              {{ trans('Tick a file to send it along.') }}
            </p>
          </details>

          <p v-if="status.unpushedCommits > 0" class="hint">
            {{ trans('This also sends %s earlier change(s) that you committed but did not send yet.', status.unpushedCommits) }}
          </p>
          <p class="hint">
            {{ trans('Goes to %s (%s) on GitHub.', status.repository, status.branch) }}
          </p>
        </template>

        <p v-if="error !== undefined" class="error" role="alert">
          {{ error }}
        </p>
        <p v-if="isWorking" class="hint" role="status">
          {{ trans('Working… You can keep writing.') }}
        </p>

        <template v-if="status !== undefined">
          <button
            class="main-action"
            v-bind:disabled="isWorking || !canSend"
            v-on:click="run(status.kind === 'draft' ? 'publish' : 'save')"
          >
            {{ mainLabel }}
          </button>
          <button
            v-if="status.kind === 'draft'"
            v-bind:disabled="isWorking || !hasChanges"
            v-on:click="run('save')"
          >
            {{ trans('Save draft to GitHub, not public') }}
          </button>
          <button v-bind:disabled="isWorking" v-on:click="run('pull')">
            {{ trans('Get newest version from GitHub') }}
          </button>
        </template>
      </template>
    </div>
  </PopoverWrapper>
</template>

<script setup lang="ts">
/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Publish Popover
 * CVM-Role:        View
 * License:         GNU GPL v3
 *
 * Description:     Shows what will be sent to the blog (or another Git
 *                  repository), and publishes it.
 *
 * END HEADER
 */

import { computed, ref } from 'vue'
import { trans } from '@common/i18n-renderer'
import PopoverWrapper from '@common/vue/PopoverWrapper.vue'
import CheckboxControl from '@common/vue/form/elements/CheckboxControl.vue'
import type { BlogResponse, PublishRequest, PublishResult, PublishStatus, PublishStatusRequest } from '@common/modules/blog/types'

const ipcRenderer = window.ipc

const props = defineProps<{
  target: HTMLElement
  filePath?: string
  windowId: string
  leafId?: string
}>()

const emit = defineEmits<(e: 'close') => void>()

const status = ref<PublishStatus|undefined>(undefined)
const result = ref<PublishResult|undefined>(undefined)
const error = ref<string|undefined>(undefined)
const isWorking = ref(false)
const useToday = ref(true)
const included = ref<string[]>([])

const now = new Date()
const today = [ now.getFullYear(), now.getMonth() + 1, now.getDate() ].map(n => String(n).padStart(2, '0')).join('-')

const usedFiles = computed(() => status.value?.otherChanges.filter(file => file.usedByDocument) ?? [])
const unrelatedFiles = computed(() => status.value?.otherChanges.filter(file => !file.usedByDocument) ?? [])

const hasChanges = computed(() => {
  return status.value !== undefined &&
    (status.value.documentChanged || included.value.length > 0 || status.value.unpushedCommits > 0)
})
// Publishing a draft is always a change
const canSend = computed(() => hasChanges.value || status.value?.kind === 'draft')

const heading = computed(() => status.value?.kind === 'file' ? trans('Send to GitHub') : trans('Publish'))

const stateLabel = computed(() => {
  if (status.value?.kind === 'draft') {
    return trans('This is a draft. Nobody can see it on your website yet.')
  } else if (!hasChanges.value) {
    return trans('There are no new changes to send.')
  } else if (status.value?.kind === 'live') {
    return trans('Your changes will be public on your website.')
  }
  return trans('This document has changes that are not on GitHub yet.')
})

const mainLabel = computed(() => {
  switch (status.value?.kind) {
    case 'draft': return trans('Publish post')
    case 'live': return trans('Publish changes')
    default: return trans('Send to GitHub')
  }
})

loadStatus().catch(err => console.error(err))

async function loadStatus (): Promise<void> {
  if (props.filePath === undefined) {
    return
  }

  const response: BlogResponse<PublishStatus> = await ipcRenderer.invoke('application', {
    command: 'publish-status',
    payload: { filePath: props.filePath } satisfies PublishStatusRequest
  })

  if (response.ok) {
    status.value = response.value
    included.value = usedFiles.value.map(file => file.path)
  } else {
    error.value = response.error
  }
}

function toggleFile (file: string, include: boolean): void {
  included.value = included.value.filter(other => other !== file)
  if (include) {
    included.value.push(file)
  }
}

async function run (mode: PublishRequest['mode']): Promise<void> {
  if (props.filePath === undefined || isWorking.value) {
    return
  }

  isWorking.value = true
  error.value = undefined
  try {
    const response: BlogResponse<PublishResult> = await ipcRenderer.invoke('application', {
      command: 'publish',
      payload: {
        filePath: props.filePath,
        mode,
        useToday: useToday.value,
        include: [...included.value],
        windowId: props.windowId,
        leafId: props.leafId
      } satisfies PublishRequest
    })

    if (response.ok) {
      result.value = response.value
    } else {
      // The draft may have become a post already, so look again
      await loadStatus()
      error.value = response.error
    }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    isWorking.value = false
  }
}
</script>

<style lang="css" scoped>
body {
  .publish-popover {
    width: 320px;
    padding: 10px;

    h3 { text-align: center; }

    p {
      margin: 6px 0;
      overflow-wrap: anywhere;
    }

    .hint {
      font-size: 90%;
      opacity: 0.8;
    }

    .error { color: rgb(200, 40, 40); }

    summary { cursor: pointer; }

    .other-files {
      max-height: 150px;
      overflow-y: auto;
    }

    button {
      width: 100%;
      margin: 4px 0;
    }

    .main-action { font-weight: bold; }

    .main-action:not(:disabled) {
      background-color: var(--system-accent-color);
      color: var(--system-accent-color-contrast);
    }
  }

  &.dark .publish-popover .error { color: rgb(255, 140, 140); }
}
</style>
