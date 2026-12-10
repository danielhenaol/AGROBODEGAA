import { useCallback } from 'react'
import { useAuth0 } from '@auth0/auth0-react'

/**
 * Devuelve una funcion que obtiene el token de Auth0.
 * El backend ahora exige el token: si Auth0 no puede renovarlo (sesion vencida,
 * por ejemplo), se manda a la persona a iniciar sesion de nuevo, y luego regresa
 * a la pagina en la que estaba.
 */
export function useToken() {
  const { getAccessTokenSilently, loginWithRedirect } = useAuth0()
  return useCallback(async () => {
    try {
      return await getAccessTokenSilently()
    } catch (e) {
      console.warn('[auth] No se pudo obtener el token de Auth0:', e?.error || e?.message, e)
      await loginWithRedirect({
        appState: { returnTo: window.location.pathname },
      })
      return undefined
    }
  }, [getAccessTokenSilently, loginWithRedirect])
}
