// The save bar at the bottom of a long form: always on screen, says what is not saved, and guards leaving.
import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AdminButton } from '../../ui/AdminButton'
import { useWork } from './helpers'
import { ConfirmDialog } from './shared'

export function SaveBar({ dirty, saved, problem, onProblem, backTo, children }: {
  dirty: boolean
  /** It was saved before, so "all saved" makes sense. */
  saved: boolean
  problem: boolean
  onProblem: () => void
  backTo: string
  children: ReactNode
}) {
  const { t } = useWork()
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState<string | null>(null)

  useEffect(() => {
    if (!dirty) return
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    // Any link inside the admin (menu, tabs, crumbs) asks first.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank' || a.origin !== window.location.origin) return
      e.preventDefault()
      e.stopPropagation()
      setLeaving(a.pathname + a.search + a.hash)
    }
    window.addEventListener('beforeunload', onUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  return (
    <>
      <div className="sticky bottom-0 z-10 col-span-full -mx-4 border-t border-primary-text/15 bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:rounded-t-2xl sm:border-x sm:px-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {problem ? (
            <button type="button" onClick={onProblem} className="text-start text-sm font-medium text-support-error underline underline-offset-4">{t('work.form.fixErrors')}</button>
          ) : (
            <p className="text-sm text-primary-text/75" role="status">{t(dirty ? 'work.form.unsaved' : saved ? 'work.form.allSaved' : 'work.form.startWriting')}</p>
          )}
          <div className="flex gap-2 max-sm:[&>*]:flex-1">
            <AdminButton variant="ghost" onClick={() => (dirty ? setLeaving(backTo) : navigate(backTo))}>{t('work.form.cancelBack')}</AdminButton>
            {children}
          </div>
        </div>
      </div>
      {/* Outside the bar's own layer, so it covers the whole page. */}
      <ConfirmDialog
        open={leaving !== null}
        danger
        title={t('work.form.leaveTitle')}
        lines={[t('work.form.leaveText')]}
        confirmLabel={t('work.form.leaveYes')}
        cancelLabel={t('work.form.leaveNo')}
        onClose={() => setLeaving(null)}
        onConfirm={() => leaving && navigate(leaving)}
      />
    </>
  )
}
