import { QueryClient } from '@tanstack/react-query'

// One cache for the whole app. Features read Supabase through useQuery, and this
// keeps the results so moving between tabs doesn't refetch everything.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Treat data as fresh for 30 s: switching tabs shows the cache instantly
      // instead of refetching each time. Only this user can change their data.
      staleTime: 30_000,
    },
  },
})
