/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        App information
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     The name, version, and addresses of this app. It is a
 *                  modified version of Zettlr, whose makers ask modified
 *                  versions to use a different name. The name comes from
 *                  `productName` in the package.json.
 *
 * END HEADER
 */

import PACKAGE_JSON from '../../package.json'

export const APP_NAME: string = PACKAGE_JSON.productName

/**
 * The version of this release, e.g. `4.11.1-logic.5`: the version of Zettlr it
 * is based on, followed by the number of the build. Builds made outside of the
 * release workflow have no number.
 */
export const RELEASE_VERSION: string = typeof __BUILD_NUMBER__ === 'string' && __BUILD_NUMBER__ !== ''
  ? `${PACKAGE_JSON.version}-logic.${__BUILD_NUMBER__}`
  : PACKAGE_JSON.version

const REPOSITORY = 'mrlessegers/zettlr-logic'
export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`
export const RELEASES_URL = `${REPOSITORY_URL}/releases`
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${REPOSITORY}/releases/latest`

/**
 * The translations speak of Zettlr. This replaces it with the name of this app.
 *
 * @param   {string}  text  The translated text
 *
 * @return  {string}        The text with this app's name
 */
export function withAppName (text: string): string {
  return text.replaceAll('Zettlr', APP_NAME)
}
