import { LitElement, html, nothing } from 'lit'
import { customElement, property, state, query } from 'lit/decorators.js'
import { MessagesController } from '../messages-controller.js'
import { CloseIcon } from './Icons.js'
import hiveLogo from '../logos/hive-logo.svg?url'
import ethereumLogo from '../logos/ethereum-logo.svg?url'
import bitcoinLogo from '../logos/bitcoin-logo.svg?url'

type ViewOnlyChain = 'hive' | 'evm' | 'btc'

const VIEW_ONLY_CHAINS: ViewOnlyChain[] = ['hive', 'evm', 'btc']

const VIEW_ONLY_PREFIXES: Record<ViewOnlyChain, string> = {
  hive: 'hive:',
  evm: 'did:pkh:eip155:1:',
  btc: 'did:pkh:bip122:000000000019d6689c085ae165831e93:'
}

const CHAIN_LOGOS: Record<ViewOnlyChain, string> = {
  hive: hiveLogo,
  evm: ethereumLogo,
  btc: bitcoinLogo
}

const CHAIN_NAME_KEYS = {
  hive: 'wallet.sectionHive',
  evm: 'wallet.sectionEthereum',
  btc: 'wallet.sectionBitcoin'
} as const

@customElement('wallet-type-selection')
export class WalletTypeSelection extends LitElement {
  @property({ attribute: false })
  onSelectHive!: () => any

  @property({ attribute: false })
  onSelectEthereum!: () => any

  @property({ attribute: false })
  onSelectBitcoin!: () => any

  @property({ attribute: false })
  onSubmitViewOnly?: (did: string) => Promise<string | undefined>

  @property({ attribute: false })
  onCancel?: () => any

  private _messages = new MessagesController(this)

  @state()
  private _chain: ViewOnlyChain = 'hive'

  @state()
  private _address = ''

  @state()
  private _error?: string

  @state()
  private _inProgress = false

  @state()
  private _menuOpen = false

  @query('.view-only-dropdown')
  private _dropdownEl?: HTMLElement

  @query('#view-only-chain')
  private _triggerEl?: HTMLElement

  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return this
  }

  connectedCallback() {
    super.connectedCallback()
    document.addEventListener('mousedown', this._handleOutsideClick, true)
    document.addEventListener('keydown', this._handleEscape)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    document.removeEventListener('mousedown', this._handleOutsideClick, true)
    document.removeEventListener('keydown', this._handleEscape)
  }

  private _handleInput(e: Event) {
    const target = e.target as HTMLInputElement
    this._address = target.value
    if (this._error) this._error = undefined
  }

  private _handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') this._proceed()
  }

  private _toggleMenu() {
    this._menuOpen = !this._menuOpen
  }

  private async _selectChain(chain: ViewOnlyChain) {
    this._chain = chain
    this._menuOpen = false
    if (this._error) this._error = undefined
    await this.updateComplete
    this._triggerEl?.focus()
  }

  private _handleOutsideClick = (e: MouseEvent) => {
    if (!this._menuOpen || !this._dropdownEl) return
    if (!e.composedPath().includes(this._dropdownEl)) {
      this._menuOpen = false
    }
  }

  private _handleEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this._menuOpen) {
      this._menuOpen = false
      this._triggerEl?.focus()
    }
  }

  private async _proceed() {
    if (!this.onSubmitViewOnly) return
    const address = this._address.trim()
    if (!address) return
    const did = VIEW_ONLY_PREFIXES[this._chain] + address
    this._inProgress = true
    this._error = await this.onSubmitViewOnly(did)
    this._inProgress = false
  }

  private _renderViewOnly() {
    if (!this.onSubmitViewOnly) return nothing
    const disabled = this._inProgress || this._address.trim() === ''
    return html`
      <hr class="my-4 border-gray-200 dark:border-gray-600" />
      <p class="text-sm font-normal text-gray-500 dark:text-gray-300 mb-2">${this._messages.t('wallet.provider.viewOnly')}</p>
      <div class="inline-flex flex-row gap-1.5 w-full">
        <div class="flex flex-row grow min-w-0">
          <div class="view-only-dropdown relative flex-none">
            <button
              type="button"
              id="view-only-chain"
              class="bg-gray-50 border border-gray-300 rounded-l-lg focus:outline-hidden focus:border-gray-900 focus:z-10 relative px-3 dark:bg-gray-700 dark:border-gray-600 dark:focus:border-white enabled:cursor-pointer flex items-center gap-1.5 h-full"
              aria-label="${this._messages.t(CHAIN_NAME_KEYS[this._chain])}"
              aria-haspopup="true"
              aria-expanded="${this._menuOpen}"
              @click="${this._toggleMenu}"
              ?disabled="${this._inProgress}"
            >
              <img src="${CHAIN_LOGOS[this._chain]}" alt="" aria-hidden="true" class="h-5 w-5" />
              <svg
                class="w-3 h-3 text-gray-500 dark:text-gray-400 transition-transform ${this._menuOpen ? 'rotate-180' : ''}"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            ${this._menuOpen
              ? html`
                  <ul
                    class="absolute bottom-full left-0 mb-1 z-20 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg py-1 min-w-full"
                  >
                    ${VIEW_ONLY_CHAINS.map(
                      (c) => html`
                        <li>
                          <button
                            type="button"
                            class="flex items-center justify-center w-full px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer ${this
                              ._chain === c
                              ? 'bg-gray-100 dark:bg-gray-600'
                              : ''}"
                            aria-label="${this._messages.t(CHAIN_NAME_KEYS[c])}"
                            aria-current="${this._chain === c ? 'true' : 'false'}"
                            data-chain="${c}"
                            @click="${() => this._selectChain(c)}"
                          >
                            <img src="${CHAIN_LOGOS[c]}" alt="" aria-hidden="true" class="h-5 w-5" />
                          </button>
                        </li>
                      `
                    )}
                  </ul>
                `
              : nothing}
          </div>
          <label for="view-only-address" class="sr-only">${this._messages.t('wallet.viewOnlyPlaceholder')}</label>
          <input
            type="text"
            id="view-only-address"
            class="bg-gray-50 border border-gray-300 -ml-px text-gray-900 h-auto text-sm rounded-r-lg focus:outline-hidden focus:border-gray-900 focus:z-10 relative grow min-w-0 p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:border-white"
            placeholder="${this._messages.t('wallet.viewOnlyPlaceholder')}"
            autocapitalize="off"
            autocomplete="off"
            spellcheck="false"
            .value="${this._address}"
            @input="${this._handleInput}"
            @keydown="${this._handleKeyDown}"
            ?disabled="${this._inProgress}"
          />
        </div>
        <button
          type="button"
          class="text-gray-900 bg-white border border-gray-300 focus:outline-hidden hover:bg-gray-100 font-medium rounded-lg text-sm px-3 py-1.5 items-center flex-none dark:bg-gray-600 dark:text-white dark:border-gray-600 dark:hover:bg-gray-500 dark:hover:border-gray-500 enabled:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          @click="${this._proceed}"
          aria-label="${this._messages.t('action.proceed')}"
          ?disabled="${disabled}"
        >
          <svg
            class="w-6 h-6 text-gray-800 dark:text-white rtl:-scale-x-100"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m9 5 7 7-7 7" />
          </svg>
        </button>
      </div>
      ${this._error
        ? html`<p role="alert" aria-live="polite" class="mt-1 text-xs text-red-600 dark:text-red-400">${this._error}</p>`
        : nothing}
    `
  }

  render() {
    return html`
      <p class="text-sm font-normal text-gray-500 dark:text-gray-300">${this._messages.t('wallet.selectType')}</p>
      <ul class="mt-4 mb-2 space-y-3">
        <li>
          <button
            type="button"
            class="flex items-center gap-3 w-full p-3 text-sm font-medium text-gray-900 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 hover:shadow-sm hover:cursor-pointer dark:border-gray-500/60 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white"
            @click="${this.onSelectHive}"
          >
            <span
              class="flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-gray-500/60 dark:bg-gray-700"
            >
              <img src="${hiveLogo}" alt="" aria-hidden="true" class="h-5 w-5" />
            </span>
            <span class="min-w-0 flex-1 text-start break-words">${this._messages.t('wallet.sectionHive')}</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            class="flex items-center gap-3 w-full p-3 text-sm font-medium text-gray-900 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 hover:shadow-sm hover:cursor-pointer dark:border-gray-500/60 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white"
            @click="${this.onSelectEthereum}"
          >
            <span
              class="flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-gray-500/60 dark:bg-gray-700"
            >
              <img src="${ethereumLogo}" alt="" aria-hidden="true" class="h-5 w-5" />
            </span>
            <span class="min-w-0 flex-1 text-start break-words">${this._messages.t('wallet.sectionEthereum')}</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            class="flex items-center gap-3 w-full p-3 text-sm font-medium text-gray-900 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 hover:shadow-sm hover:cursor-pointer dark:border-gray-500/60 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white"
            @click="${this.onSelectBitcoin}"
          >
            <span
              class="flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-gray-500/60 dark:bg-gray-700"
            >
              <img src="${bitcoinLogo}" alt="" aria-hidden="true" class="h-5 w-5" />
            </span>
            <span class="min-w-0 flex-1 text-start break-words">${this._messages.t('wallet.sectionBitcoin')}</span>
          </button>
        </li>
      </ul>
      ${this._renderViewOnly()}
      ${typeof this.onCancel === 'function'
        ? html`
            <button
              type="button"
              class="flex gap-2 items-center justify-center my-3 mx-auto text-gray-900 bg-white border border-gray-300 focus:outline-none hover:bg-gray-100 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-800 enabled:hover:cursor-pointer disabled:hover:cursor-not-allowed"
              @click="${this.onCancel}"
            >
              ${CloseIcon(this._messages.t('action.cancel'))} ${this._messages.t('action.cancel')}
            </button>
          `
        : ''}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'wallet-type-selection': WalletTypeSelection
  }
}
