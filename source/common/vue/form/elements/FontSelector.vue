<template>
  <div v-bind:class="{ inline: props.inline === true, 'form-control': true }">
    <label v-if="props.label" v-bind:for="fieldID">{{ props.label }}</label>
    <select
      v-bind:id="fieldID"
      v-bind:value="props.modelValue"
      v-bind:disabled="props.disabled"
      v-bind:name="props.name"
      v-bind:class="{ 'font-select': true, inline: props.inline === true }"
      v-bind:style="{ fontFamily: getFontStack(props.modelValue) }"
      v-on:change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option value="">
        {{ props.defaultLabel }}
      </option>
      <optgroup
        v-for="group in groups"
        v-bind:key="group.label"
        v-bind:label="group.label"
      >
        <option
          v-for="font in group.fonts"
          v-bind:key="font.name"
          v-bind:value="font.name"
          v-bind:disabled="!installedFonts.has(font.name)"
          v-bind:style="{ fontFamily: installedFonts.has(font.name) ? getFontStack(font.name) : undefined }"
        >
          {{ installedFonts.has(font.name) ? font.name : trans('%s (not installed)', font.name) }}
        </option>
      </optgroup>
    </select>
  </div>
</template>

<script setup lang="ts">
/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        FontSelector
 * CVM-Role:        View
 * Maintainer:      mrlessegers
 * License:         GNU GPL v3
 *
 * Description:     Displays a dropdown in which every font is shown in its own
 *                  typeface. Fonts missing on this computer are disabled.
 *
 * END HEADER
 */

import { computed } from 'vue'
import { trans } from '@common/i18n-renderer'
import { EDITOR_FONTS, getFontStack, getInstalledFonts } from '@common/util/editor-fonts'

const props = defineProps<{
  modelValue: string
  /** What to call the empty choice, i.e., not selecting any font */
  defaultLabel: string
  disabled?: boolean
  inline?: boolean
  label?: string
  name?: string
}>()

const emit = defineEmits<(e: 'update:modelValue', val: string) => void>()

const installedFonts = getInstalledFonts()

const groups = [
  { label: trans('Serif'), fonts: EDITOR_FONTS.filter(font => font.category === 'serif') },
  { label: trans('Sans-serif'), fonts: EDITOR_FONTS.filter(font => font.category === 'sans-serif') },
  { label: trans('Typewriter'), fonts: EDITOR_FONTS.filter(font => font.category === 'monospace') }
]

const fieldID = computed<string>(() => 'form-font-' + (props.name ?? ''))
</script>

<style lang="css" scoped>
/* The native macOS menu ignores the font of individual options. This opts into
the dropdown drawn by Chromium, which respects it. */
.font-select, .font-select::picker(select) {
  appearance: base-select;
}

/* NOTE: The generic form styles set `display: block`, which would move the arrow
below the font name, hence the higher specificity. */
.form-control select.font-select {
  display: flex;
  align-items: center;

  &.inline { display: inline-flex; }
}

.font-select {
  font-size: 14px;
  /* Keep the same height regardless of the selected font's metrics */
  line-height: 20px;

  &::picker(select) {
    max-height: 320px;
    padding: 4px;
    border: 1px solid rgb(180, 180, 180);
    border-radius: 6px;
    background-color: white;
    color: #333;
  }

  optgroup {
    font-family: system-ui, sans-serif;
    font-size: 11px;
  }

  option {
    font-size: 15px;
    padding: 4px 6px;
    border-radius: 4px;
  }
}

body.dark .font-select::picker(select) {
  border-color: rgb(120, 120, 120);
  background-color: rgb(60, 60, 60);
  color: rgb(230, 230, 230);
  color-scheme: dark;
}
</style>
