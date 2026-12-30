// visitor, org and membership, read once per request since the layout and the page both ask
import { cache } from 'react'
import { headers } from 'next/headers'
import { orgContext } from './db'

export const pageOrg = cache(async (slug: string) => orgContext(decodeURIComponent(slug), await headers()))
