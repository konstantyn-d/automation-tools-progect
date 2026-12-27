import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchAdminData } from './adminData.js'
import { AdminContext } from './adminContext.js'
import { useSession } from './session.jsx'
import { ask, supabase } from './supabase.js'
import { PAYMENT_DAYS, productLabel } from '../data/admin.js'

// The admin panel on the real database. n8n does the work in the background; the panel reads the
// result and has a button for the few things a person decides. Every button is one database
// function that checks for itself whether the caller is staff (db/migrations/005).

const EVERY = 20000 // look again every 20 seconds while the panel is open

export function LiveAdminProvider({ children }) {
  const { member } = useSession()
  const staffId = member?.role === 'staff' ? member.id : null
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    const run = ++latest.current
    try {
      const next = await fetchAdminData()
      if (run === latest.current) {
        setData(next)
        setError('')
      }
    } catch (e) {
      if (run === latest.current) setError(e.message)
    }
  }, [])

  useEffect(() => {
    if (!staffId) {
      latest.current += 1 // forget an answer that is still on its way
      setData(null)
      setError('')
      return undefined
    }
    refresh()
    const timer = setInterval(() => document.visibilityState === 'visible' && refresh(), EVERY)
    return () => clearInterval(timer)
  }, [staffId, refresh])

  const actions = useMemo(() => {
    const press = async (button, args) => {
      const answer = await ask(supabase.rpc(button, args))
      await refresh()
      return answer
    }
    return {
      refresh,
      orderChecked: (order) => press('staff_order_checked', { p_order: order.dbId }),
      matchPayment: (line, invoice) => press('staff_match_payment', { p_tx: line.dbId, p_invoice: invoice.dbId }),
      closeBankLine: (line, note) => press('staff_close_bank_line', { p_tx: line.dbId, p_note: note }),
      resolveError: (failure) => press('staff_resolve_error', { p_error: failure.dbId }),
    }
  }, [refresh])

  const value = useMemo(
    () => ({ live: true, data, error, ...actions, paymentDays: PAYMENT_DAYS, productLabel }),
    [data, error, actions],
  )
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}
