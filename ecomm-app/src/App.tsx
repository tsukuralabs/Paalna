import './App.css'
import Auth from './auth/Auth'
import Hero from './body/Hero'
import { selectIsAuthenticated } from './store/authSlice'
import { useAppSelector } from './store/hooks'

function App() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)

  if (!isAuthenticated) {
    return <Auth />
  }

  return (
    <main id="center">
      <Hero />
    </main>
  )
}

export default App;
