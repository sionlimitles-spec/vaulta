import { Component } from 'react'
import { AlertIcon } from './Icon'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="card p-6 text-center" role="alert">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-danger/30 bg-danger/5 text-danger">
            <AlertIcon />
          </span>
          <h1 className="mt-4 font-display text-xl font-semibold">Aplikasi gagal dimuat</h1>
          <p className="mt-2 text-sm text-muted">
            Ada kesalahan saat menampilkan halaman ini. Muat ulang untuk mencoba lagi. Data yang
            sudah tersimpan tidak terhapus.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-accent-strong/60 bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong"
          >
            Muat ulang halaman
          </button>
        </div>
      </main>
    )
  }
}
