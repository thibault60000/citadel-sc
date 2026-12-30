// private pages for admin accounts, listed by /admin and /api/account/admin (launcher in components/nav/)
// kept out of the client bundle so nobody else learns these addresses
export const ADMIN_LABEL = 'Pages réservées'
const ADMIN_PAGES = [
  { href: '/tracker', icon: 'i-chart', title: 'Suivi des données', text: 'L’état des sources, des mises à jour et de la qualité des données.' },
  { href: '/leaks', icon: 'i-eye', title: 'Leaks et datamining', text: 'Les fuites et le datamining relevés toutes les 3 heures.' },
] as const
const OWNER_PAGES = [{ href: '/users', icon: 'i-user', title: 'Utilisateurs', text: 'Les comptes du site, et qui est administrateur.' }] as const

export const adminPages = (owner: boolean) => [...ADMIN_PAGES, ...(owner ? OWNER_PAGES : [])]
