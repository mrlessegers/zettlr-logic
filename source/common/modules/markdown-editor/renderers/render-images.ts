/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        ImageRenderer
 * CVM-Role:        View
 * Maintainer:      Hendrik Erz
 * License:         GNU GPL v3
 *
 * Description:     This renderer can display and manage images.
 *
 * END HEADER
 */

import { renderInlineWidgets } from './base-renderer'
import { type SyntaxNodeRef } from '@lezer/common'
import { EditorView, WidgetType } from '@codemirror/view'
import { type EditorState } from '@codemirror/state'
import { configField } from '../util/configuration'
import { isBlogDocument, resolveImageUrl } from '@common/util/resolve-image-url'
import { linkImageMenu } from '../context-menu/link-image-menu'
import { trans } from '@common/i18n-renderer'
import clickAndSelect from './click-and-select'
import { syntaxTree } from '@codemirror/language'
import { isKramdown, readImageSize, type ImageSize } from '@common/pandoc-util/image-size'
import { getImageAt, getImageAttributes, setImageWidth } from '../util/image-width'

const ipcRenderer = window.ipc

// This variable holds a base64 encoded placeholder image.
const img404 = 'data:image/png;base64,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'

function isDataUrl (url: string): boolean {
  return /^data:[a-zA-Z0-9/;=]+(?:;base64){0,1},.+/.test(url)
}

/**
 * This map is a cache that holds the actual (natural) sizes of the images we
 * have loaded across the app, identified by their absolute paths. These numbers
 * will be updated as images load, and will be used by the image widgets to
 * report a (likely) height which will help CodeMirror render scroll bars etc.
 * much more accurately. NOTE: The image height cache caches the EXACT height of
 * the rendered widget at the time of caching, NOT the natural image's height!
 * Also, this cache will be kept updated whenever an image is reloaded.
 */
const IMAGE_HEIGHT_CACHE = new Map<string, number>()

/** The narrowest width that an image can be dragged to, in pixels */
const MIN_WIDTH = 40

/**
 * Applies the size that is set in the document, or else the maximum size from
 * the preferences, to the elements of an image.
 */
function applySize (figure: HTMLElement, img: HTMLElement, size: ImageSize, view: EditorView): void {
  const { width, height } = size
  const isSized = width !== undefined || height !== undefined
  const { imagePreviewHeight, imagePreviewWidth } = view.state.field(configField)
  const maxWidth = Number.isNaN(imagePreviewWidth) ? '100%' : `${imagePreviewWidth}%`
  const maxHeight = Number.isNaN(imagePreviewHeight) ? '100vh' : `${imagePreviewHeight}vh`

  // The figure has the size, and the image fills it. A percentage on the image
  // would be relative to the figure instead of the page.
  figure.style.width = width ?? ''
  figure.style.maxWidth = isSized ? '100%' : maxWidth
  figure.style.maxHeight = isSized ? '' : maxHeight
  img.style.width = width !== undefined ? '100%' : ''
  img.style.height = height !== undefined && !height.endsWith('%') ? height : ''
  // Without a size, the image needs the same limits as the figure. Otherwise it
  // would be cropped.
  img.style.maxWidth = isSized ? '100%' : maxWidth
  img.style.maxHeight = isSized ? '' : maxHeight
}

class ImageWidget extends WidgetType {
  /**
   * Creates a new image widget.
   *
   * @param  {string}                  imageTitle             The parsed image title (can be the ALT text)
   * @param  {string}                  imageUrl               The original raw image url
   * @param  {string}                  resolvedImageUrl       The resolved, absolute path to the image
   * @param  {string}                  altText                The alt text
   * @param  {boolean}                 isReferenceStyleImage  True for ref-style images, false for inlines.
   * @param  {ImageSize}               size                   The size that is set in the document
   */
  constructor (
    readonly imageTitle: string,
    readonly imageUrl: string,
    readonly resolvedImageUrl: string,
    readonly altText: string,
    readonly isReferenceStyleImage: boolean,
    readonly size: ImageSize
  ) {
    super()
  }

  eq (other: ImageWidget) {
    return this.imageTitle === other.imageTitle && this.imageUrl === other.imageUrl && this.altText === other.altText &&
      this.size.width === other.size.width && this.size.height === other.size.height
  }

  get estimatedHeight (): number {
    return IMAGE_HEIGHT_CACHE.get(this.resolvedImageUrl) ?? -1
  }

  toDOM (view: EditorView): HTMLElement {
    //////////////////////////////////////////
    // FIGURE
    //////////////////////////////////////////
    const figure = document.createElement('figure')
    figure.classList.add('image-preview')

    // Display a context menu with the current image node
    figure.addEventListener('contextmenu', (event) => {
      event.preventDefault()
      event.stopPropagation()
      // The position may have changed since the image was drawn
      const node = getImageAt(view.state, view.posAtDOM(figure))
      if (node !== undefined) {
        linkImageMenu(view, node, { x: event.clientX, y: event.clientY })
      }
    })

    //////////////////////////////////////////
    // IMG
    //////////////////////////////////////////
    const img = document.createElement('img')
    applySize(figure, img, this.size, view)
    img.alt = this.altText
    img.title = this.imageTitle

    // Store some crucial information on the node itself
    img.dataset.originalUrl = this.imageUrl
    img.dataset.title = this.imageTitle

    // Select the underlying node
    img.addEventListener('click', event => {
      clickAndSelect(view)(event)
    })

    // Display a replacement image in case the correct one is not found
    img.onerror = () => {
      img.src = img404
      caption.textContent = trans('Image not found: %s', img.dataset.originalUrl)
      caption.contentEditable = 'false'
    }

    // Update the image title on load to retrieve the real image size.
    img.onload = () => {
      img.title = `${img.dataset.title!.replace(/\\"/g, '"')} (${img.naturalWidth}x${img.naturalHeight}px)`
      size.innerHTML = `${img.naturalWidth}&times;${img.naturalHeight}`

      // Determine if the image can be opened externally
      if (isDataUrl(img.dataset.originalUrl!) && figure.contains(openExternally)) {
        figure.removeChild(openExternally)
      } else if (!figure.contains(openExternally)) {
        figure.appendChild(openExternally)
      }
    }

    // The size changes when the image loads, and when the user resizes it
    new ResizeObserver(() => {
      const { width, height } = figure.getBoundingClientRect()
      if (width === 0 || height === 0) {
        return // Currently not visible
      }

      // Determine if the image is wide enough to display the surrounding elements
      const display = width >= 256 && height >= 128 ? '' : 'none'
      size.style.display = figure.classList.contains('resizing') ? '' : display
      caption.style.display = display
      openExternally.style.display = display

      // Lastly, cache the image's resolved height. This can quickly become
      // inaccurate, but can be solved by the user with a simple Ctrl+A, which
      // will force-reload everything.
      IMAGE_HEIGHT_CACHE.set(this.resolvedImageUrl, height)
    }).observe(figure)

    //////////////////////////////////////////
    // CAPTION
    //////////////////////////////////////////
    const caption = document.createElement('figcaption')
    caption.textContent = this.imageTitle.replace(/\\"/g, '"') // Un-escape title

    // Define a quick inline function that takes care of applying a new caption
    const updateCaptionFunction = function (event: KeyboardEvent | FocusEvent): void {
      if (event instanceof KeyboardEvent && event.key !== 'Enter') {
        // If this is a KeyboardEvent, only perform the action on Enter
        return
      }

      // The position may have changed since the image was drawn
      const node = getImageAt(view.state, view.posAtDOM(figure))
      if (node === undefined) {
        return
      }

      const { originalUrl } = img.dataset

      event.preventDefault()
      event.stopPropagation()

      // Escape quotes to prevent breaking of the image
      const newCaption = caption.textContent.replace(/"/g, '\\"')
      // "Why are you setting the caption both as the image description and title?"
      // Well, since all exports sometimes use this, sometimes the other value.
      const newImageTag = `![${newCaption}](${originalUrl} "${newCaption}")`
      // Remove the event listeners beforehand to prevent multiple dispatches
      caption.removeEventListener('keydown', updateCaptionFunction)
      caption.removeEventListener('focusout', updateCaptionFunction)
      view.dispatch({ changes: { from: node.from, to: node.to, insert: newImageTag } })
    }

    // If this is NOT a reference style image (hence, an inline image), we can
    // automagically update the title.
    if (!this.isReferenceStyleImage) {
      caption.contentEditable = 'true'
      caption.dataset.placeholder = trans('Add a caption…')
      caption.addEventListener('keydown', updateCaptionFunction)
      caption.addEventListener('focusout', updateCaptionFunction)
    } else {
      // Indicate to the user that they cannot edit the caption of a reference
      // style image in the render. It will automatically be updated as the user
      // updates the title.
      caption.style.cursor = 'not-allowed'
    }

    //////////////////////////////////////////
    // OPEN EXTERNALLY
    //////////////////////////////////////////
    const openExternally = document.createElement('span')
    openExternally.classList.add('open-externally-button')
    openExternally.setAttribute('title', trans('Open image externally'))
    openExternally.onclick = function (event) {
      event.stopPropagation()
      const url = resolveImageUrl(
        view.state.field(configField).metadata.path,
        img.dataset.originalUrl ?? ''
      )

      // Open in Zettlr if wanted. TODO: Maybe move this into the editor config?
      if (window.config.get('files.images.openWith') === 'zettlr') {
        const unencoded = decodeURIComponent(url).substring(12)
        // On Windows, it likes to add a third slash at the beginning (because
        // unlike UNIX, absolute paths start with a letter, not a slash)
        const leadingSlash = unencoded.startsWith('/') && process.platform === 'win32'
        const realPath = leadingSlash ? unencoded.substring(1) : unencoded
        ipcRenderer
          .invoke('documents-provider', { command: 'open-file', payload: { path: realPath } })
          .catch(e => console.error(e))
      } else {
        // NOTE: We can only do this because the main process prevents any
        // navigation, and will open the "URL" using the shell.
        window.location.assign(url)
      }
    }

    const openIcon = document.createElement('cds-icon')
    openIcon.setAttribute('shape', 'pop-out')
    openExternally.appendChild(openIcon)

    //////////////////////////////////////////
    // SIZE
    //////////////////////////////////////////
    const size = document.createElement('span')
    size.classList.add('image-size-info')

    //////////////////////////////////////////
    // RESIZING
    //////////////////////////////////////////
    const handle = document.createElement('span')
    handle.classList.add('resize-handle')
    handle.setAttribute('title', trans('Drag to resize'))
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      handle.setPointerCapture(event.pointerId)
      figure.classList.add('resizing')

      // Percentages are relative to the line that contains the image
      const line = figure.closest('.cm-line') ?? view.contentDOM
      const { paddingLeft, paddingRight } = getComputedStyle(line)
      const lineWidth = line.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
      const startWidth = figure.getBoundingClientRect().width
      const isBlog = isBlogDocument(view.state.field(configField).metadata.path)
      let width: string|undefined

      const onMove = (moveEvent: PointerEvent): void => {
        const pixels = Math.min(lineWidth, Math.max(MIN_WIDTH, startWidth + moveEvent.clientX - event.clientX))
        width = isBlog ? `${Math.round(pixels)}px` : `${Math.max(1, Math.round(pixels / lineWidth * 100))}%`
        applySize(figure, img, { width }, view)
        size.textContent = width
      }

      const onEnd = (endEvent: PointerEvent): void => {
        figure.classList.remove('resizing')
        handle.removeEventListener('pointermove', onMove)
        handle.removeEventListener('pointerup', onEnd)
        handle.removeEventListener('pointercancel', onEnd)
        if (width === undefined) {
          return // A mere click
        } else if (endEvent.type === 'pointerup') {
          setImageWidth(view, view.posAtDOM(figure), width)
        } else {
          applySize(figure, img, this.size, view)
        }
      }

      handle.addEventListener('pointermove', onMove)
      handle.addEventListener('pointerup', onEnd)
      handle.addEventListener('pointercancel', onEnd)
    })

    // Finally, construct the DOM tree, start loading the image, and return
    figure.appendChild(img)
    figure.appendChild(caption)
    figure.appendChild(size)
    figure.appendChild(handle)

    img.src = resolveImageUrl(view.state.field(configField).metadata.path, this.imageUrl)

    return figure
  }

  updateDOM (dom: HTMLElement, view: EditorView): boolean {
    // We assume a given structure, and if there's something wrong, we just
    // capture the error and return false, indicating that the entire dom has to
    // be rebuilt.
    try {
      // First, update the image itself
      const img = dom.querySelector('img')! as HTMLImageElement
      img.dataset.originalUrl = this.imageUrl

      if (img.dataset.title !== this.imageTitle) {
        img.dataset.title = this.imageTitle
        const caption = dom.querySelector('figcaption')! as HTMLElement
        caption.textContent = this.imageTitle.replace(/\\"/g, '"') // Un-escape title
      }

      applySize(dom, img, this.size, view)

      const resolvedURL = resolveImageUrl(view.state.field(configField).metadata.path, this.imageUrl)

      if (resolvedURL !== img.src) {
        // The load and onerror handlers will handle this accordingly (and also
        // update the size and title)
        img.src = resolvedURL
      }

      return true
    } catch (err) {
      return false
    }
  }

  ignoreEvent (event: Event): boolean { return true }
}

function shouldHandleNode (node: SyntaxNodeRef): boolean {
  return node.type.name === 'Image'
}

function createWidget (state: EditorState, node: SyntaxNodeRef): ImageWidget | undefined {
  // First, every valid image node reference contains a set of LinkMarks
  const marks = node.node.getChildren('LinkMark')

  if (marks.length < 2) {
    console.warn('Found an image node with fewer than two LinkMarks. This should not happen and indicates an error in the parser.')
    return undefined
  }

  // Images can be followed by attributes that, e.g., set their size.
  const size = readImageSize(getImageAttributes(state, node.to))

  // Alt text is everything between the first and second LinkMark. It is shared
  // by both inline and reference-style images.
  const alt = state.sliceDoc(marks[0].to, marks[1].from)

  // We distinguish between reference style images and inline images using the
  // presence of a LinkLabel node. Inline images do not have such a node, but
  // both types of images can contain URL nodes in the ALT text.
  const labelNode = node.node.getChild('LinkLabel')

  if (labelNode !== null) {
    // This is a reference-style image (URL defined elsewhere). We need to find
    // it. Due to the way iterating over syntax trees work, we store an outside
    // reference to imageWidget. NOTE that label matching is case-insensitive.
    const label = state.sliceDoc(labelNode.from, labelNode.to).toLowerCase()
    let imageWidget: ImageWidget|undefined = undefined
    const tree = syntaxTree(state)

    tree.iterate({
      enter (node) {
        if (imageWidget !== undefined) {
          return false // Short-circuit if we have already found the image.
        }

        // We only consider LinkReferences.
        if (node.name !== 'LinkReference') {
          return
        }

        const refLabel = node.node.getChild('LinkLabel')
        if (refLabel === null) {
          return
        }

        // Link matching is case-insensitive: https://spec.commonmark.org/0.31.2/#example-205
        if (state.sliceDoc(refLabel.from, refLabel.to).toLowerCase() !== label) {
          return // Wrong link reference
        }

        // At this point, we have found a link reference whose label value
        // matches the image's, meaning that this should contain the correct
        // URL. The format of references is: [LinkLabel]: URL "Optional title"
        // so the first URL is the actual URL.
        const urlNode = node.node.getChild('URL')
        if (urlNode === null) {
          return
        }

        // Get and resolve the image URL
        const url = state.sliceDoc(urlNode.from, urlNode.to)
        if (url === '<>') {
          // As per the spec, angled brackets denote an empty link
          // See: https://spec.commonmark.org/0.31.2/#example-200
          return
        }
        const resolvedImageSrc = resolveImageUrl(state.field(configField).metadata.path, url)

        // We require a title, which is either the title node (if available), or the alt.
        const titleNode = node.node.getChild('LinkTitle')
        let title = titleNode === null ? alt : state.sliceDoc(titleNode.from, titleNode.to)

        // The parser excludes the required quotation marks for titles in inline
        // images, but keeps them in reference style images. NOTE: The additional
        // startsWith checks are here for the case that CodeMirror updates its
        // parser logic in the future so we don't accidentally cut off the titles.
        if (titleNode !== null && title.startsWith('"') || title.startsWith("'")) {
          title = title.substring(1, title.length - 1)
        }

        // Set the imageWidget
        imageWidget = new ImageWidget(title, url, resolvedImageSrc, alt, true, size)
      }
    })

    // Return the imageWidget which is undefined except we have found a matching
    // and valid LinkReference.
    return imageWidget
  } else {
    // This is a simple inline image (URL follows alt text).

    // Inline images can contain multiple URLs, some of which can be part of the
    // ALT text. Only the last one will be the actual image, and it should be
    // after the ALT text.
    const urls = node.node.getChildren('URL')
    const urlNode = urls.filter(urlNode => urlNode.from > marks[1].from).pop()
    if (urlNode === undefined) {
      return undefined
    }

    // Images (particularly captions) can include newlines and still be valid.
    // However, the current implementation as an inline-plugin does not allow
    // for that, and attempting to render such an image would crash the editor.
    if (state.sliceDoc(node.from, node.to).includes('\n')) {
      return undefined
    }

    // Get and resolve the image URL
    const url = state.sliceDoc(urlNode.from, urlNode.to)
    const resolvedImageSrc = resolveImageUrl(state.field(configField).metadata.path, url)

    // We require a title, which is either the title node (if available), or the alt.
    const titleNode = node.node.getChild('LinkTitle')
    const title = titleNode === null ? alt : state.sliceDoc(titleNode.from, titleNode.to)

    return new ImageWidget(title, url, resolvedImageSrc, alt, false, size)
  }
}

/**
 * Hides the code for the size together with the image. If the code only works in
 * the other kind of document, it remains visible, since it will also be visible
 * on the website or in the exported file.
 */
function getEnd (state: EditorState, node: SyntaxNodeRef): number {
  const attributes = getImageAttributes(state, node.to)
  const { width, height } = readImageSize(attributes)
  const isBlog = isBlogDocument(state.field(configField).metadata.path)
  const isHidden = (width !== undefined || height !== undefined) && isKramdown(attributes) === isBlog
  return isHidden ? node.to + attributes.length : node.to
}

export const renderImages = [
  EditorView.baseTheme({
    'figure.image-preview': {
      position: 'relative',
      display: 'inline-block',
      textAlign: 'center',
      cursor: 'default',
      textIndent: '0', // Reset the text indent
      // Ensure that very un-proportional images do not overflow (see #5465)
      overflow: 'hidden',
      '& img': {
        display: 'block',
        position: 'relative',
        // The figure will squeeze it if necessary to the user-specified width
        maxWidth: '100%'
      },
      '& :not(img)': { opacity: '0' },
      '&:hover :not(img), &:focus-within :not(img)': { opacity: '1' },
      '& .resize-handle': {
        position: 'absolute',
        right: '0',
        bottom: '0',
        width: '18px',
        height: '18px',
        cursor: 'nwse-resize',
        touchAction: 'none',
        background: 'linear-gradient(135deg, transparent 50%, rgba(0, 0, 0, .7) 50%)'
      },
      '& .image-size-info, & figcaption, & .open-externally-button': {
        position: 'absolute',
        transition: '0.2s opacity ease',
        backgroundColor: 'rgba(0, 0, 0, .7)',
        color: 'white',
        fontSize: '12px',
        borderRadius: '6px',
        padding: '10px',
        // If we have images in a list, they will inherit the textIndent applied
        // by CodeMirror, so we have to set it explicitly
        textIndent: '0'
      },
      '& .image-size-info': {
        top: '10px',
        left: '10px'
      },
      '& .open-externally-button': {
        top: '10px',
        right: '10px',
        cursor: 'pointer'
      },
      '& figcaption': {
        bottom: '10px',
        left: '10px',
        right: '22px', // Leaves room for the resize handle
        cursor: 'text', // Captions can be edited
        // Codemirror 6's drawCursor plugin makes the actual cursor transparent,
        // so we have to reset it here for the contenteditables. Same for
        // selection backgrounds.
        caretColor: 'rgb(255, 255, 255)',
        '&:empty::before': {
          content: 'attr(data-placeholder)',
          opacity: '0.7'
        },
        '&::selection': {
          color: 'black',
          // Overwrite the important by the plugin
          backgroundColor: 'rgba(255, 255, 255, 0.8) !important'
        }
      }
    }
  }),
  renderInlineWidgets(shouldHandleNode, createWidget, getEnd)
]
