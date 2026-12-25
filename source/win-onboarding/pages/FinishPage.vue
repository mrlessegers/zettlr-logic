<template>
  <h1>{{ pageHeading }}</h1>

  <p>
    {{ outroStart }}
  </p>

  <p>
    {{ helpInfo }}
  </p>

  <div id="button-group">
    <button v-on:click="loadUrl(`${REPOSITORY_URL}/issues`)">
      {{ reportLabel }}
    </button>
    <button v-on:click="loadUrl(REPOSITORY_URL)">
      {{ sourceCodeLabel }}
    </button>
  </div>

  <SupportLogos></SupportLogos>
</template>

<script setup lang="ts">
import { trans } from 'source/common/i18n-renderer'
import { REPOSITORY_URL } from '@common/app-info'
import SupportLogos from '../SupportLogos.vue'

const pageHeading = trans('You\'re All Set!')
const outroStart = trans('We wish you a great writing experience! Remember to take a look at the preferences to tweak Zettlr even more.')
const helpInfo = trans('If something does not work, or you have an idea for a new feature, please tell us on GitHub.')

const reportLabel = trans('Report a problem')
const sourceCodeLabel = trans('View Source Code on GitHub')

function loadUrl (url: string) {
  window.location.href = url
}
</script>

<style lang="less">
#button-group {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  align-items: flex-start;
  margin: 20px 0;
}
</style>
