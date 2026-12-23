/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Logic check statusbar item
 * CVM-Role:        View
 * License:         GNU GPL v3
 *
 * Description:     Starts the deep logic check and displays its status
 *
 * END HEADER
 */

import { type EditorState } from '@codemirror/state'
import { type EditorView } from '@codemirror/view'
import { trans } from '@common/i18n-renderer'
import showPopupMenu, { type AnyMenuItem } from '@common/modules/window-register/application-menu-helper'
import { type StatusbarItem } from '.'
import { cancelLogicCheck, createArgumentMap, logicCheckState, runDeepLogicCheck, type LogicCheckScope } from '../linters/logic-check'

/**
 * Returns the menu items that start a deep check or map the arguments
 */
export function getLogicCheckMenuItems (view: EditorView): AnyMenuItem[] {
  const hasSelection = !view.state.selection.main.empty
  const item = (label: string, run: typeof runDeepLogicCheck, scope: LogicCheckScope): AnyMenuItem => ({
    label,
    type: 'normal',
    enabled: scope !== 'selection' || hasSelection,
    action () { run(view, scope).catch(err => console.error(err)) }
  })

  return [
    item(trans('Check logic of selection'), runDeepLogicCheck, 'selection'),
    item(trans('Check logic of this section'), runDeepLogicCheck, 'section'),
    item(trans('Check logic of whole document'), runDeepLogicCheck, 'document'),
    { type: 'separator' },
    item(trans('Map arguments in selection'), createArgumentMap, 'selection'),
    item(trans('Map arguments in this section'), createArgumentMap, 'section'),
    item(trans('Map arguments in whole document'), createArgumentMap, 'document')
  ]
}

export function logicCheckStatus (state: EditorState, view: EditorView): StatusbarItem|null {
  const logic = state.field(logicCheckState, false)
  if (logic === undefined) {
    return null // Not a Markdown document
  }

  if (logic.running) {
    const { progress } = logic
    const status = progress !== undefined && progress.total > 1
      ? trans('working on part %s of %s …', String(progress.part), String(progress.total))
      : trans('working …')
    return {
      content: `${trans('Logic')}: ${status}`,
      title: trans('Click to stop'),
      onClick (event) {
        event.stopPropagation()
        showPopupMenu({ x: event.clientX, y: event.clientY }, [
          { label: trans('Stop'), type: 'normal', action: cancelLogicCheck }
        ])
      }
    }
  }

  let status = trans('Check')
  if (logic.lastResult !== undefined) {
    status = logic.lastResult.ok ? logic.lastResult.message : `⚠ ${logic.lastResult.message}`
  }

  return {
    content: `${trans('Logic')}: ${status}`,
    title: trans('Check arguments for fallacies and gaps, or map them.'),
    onClick (event) {
      event.stopPropagation()
      showPopupMenu({ x: event.clientX, y: event.clientY }, getLogicCheckMenuItems(view))
    }
  }
}
