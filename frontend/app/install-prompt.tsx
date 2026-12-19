'use client'

import { useEffect, useState } from 'react'

type InstallEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Mode = 'android' | 'ios' | 'inapp' | null

const KEY = 'alanbin-install-dismissed'
const HIDE_DAYS = 7
const DELAY_MS = 3000

function dismissedRecently() {
  try {
    const t = Number(localStorage.getItem(KEY))
    return t > 0 && Date.now() - t < HIDE_DAYS * 24 * 60 * 60 * 1000
  } catch {
    return false
  }
}

function rememberDismiss() {
  try {
    localStorage.setItem(KEY, String(Date.now()))
  } catch {}
}

export default function InstallPrompt() {
  const [mode, setMode] = useState<Mode>(null)
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone || dismissedRecently()) return
    // a Telegram Mini App cannot be installed
    if (document.documentElement.dataset.tg) return

    const ua = navigator.userAgent
    const isIOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
    const isAndroid = /android/i.test(ua)
    const inApp = /Instagram|FBAN|FBAV/i.test(ua)

    let timer: ReturnType<typeof setTimeout> | undefined

    // داخل مرورگر اینستاگرام/فیسبوک نصب ممکن نیست
    if (inApp && (isIOS || isAndroid)) {
      timer = setTimeout(() => setMode('inapp'), DELAY_MS)
      return () => clearTimeout(timer)
    }

    // آیفون دکمه‌ی نصب خودکار ندارد؛ فقط راهنما نشان می‌دهیم
    if (isIOS) {
      timer = setTimeout(() => setMode('ios'), DELAY_MS)
      return () => clearTimeout(timer)
    }

    if (!isAndroid) return

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as InstallEvent)
      timer = setTimeout(() => setMode('android'), DELAY_MS)
    }
    const onInstalled = () => {
      setMode(null)
      rememberDismiss()
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function install() {
    if (!installEvent) return
    await installEvent.prompt()
    const { outcome } = await installEvent.userChoice
    if (outcome === 'dismissed') rememberDismiss()
    setInstallEvent(null)
    setMode(null)
  }

  function close() {
    rememberDismiss()
    setMode(null)
  }

  if (!mode) return null

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-label="نصب اپ الان بین"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-md border border-white/10 bg-[#0b0f0d]/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-white shadow-2xl backdrop-blur"
    >
      <div className="flex items-start gap-3">
        <img
          src="/icons/icon-96.png"
          alt=""
          width={48}
          height={48}
          className="size-12 shrink-0 rounded-md"
        />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">الان بین رو روی گوشیت نصب کن</p>

          {mode === 'android' && (
            <p className="mt-1 text-xs leading-6 text-white/60">
              بدون استور، مثل یه اپ از صفحه‌ی اصلی گوشی بازش کن.
            </p>
          )}

          {mode === 'ios' && (
            <p className="mt-1 text-xs leading-6 text-white/60">
              دکمه‌ی
              <ShareIcon />
              Share رو توی Safari بزن (اگه نمی‌بینیش، اول منوی ⋯)، بعد
              «Add to Home Screen» رو انتخاب کن.
            </p>
          )}

          {mode === 'inapp' && (
            <p className="mt-1 text-xs leading-6 text-white/60">
              برای نصب، این صفحه رو توی Safari یا Chrome باز کن. از منوی ⋯
              گزینه‌ی «Open in browser» رو بزن.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="بستن"
          className="-m-1 flex size-11 shrink-0 items-center justify-center rounded-md text-white/50 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {mode === 'android' && (
        <button
          type="button"
          onClick={install}
          className="mt-3 w-full rounded-md bg-[#14c78b] py-3 text-sm font-bold text-[#0b0f0d] hover:brightness-110"
        >
          نصب اپ
        </button>
      )}
    </div>
  )
}

function ShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mx-1 inline-block size-4 align-[-3px] text-[#14c78b]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5v10h14V11h-1" />
    </svg>
  )
}
