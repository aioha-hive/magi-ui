import { LitElement, html, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { consume, provide } from '@lit/context'
import { AiohaCtx, UserCtx, OtherUsersCtx } from '@aioha/providers/lit'
import { MagiCtx, MagiWalletCtx } from '@aioha/providers/magi/lit'
import type { Aioha, PersistentLoginProvs, Providers } from '@aioha/aioha'
import type { DiscoverOptions, LoginOptions, LoginResult } from '@aioha/aioha/build/types.js'
import { type Magi, type BtcClient, Wallet } from '@aioha/magi'
import type { Config } from '@wagmi/core'
import type { Arrangement } from '@aioha/lit-ui'
import '@aioha/lit-ui'
import { styles } from '../styles.js'
import { defaultMessages, MessagesCtx, type Messages } from '../i18n.js'
import { CloseIcon } from './Icons.js'
import './WalletTypeSelection.js'
import './ChainConnectView.js'
import { colorSchemeClass, type ColorScheme } from '../color-scheme.js'

type MagiView = 'select' | 'hive' | 'ethereum' | 'bitcoin'

const MODAL_EXIT_MS = 100

const modalExitMs = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : MODAL_EXIT_MS

@customElement('magi-modal')
export class MagiModal extends LitElement {
  @property({ type: Boolean })
  displayed = false

  @property({ type: Boolean })
  lightMode = false

  @property({ type: String })
  colorScheme?: ColorScheme

  @property({ type: String })
  loginTitle?: string

  @property({ type: String })
  loginHelpUrl?: string

  @property({ attribute: false })
  loginOptions!: LoginOptions

  @property({ attribute: false })
  discOptions?: DiscoverOptions

  @property({ attribute: false })
  forceShowProviders: Providers[] = []

  @property({ type: String })
  arrangement: Arrangement = 'list'

  @property({ type: String })
  imageServer = 'https://images.hive.blog'

  @property({ type: String })
  explorerUrl = 'https://hivehub.dev'

  @property({ type: String })
  language = 'en'

  @property({ type: String })
  direction: 'ltr' | 'rtl' | 'auto' = 'auto'

  @property({ attribute: false })
  messages?: Messages

  @property({ attribute: false })
  openEthModal!: () => any

  @property({ attribute: false })
  openBtcModal!: () => any

  @property({ attribute: false })
  onLogin?: (result: LoginResult) => any

  @property({ attribute: false })
  onClose?: () => any

  @consume({ context: AiohaCtx })
  private _aioha!: Aioha

  @consume({ context: UserCtx, subscribe: true })
  @state()
  private _user?: string

  @consume({ context: OtherUsersCtx, subscribe: true })
  @state()
  private _otherUsers!: PersistentLoginProvs

  @consume({ context: MagiCtx })
  private _magi!: Magi

  @consume({ context: MagiWalletCtx, subscribe: true })
  @state()
  private _wallet?: Wallet

  @provide({ context: MessagesCtx })
  private _messages: Messages = defaultMessages

  private _unsubscribe?: () => void

  @state()
  private _view: MagiView = 'select'

  @state()
  private _switchingUser = false

  @state()
  private _addingAcc = false

  @state()
  private _viewDirection: 'forward' | 'back' = 'forward'

  @state()
  private _visible = false

  private _hideTimer?: ReturnType<typeof setTimeout>

  connectedCallback() {
    super.connectedCallback()
    this._messages = this.messages ?? defaultMessages
    this._messages.setLocale(this.language)
    this._unsubscribe = this._messages.subscribe(() => this.requestUpdate())
    const isInactive = Object.keys(this._otherUsers ?? {}).length > 0 && !this._aioha.isLoggedIn()
    this._switchingUser = isInactive
    this._view = this._initialView()
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this._unsubscribe?.()
    this._clearHideTimer()
  }

  private _clearHideTimer() {
    if (this._hideTimer !== undefined) {
      clearTimeout(this._hideTimer)
      this._hideTimer = undefined
    }
  }

  protected willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('messages')) {
      this._unsubscribe?.()
      this._messages = this.messages ?? defaultMessages
      this._messages.setLocale(this.language)
      this._unsubscribe = this._messages.subscribe(() => this.requestUpdate())
    }
    if (changedProperties.has('language')) {
      this._messages.setLocale(this.language)
    }
    if (changedProperties.has('displayed')) {
      if (this.displayed) {
        this._visible = true
        this._clearHideTimer()
        this._view = this._initialView()
      } else if (this._visible) {
        this._clearHideTimer()
        this._hideTimer = setTimeout(() => {
          this._hideTimer = undefined
          this._visible = false
        }, modalExitMs())
      }
    }
    if (changedProperties.has('_wallet')) {
      if ((this._wallet === Wallet.Ethereum || this._wallet === Wallet.Bitcoin) && this._magi?.isConnected()) {
        this._handleClose()
      }
    }
  }

  private _initialView(): MagiView {
    if (this._magi?.getWallet() === Wallet.Hive && this._aioha?.isLoggedIn()) return 'hive'
    return 'select'
  }

  private get _isInactive() {
    return Object.keys(this._otherUsers ?? {}).length > 0 && !this._aioha.isLoggedIn()
  }

  private _handleClose = () => {
    if (typeof this.onClose === 'function') {
      this.onClose()
    } else {
      this.displayed = false
    }
  }

  private _handleStopProp(e: MouseEvent) {
    e.stopPropagation()
  }

  private _handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this._handleClose()
  }

  private _handleSelectUser = (newUser: string) => {
    if (newUser !== this._user) this._aioha.switchUser(newUser)
    this._viewDirection = 'back'
    this._switchingUser = false
  }

  private _handleHiveLogin = (result: LoginResult) => {
    this._viewDirection = 'forward'
    this._addingAcc = false
    this._switchingUser = false
    this._view = 'hive'
    if (typeof this.onLogin === 'function') this.onLogin(result)
  }

  private _handleSelectHive = () => {
    this._viewDirection = 'forward'
    this._view = 'hive'
  }

  private _handleSelectEthereum = () => {
    this._viewDirection = 'forward'
    this._view = 'ethereum'
    this.openEthModal()
  }

  private _handleSelectBitcoin = () => {
    this._viewDirection = 'forward'
    this._view = 'bitcoin'
    this.openBtcModal()
  }

  private _handleSubmitViewOnly = async (did: string): Promise<string | undefined> => {
    try {
      this._magi.setViewOnly(did)
    } catch {
      return this._messages.t('wallet.viewOnlyInvalid')
    }
    this._magi.setWallet(Wallet.ViewOnly)
    this._handleClose()
    return undefined
  }

  private _handleBackToSelect = () => {
    this._viewDirection = 'back'
    this._view = 'select'
  }

  private _resolvedDir(): 'ltr' | 'rtl' {
    if (this.direction === 'ltr' || this.direction === 'rtl') return this.direction
    if (typeof document !== 'undefined' && document.dir === 'rtl') return 'rtl'
    return this._messages.getDir()
  }

  private _renderSelectView() {
    return html`
      <div class="sticky top-0 z-10 flex items-center justify-between p-4 md:p-5 border-b rounded-t bg-white dark:bg-gray-700 dark:border-gray-600">
        <h3 id="aioha-modal-title" class="text-lg font-semibold tracking-tight text-gray-900 dark:text-white">
          ${this._messages.t('wallet.connect')}
        </h3>
        <button
          type="button"
          class="text-gray-500 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm h-10 w-10 ms-auto inline-flex justify-center items-center dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white cursor-pointer"
          @click="${this._handleClose}"
          aria-label="${this._messages.t('modal.close')}"
        >
          ${CloseIcon(this._messages.t('modal.close'))}
        </button>
      </div>
      <div class="p-4 md:p-5">
        <wallet-type-selection
          .onSelectHive="${this._handleSelectHive}"
          .onSelectEthereum="${this._handleSelectEthereum}"
          .onSelectBitcoin="${this._handleSelectBitcoin}"
          .onSubmitViewOnly="${this._handleSubmitViewOnly}"
          .onCancel="${this._magi?.isConnected() ? this._handleSelectHive : undefined}"
        ></wallet-type-selection>
      </div>
    `
  }

  private _renderHiveView(viewDirClass: string) {
    const hasUsers = this._aioha.isLoggedIn() || Object.keys(this._otherUsers ?? {}).length > 0
    if (!hasUsers) {
      return html`
        <div class="aioha-view ${viewDirClass}">
          <login-modal
            .loginTitle="${this.loginTitle}"
            .loginHelpUrl="${this.loginHelpUrl}"
            .loginOptions="${this.loginOptions}"
            .discOptions="${this.discOptions}"
            .arrangement="${this.arrangement}"
            .forceShowProviders="${this.forceShowProviders}"
            .onLogin="${this._handleHiveLogin}"
            .onClose="${this._handleClose}"
            .onCancel="${this._handleBackToSelect}"
          ></login-modal>
        </div>
      `
    }
    if (this._switchingUser || this._isInactive) {
      if (this._addingAcc) {
        return html`
          <div class="aioha-view ${viewDirClass}">
            <login-modal
              loginTitle="${this._messages.t('user.addAccount')}"
              .loginHelpUrl="${this.loginHelpUrl}"
              .loginOptions="${this.loginOptions}"
              .discOptions="${this.discOptions}"
              .arrangement="${this.arrangement}"
              .forceShowProviders="${this.forceShowProviders}"
              .onLogin="${this._handleHiveLogin}"
              .onClose="${this._handleClose}"
              .onCancel="${() => {
                this._viewDirection = 'back'
                this._addingAcc = false
              }}"
            ></login-modal>
          </div>
        `
      }
      return html`
        <div class="aioha-view ${viewDirClass}">
          <switch-user-modal
            .onClose="${this._handleClose}"
            .onSelect="${this._handleSelectUser}"
            .onAddAcc="${() => {
              this._viewDirection = 'forward'
              this._addingAcc = true
            }}"
          ></switch-user-modal>
        </div>
      `
    }
    return html`
      <div class="aioha-view ${viewDirClass}">
        <user-modal
          imageServer="${this.imageServer}"
          explorerUrl="${this.explorerUrl}"
          .onClose="${this._handleClose}"
          .onSwitchUser="${() => {
            this._viewDirection = 'forward'
            this._switchingUser = true
          }}"
        ></user-modal>
      </div>
    `
  }

  private _renderEthView() {
    return html`
      <chain-connect-view
        chainTitle="${this._messages.t('wallet.connectEthereum')}"
        instruction="${this._messages.t('wallet.ethInstruction')}"
        .onClose="${this._handleClose}"
        .onBack="${this._handleBackToSelect}"
      ></chain-connect-view>
    `
  }

  private _renderBtcView() {
    return html`
      <chain-connect-view
        chainTitle="${this._messages.t('wallet.connectBitcoin')}"
        instruction="${this._messages.t('wallet.btcInstruction')}"
        .onClose="${this._handleClose}"
        .onBack="${this._handleBackToSelect}"
      ></chain-connect-view>
    `
  }

  render() {
    if (!this.displayed && !this._visible) return html``
    const closing = !this.displayed
    const viewDirClass = this._viewDirection === 'back' ? 'is-back' : ''
    const schemeClass = colorSchemeClass(this.colorScheme)
    return html`
      <div
        class="${!this.lightMode ? 'dark' : ''}${schemeClass ? ` ${schemeClass}` : ''}"
        dir="${this._resolvedDir()}"
        data-color-scheme="${this.colorScheme ?? 'default'}"
      >
        <div
          id="magi-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="aioha-modal-title"
          class="aioha-modal-overlay overflow-y-auto overflow-x-hidden fixed inset-0 z-50 flex justify-center items-center w-full h-dvh bg-black/50 backdrop-blur-sm ${closing
            ? 'is-closing'
            : ''}"
          @mousedown="${this._handleClose}"
          @keydown="${this._handleKeyDown}"
        >
          <div class="relative w-full p-4 max-w-md md:has-[.aioha-provider-grid]:max-w-xl">
            <div
              class="aioha-modal-panel relative w-full min-w-0 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-xl ring-1 ring-black/5 dark:bg-gray-700 dark:ring-white/10 ${closing
                ? 'is-closing'
                : ''}"
              @mousedown="${this._handleStopProp}"
            >
              ${this._view === 'select'
                ? html`<div class="aioha-view ${viewDirClass}">${this._renderSelectView()}</div>`
                : this._view === 'hive'
                  ? this._renderHiveView(viewDirClass)
                  : this._view === 'ethereum'
                    ? html`<div class="aioha-view ${viewDirClass}">${this._renderEthView()}</div>`
                    : this._view === 'bitcoin'
                      ? html`<div class="aioha-view ${viewDirClass}">${this._renderBtcView()}</div>`
                      : ''}
            </div>
          </div>
        </div>
      </div>
    `
  }

  static styles = styles
}

declare global {
  interface HTMLElementTagNameMap {
    'magi-modal': MagiModal
  }
}

interface InitMagiModalOptions {
  wagmiConfig?: Config
  btcClient?: BtcClient
  openEthModal: () => any
  openBtcModal: () => any
  displayed?: boolean
  lightMode?: boolean
  colorScheme?: ColorScheme
  loginTitle?: string
  loginHelpUrl?: string
  loginOptions: LoginOptions
  discOptions?: DiscoverOptions
  forceShowProviders?: Providers[]
  arrangement?: Arrangement
  imageServer?: string
  explorerUrl?: string
  language?: string
  direction?: 'ltr' | 'rtl' | 'auto'
  messages?: Messages
  onLogin?: (result: LoginResult) => any
  onClose?: () => any
}

export const initModal = (
  aioha: Aioha,
  magi: Magi,
  element: HTMLElement,
  {
    wagmiConfig,
    btcClient,
    openEthModal,
    openBtcModal,
    displayed = false,
    lightMode = false,
    colorScheme,
    loginTitle,
    loginHelpUrl,
    loginOptions,
    discOptions,
    forceShowProviders = [],
    arrangement = 'list',
    imageServer = 'https://images.hive.blog',
    explorerUrl = 'https://hivehub.dev',
    language = 'en',
    direction = 'auto',
    messages,
    onLogin,
    onClose
  }: InitMagiModalOptions
) => {
  const aiohaProvider = document.createElement('aioha-provider')
  aiohaProvider.aioha = aioha
  element.appendChild(aiohaProvider)

  const magiProvider = document.createElement('magi-provider')
  magiProvider.magi = magi
  magiProvider.wagmiConfig = wagmiConfig
  magiProvider.btcClient = btcClient
  aiohaProvider.appendChild(magiProvider)

  const modal = document.createElement('magi-modal')
  modal.displayed = displayed
  modal.lightMode = lightMode
  modal.colorScheme = colorScheme
  if (loginTitle !== undefined) modal.loginTitle = loginTitle
  modal.loginHelpUrl = loginHelpUrl
  modal.loginOptions = loginOptions
  modal.discOptions = discOptions
  modal.forceShowProviders = forceShowProviders
  modal.arrangement = arrangement
  modal.imageServer = imageServer
  modal.explorerUrl = explorerUrl
  modal.language = language
  modal.direction = direction
  modal.messages = messages
  modal.openEthModal = openEthModal
  modal.openBtcModal = openBtcModal
  modal.onLogin = onLogin
  modal.onClose = onClose
  magiProvider.appendChild(modal)
  return modal
}
