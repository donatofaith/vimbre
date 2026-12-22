import type { ComponentProps } from 'react'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'

export type MarketplaceToolStatus = 'in_development' | 'coming_soon' | 'beta' | 'available'
export type MarketplaceTool = {
  slug: string
  name: string
  icon: ComponentProps<typeof WorkspaceIcon>['name']
  category: string
  status: MarketplaceToolStatus
  order: number
  summary: string
  problem: string
  capabilities: string[]
  howItWorks: string[]
  dataSources: { name: string; status: 'planned' | 'available' | 'not_decided' }[]
  requirements: string[]
  availabilityNote: string
}

const marketplaceToolEntries = [
  {
    slug: 'security-sentinel',
    name: 'Security Sentinel',
    icon: 'shield-alert',
    category: 'Security',
    status: 'in_development',
    order: 1,
    summary: 'Flags suspicious payment requests, impersonation and phishing in your team’s conversations for an admin to review.',
    problem: 'Fraud usually arrives as an ordinary-looking message: a supplier asking to change bank details, an urgent transfer request that seems to come from a manager, or a link to a fake sign-in page. In a busy chat or inbox these are easy to miss.',
    capabilities: [
      'Flags requests to change payment details or make urgent payments',
      'Flags messages that impersonate colleagues, suppliers or executives',
      'Flags suspicious links and requests for passwords, codes or sensitive files',
      'Explains each alert with the relevant excerpt and the reason it was flagged',
      'Keeps a record of every review decision',
    ],
    howItWorks: [
      'An admin activates Sentinel and chooses which sources it may read.',
      'Sentinel checks new messages from those sources only.',
      'When something looks suspicious, it creates an alert with the evidence and its reasoning.',
      'An authorised reviewer decides what to do. Sentinel never sends messages, blocks people, moves money or deletes anything.',
    ],
    dataSources: [
      { name: 'Vimbre conversations', status: 'planned' },
      { name: 'Slack', status: 'planned' },
      { name: 'Outlook', status: 'planned' },
      { name: 'Other email providers', status: 'not_decided' },
    ],
    requirements: [
      'An admin activates and configures it.',
      'Reviewers need access granted by an admin.',
      'It is designed so Vimbre staff cannot see alerts or message content.',
    ],
    availabilityNote: 'In development. Not available to activate yet.',
  },
 ] satisfies MarketplaceTool[]

export const marketplaceTools = marketplaceToolEntries.sort((a, b) => a.order - b.order)

export function getTool(slug: string) {
  return marketplaceTools.find(tool => tool.slug === slug)
}

export function publicToolPath(slug: string) {
  return `/marketplace/${slug}`
}

export function workspaceToolPath(slug: string) {
  return `/app/marketplace/${slug}`
}

export const marketplaceCategories = [...new Set(marketplaceTools.map(tool => tool.category))]
