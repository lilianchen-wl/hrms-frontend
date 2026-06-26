/**
 * TaipeiON SSO 設定。
 *
 * 來源：環境變數 VITE_TAIPEION_SSO_URL
 * - 留空 → Login 頁「TaipeiON 登入」按鈕 disabled
 * - 有值 → 點擊按鈕後 window.location.href = url
 */

export const TAIPEION_SSO_URL: string =
  (import.meta.env.VITE_TAIPEION_SSO_URL as string | undefined)?.trim() ?? ''

export function isTaipeionSsoConfigured(): boolean {
  return TAIPEION_SSO_URL.length > 0
}
