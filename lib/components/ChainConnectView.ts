import { LitElement, html } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { MessagesController } from '../messages-controller.js'
import { CloseIcon } from './Icons.js'

@customElement('chain-connect-view')
export class ChainConnectView extends LitElement {
  @property({ type: String })
  chainTitle = ''

  @property({ type: String })
  instruction = ''

  @property({ attribute: false })
  onClose!: () => any

  @property({ attribute: false })
  onBack!: () => any

  private _messages = new MessagesController(this)

  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return this
  }

  render() {
    return html`
      <div class="sticky top-0 z-10 flex items-center justify-between p-4 md:p-5 border-b rounded-t bg-white dark:bg-gray-700 dark:border-gray-600">
        <h3 id="aioha-modal-title" class="text-lg font-semibold tracking-tight text-gray-900 dark:text-white">${this.chainTitle}</h3>
        <button
          type="button"
          class="text-gray-500 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm h-10 w-10 ms-auto inline-flex justify-center items-center dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white cursor-pointer"
          @click="${this.onClose}"
          aria-label="${this._messages.t('modal.close')}"
        >
          ${CloseIcon(this._messages.t('modal.close'))}
        </button>
      </div>
      <div class="p-4 md:p-5 text-center">
        <p class="text-sm text-gray-500 dark:text-gray-300 mb-4">${this.instruction}</p>
        <button
          type="button"
          class="text-gray-900 bg-white border border-gray-300 focus:outline-none hover:bg-gray-100 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-800 enabled:hover:cursor-pointer"
          @click="${this.onBack}"
        >
          ${this._messages.t('action.back')}
        </button>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'chain-connect-view': ChainConnectView
  }
}
