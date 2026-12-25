<template>
  <div id="about-general">
    <h1 id="main-heading">
      {{ APP_NAME }} {{ RELEASE_VERSION }}
    </h1>
    <p id="uuid">
      UUID: {{ configStore.config.uuid }}
    </p>
    <p>
      This app is a modified version of
      <a href="https://github.com/Zettlr/Zettlr">Zettlr</a>
      {{ ZETTLR_BASE_VERSION }}, created by Hendrik Erz and its contributors. Nearly everything in it is their work. It is not
      an official Zettlr release, and the makers of Zettlr have not checked or
      endorsed it.
    </p>
    <p>
      Copyright &copy; 2017&ndash;{{ year }} Hendrik Erz and the Zettlr
      contributors. This app is free software under the GNU GPL v3 license and
      comes without any warranty. See the
      <a v-bind:href="REPOSITORY_URL">source code</a> and the
      <a v-bind:href="`${REPOSITORY_URL}/blob/main/CREDITS.md`">full credits</a>.
      The licenses of all included software are in the Help menu, under
      &ldquo;{{ licensesLabel }}&rdquo;.
    </p>
    <p>
      Thanks to the developers of Electron, Node.js, CodeMirror, the Citation
      Style Language, and Pandoc, which this app builds on:
    </p>

    <div class="projects">
      <div class="flex">
        <a href="http://electronjs.org/">
          <img
            src="./assets/electron-official-logo.svg"
            alt="Electron Logo" title="Electron"
          >
        </a>
      </div>
      <div class="flex">
        <a href="https://nodejs.org/">
          <img
            src="./assets/nodejs-official-logo.png"
            style="" alt="Node.js Logo" title="Node.js"
          >
        </a>
      </div>
      <div class="flex">
        <a href="https://codemirror.net/">
          <img
            src="./assets/codemirror-official-logo.png"
            style="" alt="CodeMirror Logo"
            title="CodeMirror"
          >
        </a>
      </div>
      <div class="flex">
        <a href="https://citationstyles.org/">
          <img
            src="./assets/csl-official-logo.svg"
            style="" alt="Citation Style Language Logo"
            title="Citation Style Language (CSL)"
          >
        </a>
      </div>
      <div class="flex">
        <a href="https://www.pandoc.org">
          <img
            src="./assets/pandoc.svg"
            style="" alt="Pandoc"
            title="Pandoc"
          >
        </a>
      </div>
    </div>
    <hr>
    <p>
      <span>{{ CSLInfo }}</span>
      <a href="https://citationstyles.org">CitationStyles.org</a>
    </p>
    <hr>
    <p>
      {{ LanguageToolInfo }}
      <a href="https://languagetool.org/legal/privacy">{{ ltPrivacyLinkLabel }}</a>.
    </p>
    <hr>
    <p>{{ nodeTrademark }}</p>
  </div>
</template>

<script setup lang="ts">
/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        GeneralTab
 * CVM-Role:        View
 * Maintainer:      Hendrik Erz
 * License:         GNU GPL v3
 *
 * Description:     This file contains the initial tab for the about window.
 *
 * END HEADER
 */

import { trans } from '@common/i18n-renderer'
import { APP_NAME, RELEASE_VERSION, REPOSITORY_URL, ZETTLR_BASE_VERSION } from '@common/app-info'
import { useConfigStore } from 'source/pinia'

const configStore = useConfigStore()

const year = new Date().getFullYear()
const licensesLabel = trans('Licenses and credits')
const CSLInfo = trans('Zettlr makes use of citeproc to display citations directly in the editor. To this end, Zettlr uses the CitationStyleLanguage (CSL) language and style files. The files have been shipped unaltered with author metadata. More information:')
const nodeTrademark = trans('All logos and brand names are subject to their rightful owners. Besides using their code, Zettlr is in no way affiliated with any of these projects. Node.js is a trademark of Joyent, Inc.')
const LanguageToolInfo = trans('Zettlr offers an integration with LanguageTool.org, a service provided by LanguageTooler GmbH. Using this service requires an internet connection and is subject to the privacy policy of LanguageTooler GmbH or the corresponding server that you use.')
const ltPrivacyLinkLabel = trans('View the Privacy Policy by LanguageTooler GmbH')
</script>

<style lang="css" scoped>
div#about-general {
  * {
    /* Reset the default removed margin on simple p-elements etc., which is
    currently applied in the geometry CSS. */
    margin: revert;
  }

  h1#main-heading {
    margin-bottom: 0px;
  }

  p#uuid {
    font-family: Inconsolata, monospace;
    color: rgb(80, 80, 80);
    font-size: 80%;
    margin-top: 0px;
    user-select: text;
    cursor: text;
  }

  div.projects {
    display: flex;
    justify-content: space-between;
    align-items: center;

    div.flex {
      flex: 1;
      text-align: center;

      img {
        max-width: 100%;
      }
    }
  }
}
</style>
