import { LitElement, html } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import { Aioha, initAioha, KeyTypes, Providers } from '@aioha/aioha'
import { Magi, type BtcClient } from '@aioha/magi'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { BitcoinAdapter, type BitcoinConnector } from '@reown/appkit-adapter-bitcoin'
import { mainnet, bitcoin } from '@reown/appkit/networks'
import { createAppKit } from '@reown/appkit'
import type { Config } from '@wagmi/core'
import type { Arrangement } from '@aioha/lit-ui'
import { styles } from '../lib/styles.js'
import { defaultMessages } from '../lib/i18n.js'
import { COLOR_SCHEMES, type ColorScheme } from '../lib/color-scheme.js'
import '../lib'

const projectId = (import.meta as any).env?.VITE_REOWN_PROJECT_ID || 'YOUR_PROJECT_ID'

const LOCALES: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'hr', label: 'Hrvatski' },
  { code: 'it', label: 'Italiano' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'pl', label: 'Polski' },
  { code: 'pt', label: 'Português' },
  { code: 'ru', label: 'Русский' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'en-XA', label: '🧪 Pseudo (en-XA)' }
]

const CATALOG_LOADERS: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  ar: () => import('@aioha/i18n-keys/locales/ar.json'),
  de: () => import('@aioha/i18n-keys/locales/de.json'),
  es: () => import('@aioha/i18n-keys/locales/es.json'),
  fr: () => import('@aioha/i18n-keys/locales/fr.json'),
  hi: () => import('@aioha/i18n-keys/locales/hi.json'),
  hr: () => import('@aioha/i18n-keys/locales/hr.json'),
  it: () => import('@aioha/i18n-keys/locales/it.json'),
  ja: () => import('@aioha/i18n-keys/locales/ja.json'),
  ko: () => import('@aioha/i18n-keys/locales/ko.json'),
  ms: () => import('@aioha/i18n-keys/locales/ms.json'),
  pl: () => import('@aioha/i18n-keys/locales/pl.json'),
  pt: () => import('@aioha/i18n-keys/locales/pt.json'),
  ru: () => import('@aioha/i18n-keys/locales/ru.json'),
  'zh-CN': () => import('@aioha/i18n-keys/locales/zh-CN.json'),
  'zh-TW': () => import('@aioha/i18n-keys/locales/zh-TW.json')
}

const loaded = new Set<string>(['en', 'en-XA'])

async function loadLocaleCatalog(code: string) {
  if (loaded.has(code)) return
  const loader = CATALOG_LOADERS[code]
  if (!loader) return
  const cat = (await loader()).default
  defaultMessages.addCatalog(code, cat)
  loaded.add(code)
}

@customElement('my-element')
export class MyElement extends LitElement {
  @state()
  private _aioha: Aioha = new Aioha()

  @state()
  private _magi: Magi = new Magi()

  @state()
  private _wagmiConfig?: Config

  @state()
  private _btcClient?: BtcClient

  @state()
  private _modalDisplayed = false

  @state()
  private _lightMode = false

  @state()
  private _colorScheme: ColorScheme = 'default'

  @state()
  private _language = 'en'

  @state()
  private _arrangement: Arrangement = 'list'

  private _handleLanguageChange = async (e: Event) => {
    const code = (e.target as HTMLSelectElement).value
    await loadLocaleCatalog(code)
    this._language = code
  }

  private _handleArrangementChange = (e: Event) => {
    this._arrangement = (e.target as HTMLSelectElement).value as Arrangement
  }

  private _handleColorSchemeChange = (e: Event) => {
    this._colorScheme = (e.target as HTMLSelectElement).value as ColorScheme
  }

  private _appKit?: ReturnType<typeof createAppKit>

  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return this
  }

  connectedCallback(): void {
    super.connectedCallback()

    this._aioha = initAioha({
      hiveauth: { name: 'Magi UI Dev' }
    })
    this._aioha.registerViewOnly()

    this._magi = new Magi()
    this._magi.setAioha(this._aioha)

    const wagmiAdapter = new WagmiAdapter({
      networks: [mainnet],
      projectId
    })

    const bitcoinAdapter = new BitcoinAdapter({ projectId })

    this._appKit = createAppKit({
      adapters: [wagmiAdapter, bitcoinAdapter],
      networks: [mainnet, bitcoin],
      projectId,
      metadata: {
        name: 'Magi UI Dev',
        description: 'Magi UI Dev App',
        url: window.location.origin,
        icons: []
      }
    })

    this._wagmiConfig = wagmiAdapter.wagmiConfig

    this._appKit.subscribeAccount((account) => {
      const ns = account.caipAddress?.split(':')[0]
      if (ns !== 'bip122') return
      if (account.isConnected && account.address) {
        const provider = this._appKit?.getProvider<BitcoinConnector>('bip122')
        if (!provider) return
        const address = account.address
        this._btcClient = {
          address,
          signMessage: (message: string) => provider.signMessage({ address, message })
        }
      } else {
        this._btcClient = undefined
      }
    })
  }

  private _openEth = () => {
    this._appKit?.open({ view: 'Connect', namespace: 'eip155' })
  }

  private _openBtc = () => {
    this._appKit?.open({ view: 'Connect', namespace: 'bip122' })
  }

  render() {
    return html`
      <div class="${this._lightMode ? '' : 'dark'} min-h-screen min-w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
        <div class="p-6 space-y-4">
          <h1 class="text-2xl font-semibold">Magi UI Dev</h1>
          <div class="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              class="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 text-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
              @click="${() => {
                this._modalDisplayed = true
              }}"
            >
              Open Magi Modal
            </button>
            <button
              type="button"
              class="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 text-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
              @click="${() => {
                this._lightMode = !this._lightMode
              }}"
            >
              ${this._lightMode ? 'Dark mode' : 'Light mode'}
            </button>
            <label class="text-sm text-gray-700 dark:text-gray-200 inline-flex items-center gap-2">
              <span>Color scheme</span>
              <select
                class="text-sm rounded-lg border border-gray-300 bg-white text-gray-900 px-2 py-1.5 dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-hidden"
                .value="${this._colorScheme}"
                @change="${this._handleColorSchemeChange}"
              >
                ${COLOR_SCHEMES.map(
                  (scheme) => html`<option value="${scheme}" ?selected="${this._colorScheme === scheme}">${scheme}</option>`
                )}
              </select>
            </label>
            <label class="text-sm text-gray-700 dark:text-gray-200 inline-flex items-center gap-2">
              <span>Language</span>
              <select
                class="text-sm rounded-lg border border-gray-300 bg-white text-gray-900 px-2 py-1.5 dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-hidden"
                .value="${this._language}"
                @change="${this._handleLanguageChange}"
              >
                ${LOCALES.map(
                  (l) => html`<option value="${l.code}" ?selected="${l.code === this._language}">${l.label} (${l.code})</option>`
                )}
              </select>
            </label>
            <label class="text-sm text-gray-700 dark:text-gray-200 inline-flex items-center gap-2">
              <span>Arrangement</span>
              <select
                class="text-sm rounded-lg border border-gray-300 bg-white text-gray-900 px-2 py-1.5 dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-hidden"
                .value="${this._arrangement}"
                @change="${this._handleArrangementChange}"
              >
                <option value="list" ?selected="${this._arrangement === 'list'}">list</option>
                <option value="grid" ?selected="${this._arrangement === 'grid'}">grid</option>
              </select>
            </label>
          </div>
        </div>
        <aioha-provider .aioha=${this._aioha}>
          <magi-provider .magi=${this._magi} .wagmiConfig=${this._wagmiConfig} .btcClient=${this._btcClient}>
            <magi-modal
              ?displayed=${this._modalDisplayed}
              ?lightMode=${this._lightMode}
              .colorScheme=${this._colorScheme}
              language="${this._language}"
              arrangement="${this._arrangement}"
              .loginOptions=${{ msg: 'Magi UI Dev Login', keyType: KeyTypes.Posting }}
              .forceShowProviders=${[
                Providers.Keychain,
                Providers.PeakVault,
                Providers.MetaMaskSnap,
                Providers.HiveAuth,
                Providers.Ledger,
                Providers.ViewOnly
              ]}
              .openEthModal=${this._openEth}
              .openBtcModal=${this._openBtc}
              .onClose=${() => {
                this._modalDisplayed = false
              }}
            ></magi-modal>
          </magi-provider>
        </aioha-provider>
      </div>
    `
  }

  static styles = styles
}

declare global {
  interface HTMLElementTagNameMap {
    'my-element': MyElement
  }
}
