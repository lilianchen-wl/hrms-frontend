import { useMessage, useDialog, useNotification as useNaiveNotification } from 'naive-ui'

export function useNotification() {
  const message = useMessage()
  const dialog = useDialog()
  const notification = useNaiveNotification()

  function success(content: string) {
    message.success(content)
  }

  function error(content: string) {
    message.error(content)
  }

  function warning(content: string) {
    message.warning(content)
  }

  function info(content: string) {
    message.info(content)
  }

  function loading(content: string) {
    return message.loading(content, { duration: 0 })
  }

  function confirm(options: {
    title: string
    content: string
    positiveText?: string
    negativeText?: string
    onPositiveClick?: () => void | Promise<void>
    onNegativeClick?: () => void
  }) {
    return dialog.warning({
      title: options.title,
      content: options.content,
      positiveText: options.positiveText || '確定',
      negativeText: options.negativeText || '取消',
      onPositiveClick: options.onPositiveClick,
      onNegativeClick: options.onNegativeClick,
    })
  }

  function notify(options: {
    title: string
    content: string
    type?: 'success' | 'error' | 'warning' | 'info'
    duration?: number
  }) {
    const type = options.type || 'info'
    notification[type]({
      title: options.title,
      content: options.content,
      duration: options.duration || 3000,
    })
  }

  return {
    success,
    error,
    warning,
    info,
    loading,
    confirm,
    notify,
  }
}
