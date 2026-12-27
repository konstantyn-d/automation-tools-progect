import { createContext, useContext } from 'react'

// One context for both admin stores (sample data and Supabase), so the screens do not care which one runs.
export const AdminContext = createContext(null)
export const useAdmin = () => useContext(AdminContext)
