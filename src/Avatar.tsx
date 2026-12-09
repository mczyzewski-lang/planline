export function Avatar({ user, size = 32 }: { user: { name: string; picture?: string | null }; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 }
  return user.picture ? (
    <img className="avatar" style={style} src={user.picture} alt="" referrerPolicy="no-referrer" />
  ) : (
    <span className="avatar" style={style} aria-hidden="true">
      {user.name.charAt(0).toUpperCase()}
    </span>
  )
}
