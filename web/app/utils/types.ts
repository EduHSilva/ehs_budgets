export type DefaultResponse<T> = {
  data: T
  message: string
  links: object
}

export type Page<T> = {
  items: T[]
  total: number
  page: number
  size: number
}

export type User = {
  email: string
  username: string
  id: string
  token: string
  lastLogin?: string
  roles?: string[]
  apps?: string[]
  cpf?: string | null
  googleLinked?: boolean
  googleEmail?: string | null
}

export type UserDetails = {
  id: string
  createdDate?: string
  email: string
  username: string
  status?: string
  roles?: string[]
  companyName?: string | null
  cpf?: string | null
}

export type Client = {
  id?: string
  email: string
  name: string
  phone: string
  status?: string
  observations?: string
}

export type WorkerType = 'FUNCIONARIO' | 'AJUDANTE' | 'TERCEIRO'

export type Worker = {
  id?: string
  name: string
  email: string
  phone: string
  cpf: string
  type: WorkerType
}

export type Item = {
  id?: string
  name: string
  description: string
  quantity: number
  price: number
}

export type PaymentStatus = 'NONE' | 'PENDING' | 'PAID' | 'CANCELED' | 'EXPIRED'

export type FinanceSyncStatus = 'NONE' | 'SYNCED' | 'FAILED' | 'SKIPPED'

export type Budget = {
  id?: string
  title: string
  description: string
  client: string
  clientName?: string
  approvalToken?: string
  approvalTokenExpiresAt?: string | null
  validate: number
  items: Item[]
  terms?: string
  status?: string
  observations?: string
  total?: number
  kanbanOrder?: number
  paymentUrl?: string | null
  paymentStatus?: PaymentStatus
  paymentLinkId?: string | null
  paymentAmountCents?: number | null
  paymentBaseAmountCents?: number | null
  paymentFeeAmountCents?: number | null
  paidAt?: string | null
  financeSyncStatus?: FinanceSyncStatus
  financeTransactionId?: string | null
  financeSyncedAt?: string | null
  financeSyncError?: string | null
}

export type ConnectAccountStatus = {
  accountExists: boolean
  ready: boolean
  chargesEnabled: boolean
  payoutsEnabled: boolean
  detailsSubmitted: boolean
  requirementsDue: string[]
  disabledReason?: string | null
  country?: string | null
  cardFeePercent: number
  cardFeeFixedCents: number
}

export type ConnectLinkResponse = {
  url: string
}

export type FinanceSettings = {
  syncEnabled: boolean
  accountId: string | null
  categoryId: string | null
  planActive: boolean
}

export type FinanceSettingsUpdate = {
  syncEnabled: boolean
  accountId?: string | null
  categoryId?: string | null
}

export type FinanceAccountOption = {
  id: string
  name: string
  currency: string
}

export type IncomeCategoryOption = {
  id: string
  title: string
  color?: string | null
  defaultKey?: string | null
}

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export type TaskStatus = 'PENDING' | 'WORKING' | 'DONE' | 'DELAYED'

export type Task = {
  id: string
  title: string
  details: string | null
  startDate: string
  endDate: string | null
  type: string
  status: TaskStatus
  priority: TaskPriority
  clientId: string | null
  completedDate?: string | null
  createdDate?: string
}

export type DashboardData = {
  totalClients: number
  pendingServices: number
  workingServices: number
  totalReceived: number
  recentServices: Budget[]
}

export type DashboardKanbanData = {
  news: Budget[]
  working: Budget[]
  done: Budget[]
}
