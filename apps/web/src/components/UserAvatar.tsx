/** Photo de profil ronde ; sans photo, la première lettre du nom. */
export function UserAvatar({ url, name, size = 28 }: { url: string | null | undefined; name: string; size?: number }) {
  const box = { width: size, height: size, borderRadius: '50%', flex: 'none' } as const;
  return url
    ? <img src={url} alt="" width={size} height={size} style={{ ...box, objectFit: 'cover', display: 'block' }} />
    : <span aria-hidden="true" style={{ ...box, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary, #e98a2b)', color: '#fff', fontWeight: 600, fontSize: size * 0.45 }}>{name.trim().charAt(0).toUpperCase() || '?'}</span>;
}
