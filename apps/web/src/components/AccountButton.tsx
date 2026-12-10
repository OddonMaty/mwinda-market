'use client';

import { useT } from './I18n';
import { useAuth } from './AuthProvider';
import { UserAvatar } from './UserAvatar';

/** Bouton « Compte » : connecté → photo (si choisie) et prénom, vers /compte ; sinon ouvre la fenêtre de connexion. */
export function AccountButton() {
  const { accountClick, user } = useAuth();
  const t = useT();
  return (
    <button type="button" className="header-btn" onClick={accountClick} title={user ? `${user.firstName} ${user.lastName}`.trim() : undefined}>
      {user?.avatarUrl ? <UserAvatar url={user.avatarUrl} name={user.firstName} size={26} /> : <i className="fas fa-user" />}
      <span className="hidden-mobile" style={user ? { maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : undefined}>{user ? (user.firstName || user.email || t('Compte')) : t('Compte')}</span>
    </button>
  );
}
