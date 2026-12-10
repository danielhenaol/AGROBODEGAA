import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Auth0Provider } from '@auth0/auth0-react'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Auth0Provider
      domain={import.meta.env.VITE_AUTH0_DOMAIN}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
      // Guardar la sesion en localStorage y usar refresh tokens evita que el
      // navegador bloquee la renovacion del token (cookies de terceros).
      // Tras iniciar sesion, vuelve a la pagina donde estaba la persona
      onRedirectCallback={(appState) => window.history.replaceState({}, '', appState?.returnTo || '/')}
      cacheLocation="localstorage"
      useRefreshTokens
      useRefreshTokensFallback
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        scope: 'openid profile email offline_access',
      }}
    >
      <App />
    </Auth0Provider>
  </StrictMode>,
)