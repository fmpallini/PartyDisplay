interface Props {
  authenticated: boolean
  loading: boolean
  onLogin: () => void
  onLogout: () => void
}

export default function LoginButton({ authenticated, loading, onLogin, onLogout }: Props) {
  if (loading) return <button disabled className="pd-btn">Connecting…</button>
  if (authenticated) return <button onClick={onLogout} className="pd-btn">Disconnect Spotify</button>
  return <button onClick={onLogin} className="pd-btn primary">Connect Spotify</button>
}
