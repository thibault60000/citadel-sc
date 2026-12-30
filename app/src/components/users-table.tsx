'use client'

import { useState } from 'react'

export type UserRow = { id: string; name: string; email: string; admin: boolean; owner: boolean; created: string; used: string | null; connected: boolean }

const day = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' })

// one-click admin role per account; /api/account/users accepts only the owner
export function UsersTable({ users }: { users: UserRow[] }) {
  const [admins, setAdmins] = useState(() => new Set(users.filter((u) => u.admin).map((u) => u.id)))
  const [busy, setBusy] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const toggle = async (u: UserRow) => {
    const next = !admins.has(u.id)
    setBusy(u.id)
    setFailed(null)
    const res = await fetch('/api/account/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: u.id, admin: next }),
    }).catch(() => null)
    setBusy(null)
    if (!res?.ok) return setFailed(u.id)
    setAdmins((was) => {
      const now = new Set(was)
      if (next) now.add(u.id)
      else now.delete(u.id)
      return now
    })
  }

  return (
    <div className="uadm-wrap">
      <table className="uadm">
        <thead>
          <tr>
            <th scope="col">Compte</th>
            <th scope="col">Session</th>
            <th scope="col">Créé le</th>
            <th scope="col">Rôle</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const admin = u.owner || admins.has(u.id)
            return (
              <tr key={u.id}>
                <td>
                  <b>{u.name}</b>
                  <span className="muted">{u.email}</span>
                </td>
                <td>
                  <span className={`chip${u.connected ? ' chip--green' : ''}`}>{u.connected ? 'Ouverte' : 'Fermée'}</span>
                  {u.used ? <span className="muted">Vu le {day(u.used)}</span> : null}
                </td>
                <td className="muted">{day(u.created)}</td>
                <td>
                  {u.owner ? (
                    <span className="chip chip--amber">Propriétaire</span>
                  ) : (
                    <button
                      type="button"
                      className={`btn${admin ? ' btn--ghost' : ''}`}
                      disabled={busy === u.id}
                      aria-pressed={admin}
                      onClick={() => void toggle(u)}
                    >
                      {admin ? 'Retirer admin' : 'Rendre admin'}
                    </button>
                  )}
                  {failed === u.id ? (
                    <span className="uadm-err" role="alert">
                      Pas enregistré, réessaie.
                    </span>
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
