// Plain strings for server components (lib/telegram.ts is client-only).
export const TELEGRAM_SCRIPT = "https://telegram.org/js/telegram-web-app.js";

/**
 * /tg marks the Mini App session; sessionStorage ends together with the Mini App window.
 * The attribute lets CSS (.tg-hide / .tg-only) switch content before React starts.
 */
export const TELEGRAM_FLAG_SCRIPT = `try{if(sessionStorage.getItem("alanbin-tg"))document.documentElement.dataset.tg="1"}catch(e){}`;
/** Runs right after Telegram's script has read the URL: signed data must not stay in the address (analytics, history). */
export const TELEGRAM_START_SCRIPT = `try{if(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData){sessionStorage.setItem("alanbin-tg","1");document.documentElement.dataset.tg="1"}}catch(e){}if(location.hash)history.replaceState(null,"",location.pathname)`;
