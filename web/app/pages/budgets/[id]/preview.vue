<script setup lang="ts">
import PaymentStatusBadge from '~/components/PaymentStatusBadge.vue'
import ConfirmDialog from '~/components/ConfirmDialog.vue'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'
import type { FinanceSyncStatus, PaymentStatus } from '~/utils/types'

definePageMeta({ layout: 'app' })

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { $budgetService } = useNuxtApp()

const budgetId = String(route.params.id || '')
const response = await $budgetService.findById(budgetId)
const budget = ref(response.data)
const approving = ref(false)
const sending = ref(false)
const copiedLink = ref(false)
const copiedPaymentLink = ref(false)
const regeneratingLink = ref(false)
const confirmRegenerateLink = ref(false)
const generatingPaymentLink = ref(false)
const exportingPdf = ref(false)
const sharingWhatsApp = ref(false)
const connectWarning = ref(false)
const retryingFinanceSync = ref(false)

const runtimeConfig = useRuntimeConfig()

// Link público de aprovação: o cliente decide sem criar conta.
const approvalUrl = computed(() => {
  if (!budget.value?.approvalToken || !import.meta.client) return ''

  const base = runtimeConfig.app.baseURL || '/'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  return `${window.location.origin}${normalizedBase}approval/${budget.value.approvalToken}`
})

const approvalExpiresAtLabel = computed(() => {
  if (!budget.value?.approvalTokenExpiresAt) return ''
  const date = new Date(budget.value.approvalTokenExpiresAt)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(date)
})

function handleBack() {
  router.back()
}

type BadgeColor = 'warning' | 'info' | 'success' | 'neutral' | 'error'

const statusColors: Record<string, BadgeColor> = {
  DRAFT: 'warning',
  SEND: 'info',
  WAITING: 'warning',
  APPROVED: 'success',
  WORKING: 'neutral',
  DONE: 'success',
  CANCEL: 'error',
  DENY: 'error',
  DELETED: 'error'
}

function statusLabel(value?: string) {
  if (!value) return '-'

  switch (value) {
    case 'DRAFT': return $t('budget.draft')
    case 'SEND': return $t('budget.send')
    case 'WAITING': return $t('budget.waiting')
    case 'APPROVED': return $t('budget.approved')
    case 'WORKING': return $t('budget.working')
    case 'DONE': return $t('budget.done')
    case 'CANCEL': return $t('budget.cancel')
    case 'DENY': return $t('budget.deny')
    case 'DELETED': return $t('budget.deleted')
    default: return value
  }
}

function getStatusColor(value?: string): BadgeColor {
  return (value && statusColors[value]) || 'neutral'
}

function itemTotal(quantity: number, price: number) {
  return quantity * price
}

const subtotal = computed(() =>
  (budget.value?.items ?? []).reduce((acc, item) => acc + itemTotal(item.quantity, item.price), 0)
)

const shouldShowApprove = computed(() =>
  budget.value?.status === 'WAITING' || budget.value?.status === 'SEND'
)

// Enviar = DRAFT -> WAITING. A partir daí o cliente decide pelo link público
// (e o prestador também pode aprovar aqui).
const canSend = computed(() => budget.value?.status === 'DRAFT')

const paymentStatus = computed<PaymentStatus>(() => budget.value?.paymentStatus || 'NONE')
const canGeneratePaymentLink = computed(() =>
  ['APPROVED', 'WORKING'].includes(budget.value?.status || '')
  && (budget.value?.total ?? subtotal.value) > 0
  && paymentStatus.value !== 'PAID'
)
const showGeneratePaymentLink = computed(() =>
  canGeneratePaymentLink.value
  && (!budget.value?.paymentUrl || ['CANCELED', 'EXPIRED'].includes(paymentStatus.value))
)
const paidAtLabel = computed(() => {
  if (!budget.value?.paidAt) return ''
  const date = new Date(budget.value.paidAt)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(date)
})

const paymentBreakdown = computed(() => {
  if (!budget.value?.paymentUrl) return null
  const total = budget.value.paymentAmountCents
  const fee = budget.value.paymentFeeAmountCents
  const base = budget.value.paymentBaseAmountCents
  if (typeof total !== 'number' || typeof fee !== 'number' || typeof base !== 'number') return null
  if (fee <= 0) return null
  return {
    base: base / 100,
    fee: fee / 100,
    total: total / 100
  }
})

const financeSyncStatus = computed<FinanceSyncStatus>(() => budget.value?.financeSyncStatus || 'NONE')
const showFinanceSync = computed(() => paymentStatus.value === 'PAID')

const financeSyncColor = computed(() => {
  switch (financeSyncStatus.value) {
    case 'SYNCED': return 'success' as const
    case 'FAILED': return 'error' as const
    case 'SKIPPED': return 'warning' as const
    default: return 'neutral' as const
  }
})

const financeSyncedAtLabel = computed(() => {
  if (!budget.value?.financeSyncedAt) return ''
  const date = new Date(budget.value.financeSyncedAt)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(date)
})

const issuedAt = computed(() => {
  const formatter = new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
  return formatter.format(new Date())
})

const pdfFileName = computed(() => {
  const title = (budget.value?.title || 'budget')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
  return `orcamento-${title || budgetId}.pdf`
})

async function buildPdf() {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 14
  const contentWidth = pageWidth - (margin * 2)
  const lineHeight = 6
  let cursorY = margin

  const addPageIfNeeded = (requiredSpace = lineHeight) => {
    if (cursorY + requiredSpace > pageHeight - margin) {
      pdf.addPage()
      cursorY = margin
    }
  }

  const writeLabelValue = (label: string, value: string) => {
    addPageIfNeeded(10)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.text(label, margin, cursorY)
    pdf.setFont('helvetica', 'normal')
    pdf.text(value, margin + 34, cursorY)
    cursorY += lineHeight
  }

  const writeWrappedBlock = (title: string, content: string) => {
    addPageIfNeeded(12)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(12)
    pdf.text(title, margin, cursorY)
    cursorY += 6

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    const text = content?.trim() ? content : '-'
    const lines = pdf.splitTextToSize(text, contentWidth)
    for (const line of lines) {
      addPageIfNeeded(lineHeight)
      pdf.text(line, margin, cursorY)
      cursorY += lineHeight
    }
    cursorY += 2
  }

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.text(budget.value?.title || $t('budget.previewTitle'), margin, cursorY)
  cursorY += 8

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(10)
  pdf.text(`${$t('budget.documentNumber')}: #${budgetId}`, margin, cursorY)
  cursorY += lineHeight
  pdf.text(`${$t('budget.issueDate')}: ${issuedAt.value}`, margin, cursorY)
  cursorY += lineHeight
  pdf.text(`${$t('budget.client')}: ${budget.value?.clientName || budget.value?.client || '-'}`, margin, cursorY)
  cursorY += 8

  writeLabelValue(`${$t('budget.status')}:`, statusLabel(budget.value?.status))
  writeLabelValue(`${$t('budget.validate')}:`, `${budget.value?.validate ?? 0} ${$t('budget.validForDays')}`)
  writeLabelValue(`${$t('budget.subtotal')}:`, formatCurrency(subtotal.value))
  writeLabelValue(`${$t('budget.total')}:`, formatCurrency(budget.value?.total ?? subtotal.value))

  if (approvalUrl.value) {
    addPageIfNeeded(14)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.text(`${$t('budget.approvalLink')}`, margin, cursorY)
    cursorY += lineHeight

    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(47, 95, 168)
    const linkLines = pdf.splitTextToSize(approvalUrl.value, contentWidth)
    for (const line of linkLines) {
      addPageIfNeeded(lineHeight)
      pdf.textWithLink(line, margin, cursorY, { url: approvalUrl.value })
      cursorY += lineHeight
    }
    pdf.setTextColor(0, 0, 0)
  }

  if (budget.value?.paymentUrl) {
    addPageIfNeeded(14)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.text(`${$t('budget.paymentLink')}`, margin, cursorY)
    cursorY += lineHeight

    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(47, 95, 168)
    const paymentLines = pdf.splitTextToSize(budget.value.paymentUrl, contentWidth)
    for (const line of paymentLines) {
      addPageIfNeeded(lineHeight)
      pdf.textWithLink(line, margin, cursorY, { url: budget.value.paymentUrl })
      cursorY += lineHeight
    }
    pdf.setTextColor(0, 0, 0)
  }

  cursorY += 4

  writeWrappedBlock($t('budget.description'), budget.value?.description || '')

  addPageIfNeeded(12)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(12)
  pdf.text($t('budget.items'), margin, cursorY)
  cursorY += 7

  const headers = [
    $t('budget.itemName'),
    $t('budget.itemDescription'),
    $t('budget.quantity'),
    $t('budget.price'),
    $t('budget.total')
  ]

  const colX = [margin, margin + 46, margin + 118, margin + 138, margin + 164]
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(9)
  headers.forEach((header, index) => {
    return pdf.text(header, colX[index]!, cursorY)
  })
  cursorY += 5
  pdf.setDrawColor(220, 220, 220)
  pdf.line(margin, cursorY, pageWidth - margin, cursorY)
  cursorY += 4

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  const items = budget.value?.items ?? []

  if (!items.length) {
    addPageIfNeeded()
    pdf.text($t('budget.noItems'), margin, cursorY)
    cursorY += lineHeight
  } else {
    for (const item of items) {
      const nameLines = pdf.splitTextToSize(item.name || '-', 40)
      const descLines = pdf.splitTextToSize(item.description || '-', 66)
      const rowLines = Math.max(nameLines.length, descLines.length, 1)
      const rowHeight = rowLines * 5 + 2

      addPageIfNeeded(rowHeight + 3)

      pdf.text(nameLines, colX[0]!, cursorY)
      pdf.text(descLines, colX[1]!, cursorY)
      pdf.text(String(item.quantity), colX[2]! + 14, cursorY, { align: 'right' })
      pdf.text(formatCurrency(item.price), colX[3]! + 22, cursorY, { align: 'right' })
      pdf.text(formatCurrency(itemTotal(item.quantity, item.price)), colX[4]! + 20, cursorY, { align: 'right' })

      cursorY += rowHeight
      pdf.setDrawColor(235, 235, 235)
      pdf.line(margin, cursorY - 2, pageWidth - margin, cursorY - 2)
    }
  }

  cursorY += 4
  writeWrappedBlock($t('budget.terms'), budget.value?.terms || $t('budget.noTerms'))
  writeWrappedBlock($t('budget.observations'), budget.value?.observations || $t('budget.noObservations'))

  return pdf
}

async function handleGeneratePdf() {
  exportingPdf.value = true
  try {
    const pdf = await buildPdf()
    pdf.save(pdfFileName.value)
    toast.add({
      title: $t('success'),
      description: $t('budget.pdfGenerated'),
      icon: 'i-lucide-file-down',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('budget.pdfError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    exportingPdf.value = false
  }
}

async function handleShareWhatsApp() {
  sharingWhatsApp.value = true
  try {
    const pdf = await buildPdf()
    const blob = pdf.output('blob')
    const file = new File([blob], pdfFileName.value, { type: 'application/pdf' })
    const baseMessage = $t('budget.whatsMessage', {
      title: budget.value?.title || '-',
      total: formatCurrency(budget.value?.total ?? subtotal.value)
    })
    const extraLinks: string[] = []
    if (approvalUrl.value) {
      extraLinks.push(`${$t('budget.whatsApprovalLink')}: ${approvalUrl.value}`)
    }
    if (budget.value?.paymentUrl) {
      extraLinks.push(`${$t('budget.whatsPaymentLink')}: ${budget.value.paymentUrl}`)
    }
    const message = extraLinks.length
      ? `${baseMessage}\n\n${extraLinks.join('\n')}`
      : baseMessage

    if (import.meta.client && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: budget.value?.title || 'Budget',
        text: message
      })
      return
    }

    const downloadLink = document.createElement('a')
    downloadLink.href = URL.createObjectURL(blob)
    downloadLink.download = pdfFileName.value
    document.body.appendChild(downloadLink)
    downloadLink.click()
    document.body.removeChild(downloadLink)
    URL.revokeObjectURL(downloadLink.href)

    if (import.meta.client) {
      const waUrl = `https://web.whatsapp.com/send?text=${encodeURIComponent(
        `${message}\n\n${$t('budget.whatsManualAttach')}`
      )}`
      window.open(waUrl, '_blank', 'noopener,noreferrer')
    }

    toast.add({
      title: $t('attention'),
      description: $t('budget.whatsFallbackInfo'),
      icon: 'i-lucide-message-circle',
      color: 'primary'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('budget.whatsError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    sharingWhatsApp.value = false
  }
}

async function copyApprovalLink(silent = false) {
  if (!approvalUrl.value || !import.meta.client) return

  try {
    await navigator.clipboard.writeText(approvalUrl.value)
    copiedLink.value = true
    setTimeout(() => {
      copiedLink.value = false
    }, 2000)

    if (!silent) {
      toast.add({
        title: $t('success'),
        description: $t('budget.linkCopied'),
        icon: 'i-lucide-link',
        color: 'success'
      })
    }
  } catch (e) {
    console.error(e)
  }
}

async function handleRegenerateApprovalLink() {
  if (!budget.value || regeneratingLink.value) return

  regeneratingLink.value = true
  try {
    const { data } = await $budgetService.regenerateApprovalToken(budgetId)
    budget.value = { ...budget.value, ...data }
    confirmRegenerateLink.value = false
    copiedLink.value = false

    toast.add({
      title: $t('success'),
      description: $t('budget.linkRegenerated'),
      icon: 'i-lucide-link',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    regeneratingLink.value = false
  }
}

async function copyPaymentLink(silent = false) {
  if (!budget.value?.paymentUrl || !import.meta.client) return

  try {
    await navigator.clipboard.writeText(budget.value.paymentUrl)
    copiedPaymentLink.value = true
    setTimeout(() => {
      copiedPaymentLink.value = false
    }, 2000)

    if (!silent) {
      toast.add({
        title: $t('success'),
        description: $t('payment.linkCopied'),
        icon: 'i-lucide-copy',
        color: 'success'
      })
    }
  } catch (e) {
    console.error(e)
  }
}

function isConnectRequiredError(e: unknown) {
  if (getApiErrorStatus(e) !== 409) return false
  const message = getApiErrorMessage(e, '').toLowerCase()
  return message.includes('recebimento')
    || message.includes('configurações > pagamentos')
    || message.includes('connect')
}

async function handleGeneratePaymentLink() {
  if (!budget.value) return

  generatingPaymentLink.value = true
  try {
    const { data } = await $budgetService.createPaymentLink(budgetId)
    budget.value = { ...budget.value, ...data }
    connectWarning.value = false

    toast.add({
      title: $t('success'),
      description: $t('payment.linkGenerated'),
      icon: 'i-lucide-credit-card',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    const status = getApiErrorStatus(e)

    let description = getApiErrorMessage(e, $t('errors.saveError'))
    if (status === 409) {
      if (isConnectRequiredError(e)) {
        connectWarning.value = true
        description = $t('payment.errors.connectRequired')
      } else {
        description = getApiErrorMessage(e, $t('payment.errors.notEligible'))
      }
    } else if (status === 400) {
      description = getApiErrorMessage(e, $t('payment.errors.invalidTotal'))
    } else if (status === 404) {
      description = getApiErrorMessage(e, $t('payment.errors.notFound'))
    } else if (status === 502 || status === 503) {
      description = $t('payment.errors.unavailable')
    }

    toast.add({
      title: $t('attention'),
      description,
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    generatingPaymentLink.value = false
  }
}

async function handleRetryFinanceSync() {
  if (!budget.value || retryingFinanceSync.value) return

  retryingFinanceSync.value = true
  try {
    const { data } = await $budgetService.retryFinanceSync(budgetId)
    budget.value = { ...budget.value, ...data }

    if ((data.financeSyncStatus || 'NONE') === 'SYNCED') {
      toast.add({
        title: $t('success'),
        description: $t('financeSync.retrySuccess'),
        icon: 'i-lucide-check-circle-2',
        color: 'success'
      })
    } else {
      toast.add({
        title: $t('attention'),
        description: data.financeSyncError || $t('financeSync.retryError'),
        icon: 'i-lucide-alert-triangle',
        color: 'error'
      })
    }
  } catch (e) {
    console.error(e)
    const status = getApiErrorStatus(e)
    const fallback = status === 402
      ? $t('financeSync.planRequired')
      : $t('financeSync.retryError')

    toast.add({
      title: $t('attention'),
      description: getApiErrorMessage(e, fallback),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    retryingFinanceSync.value = false
  }
}

async function handleSend() {
  if (!budget.value) return

  sending.value = true
  try {
    const { data } = await $budgetService.update(budgetId, {
      ...budget.value,
      status: 'WAITING'
    })

    budget.value = { ...budget.value, ...data, status: 'WAITING' }
    await copyApprovalLink(true)

    toast.add({
      title: $t('success'),
      description: $t('budget.sentSuccess'),
      icon: 'i-lucide-send',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    sending.value = false
  }
}

async function handleApprove() {
  if (!budget.value) return

  approving.value = true
  try {
    const payload = {
      ...budget.value,
      status: 'APPROVED'
    }

    await $budgetService.update(budgetId, payload)
    budget.value = { ...budget.value, status: 'APPROVED' }

    toast.add({
      title: $t('success'),
      description: $t('budget.updated'),
      icon: 'i-lucide-check-circle-2',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    approving.value = false
  }
}
</script>

<template>
  <div>
    <div class="print:hidden">
      <PageHeader
        :title="budget?.title || ''"
        :description="budget?.clientName || budget?.client || ''"
      >
        <template #actions>
          <UButton
            icon="i-lucide-chevron-left"
            color="neutral"
            variant="outline"
            :label="$t('budget.back')"
            @click="handleBack"
          />
          <UButton
            v-if="canSend"
            icon="i-lucide-send"
            :label="$t('budget.sendForApproval')"
            :loading="sending"
            @click="handleSend"
          />
          <UButton
            v-if="shouldShowApprove"
            icon="i-lucide-check"
            :label="$t('budget.approve')"
            :loading="approving"
            @click="handleApprove"
          />
          <UButton
            icon="i-lucide-file-down"
            :color="canSend || shouldShowApprove ? 'neutral' : 'primary'"
            :variant="canSend || shouldShowApprove ? 'outline' : 'solid'"
            :label="$t('budget.generatePdf')"
            :loading="exportingPdf"
            @click="handleGeneratePdf"
          />
          <UButton
            icon="i-lucide-message-circle"
            color="neutral"
            variant="outline"
            :label="$t('budget.sendWhatsApp')"
            :loading="sharingWhatsApp"
            @click="handleShareWhatsApp"
          />
        </template>
      </PageHeader>
    </div>

    <div class="mx-auto max-w-[980px] space-y-4">
      <UCard
        v-if="approvalUrl"
        class="print:hidden"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h2 class="ehs-section-title">
              {{ $t('budget.approvalLinkTitle') }}
            </h2>
            <p class="mt-1 text-sm text-muted">
              {{ $t('budget.approvalLinkHint') }}
            </p>
            <p class="mt-2 truncate text-sm font-medium text-primary">
              {{ approvalUrl }}
            </p>
            <p
              v-if="approvalExpiresAtLabel"
              class="mt-1 text-xs text-muted"
            >
              {{ $t('budget.approvalLinkExpiresAt') }}: {{ approvalExpiresAtLabel }}
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap gap-2">
            <UButton
              icon="i-lucide-link"
              size="sm"
              :label="copiedLink ? $t('budget.linkCopied') : $t('budget.copyApprovalLink')"
              @click="copyApprovalLink()"
            />
            <UButton
              icon="i-lucide-refresh-cw"
              size="sm"
              color="neutral"
              variant="outline"
              :label="$t('budget.regenerateLink')"
              :loading="regeneratingLink"
              @click="confirmRegenerateLink = true"
            />
          </div>
        </div>
      </UCard>

      <UCard class="print:hidden">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="ehs-section-title">
                {{ $t('payment.title') }}
              </h2>
              <PaymentStatusBadge
                :status="paymentStatus"
                :show-none="true"
              />
            </div>
            <p class="mt-1 text-sm text-muted">
              {{ $t('payment.hint') }}
            </p>

            <div
              v-if="connectWarning"
              class="mt-3 flex flex-col gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div class="flex items-start gap-2.5">
                <UIcon
                  name="i-lucide-wallet"
                  class="mt-0.5 size-5 shrink-0 text-warning"
                />
                <p class="text-sm text-muted">
                  {{ $t('payment.connectSetupHint') }}
                </p>
              </div>
              <UButton
                size="sm"
                icon="i-lucide-settings"
                :label="$t('payment.goToSettings')"
                to="/settings/payments"
              />
            </div>

            <template v-if="budget?.paymentUrl">
              <p class="mt-2 break-all text-sm font-medium text-primary">
                {{ budget.paymentUrl }}
              </p>
              <div class="mt-3 flex flex-wrap gap-2">
                <UButton
                  icon="i-lucide-copy"
                  size="sm"
                  color="neutral"
                  variant="outline"
                  :label="copiedPaymentLink ? $t('payment.linkCopied') : $t('payment.copyLink')"
                  @click="copyPaymentLink()"
                />
                <UButton
                  icon="i-lucide-external-link"
                  size="sm"
                  color="neutral"
                  variant="outline"
                  :label="$t('payment.openLink')"
                  :to="budget.paymentUrl"
                  target="_blank"
                />
              </div>

              <div
                v-if="paymentBreakdown"
                class="mt-3 max-w-sm space-y-1.5 rounded-xl border border-default p-3 text-sm"
              >
                <div class="flex items-center justify-between gap-4">
                  <span class="text-muted">{{ $t('payment.breakdown.base') }}</span>
                  <span class="tabular-nums">{{ formatCurrency(paymentBreakdown.base) }}</span>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <span class="text-muted">{{ $t('payment.breakdown.fee') }}</span>
                  <span class="tabular-nums">{{ formatCurrency(paymentBreakdown.fee) }}</span>
                </div>
                <div class="flex items-center justify-between gap-4 border-t border-default pt-1.5 font-semibold">
                  <span>{{ $t('payment.breakdown.total') }}</span>
                  <span class="tabular-nums">{{ formatCurrency(paymentBreakdown.total) }}</span>
                </div>
                <p class="text-xs text-muted">
                  {{ $t('payment.breakdown.feeHint') }}
                </p>
              </div>
            </template>

            <p
              v-if="paymentStatus === 'PAID' && paidAtLabel"
              class="mt-2 text-sm font-medium text-success"
            >
              {{ $t('payment.paidAtLabel') }}: {{ paidAtLabel }}
            </p>
            <p
              v-else-if="canGeneratePaymentLink && !budget?.paymentUrl"
              class="mt-2 text-sm text-muted"
            >
              {{ $t('payment.generateHint') }}
            </p>
          </div>

          <div
            v-if="showGeneratePaymentLink"
            class="flex shrink-0 flex-wrap gap-2"
          >
            <UButton
              icon="i-lucide-credit-card"
              size="sm"
              :label="['CANCELED', 'EXPIRED'].includes(paymentStatus) ? $t('payment.regenerateLink') : $t('payment.generateLink')"
              :loading="generatingPaymentLink"
              @click="handleGeneratePaymentLink"
            />
          </div>
        </div>

        <div
          v-if="showFinanceSync"
          class="mt-4 rounded-xl border border-default p-4"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-semibold">
                  {{ $t('financeSync.title') }}
                </p>
                <UBadge
                  :color="financeSyncColor"
                  variant="subtle"
                >
                  {{ $t(`financeSync.status.${financeSyncStatus}`) }}
                </UBadge>
              </div>

              <p
                v-if="financeSyncStatus === 'SYNCED'"
                class="mt-1 text-sm text-muted"
              >
                {{ financeSyncedAtLabel
                  ? $t('financeSync.syncedAt', { date: financeSyncedAtLabel })
                  : $t('financeSync.synced') }}
              </p>
              <p
                v-else-if="financeSyncStatus === 'FAILED'"
                class="mt-1 text-sm text-error"
              >
                {{ budget?.financeSyncError || $t('financeSync.failedHint') }}
              </p>
              <p
                v-else-if="financeSyncStatus === 'SKIPPED'"
                class="mt-1 text-sm text-muted"
              >
                {{ $t('financeSync.skippedHint') }}
              </p>
              <p
                v-else
                class="mt-1 text-sm text-muted"
              >
                {{ $t('financeSync.noneHint') }}
              </p>
            </div>

            <div class="flex shrink-0 flex-wrap gap-2">
              <UButton
                v-if="financeSyncStatus !== 'SYNCED'"
                icon="i-lucide-refresh-cw"
                size="sm"
                color="neutral"
                variant="outline"
                :label="$t('financeSync.retry')"
                :loading="retryingFinanceSync"
                @click="handleRetryFinanceSync"
              />
              <UButton
                icon="i-lucide-settings"
                size="sm"
                color="neutral"
                variant="ghost"
                :label="$t('financeSync.settings')"
                to="/settings/payments"
              />
            </div>
          </div>
        </div>
      </UCard>

      <div
        id="budget-pdf"
        class="ehs-card overflow-hidden text-default"
      >
        <div class="border-b border-default p-5 md:p-8">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div class="min-w-0">
              <p class="ehs-eyebrow">
                {{ $t('budget.documentLabel') }}
              </p>
              <h2 class="mt-2 font-heading text-3xl font-semibold leading-tight tracking-[-0.02em]">
                {{ budget?.title }}
              </h2>
              <p class="mt-1.5 text-sm text-muted">
                {{ budget?.clientName || budget?.client }}
              </p>
            </div>

            <div class="text-left text-sm sm:text-right">
              <p class="text-muted">
                {{ $t('budget.documentNumber') }} #{{ budgetId }}
              </p>
              <p class="text-muted">
                {{ $t('budget.issueDate') }}: {{ issuedAt }}
              </p>
              <UBadge
                :color="getStatusColor(budget?.status)"
                variant="subtle"
                class="mt-2"
              >
                {{ statusLabel(budget?.status) }}
              </UBadge>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 border-b border-default p-5 md:grid-cols-4 md:p-8">
          <div class="ehs-card-soft p-4">
            <p class="ehs-eyebrow">
              {{ $t('budget.status') }}
            </p>
            <p class="mt-1.5 text-sm font-semibold">
              {{ statusLabel(budget?.status) }}
            </p>
          </div>
          <div class="ehs-card-soft p-4">
            <p class="ehs-eyebrow">
              {{ $t('budget.total') }}
            </p>
            <p class="mt-1.5 font-heading text-lg font-semibold tabular-nums">
              {{ formatCurrency(budget?.total ?? subtotal) }}
            </p>
          </div>
          <div class="ehs-card-soft p-4">
            <p class="ehs-eyebrow">
              {{ $t('budget.validate') }}
            </p>
            <p class="mt-1.5 text-sm font-semibold">
              {{ budget?.validate ?? 0 }} {{ $t('budget.validForDays') }}
            </p>
          </div>
          <div class="ehs-card-soft p-4">
            <p class="ehs-eyebrow">
              {{ $t('budget.items') }}
            </p>
            <p class="mt-1.5 text-sm font-semibold">
              {{ budget?.items?.length ?? 0 }}
            </p>
          </div>
        </div>

        <div class="space-y-8 p-5 md:p-8">
          <section>
            <h2 class="ehs-section-title">
              {{ $t('budget.previewTitle') }}
            </h2>

            <p
              v-if="budget?.description"
              class="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted"
            >
              {{ budget.description }}
            </p>

            <div
              v-if="!budget?.items?.length"
              class="ehs-empty mt-4 p-4 text-sm"
            >
              {{ $t('budget.noItems') }}
            </div>

            <div
              v-else
              class="mt-4 overflow-x-auto rounded-xl border border-default"
            >
              <table class="w-full min-w-[680px] text-left text-sm">
                <thead class="border-b border-default bg-[color-mix(in_srgb,var(--ui-ehs-surface-2)_55%,transparent)]">
                  <tr>
                    <th class="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {{ $t('budget.itemName') }}
                    </th>
                    <th class="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {{ $t('budget.itemDescription') }}
                    </th>
                    <th class="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {{ $t('budget.quantity') }}
                    </th>
                    <th class="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {{ $t('budget.price') }}
                    </th>
                    <th class="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {{ $t('budget.total') }}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-default/70">
                  <tr
                    v-for="(item, index) in budget.items"
                    :key="`${item.name}-${index}`"
                  >
                    <td class="px-4 py-3.5 pr-3 font-medium">
                      {{ item.name }}
                    </td>
                    <td class="px-4 py-3.5 pr-3 text-muted">
                      {{ item.description }}
                    </td>
                    <td class="px-4 py-3.5 pr-3 text-right tabular-nums">
                      {{ item.quantity }}
                    </td>
                    <td class="px-4 py-3.5 pr-3 text-right tabular-nums">
                      {{ formatCurrency(item.price) }}
                    </td>
                    <td class="px-4 py-3.5 text-right font-semibold tabular-nums">
                      {{ formatCurrency(itemTotal(item.quantity, item.price)) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="mt-5 flex flex-col items-end gap-1.5">
              <div class="flex w-full max-w-xs items-center justify-between text-sm">
                <span class="text-muted">{{ $t('budget.subtotal') }}</span>
                <span class="font-medium tabular-nums">{{ formatCurrency(subtotal) }}</span>
              </div>
              <div class="mt-1 flex w-full max-w-xs items-center justify-between border-t border-default pt-2.5">
                <span class="font-semibold">{{ $t('budget.total') }}</span>
                <span class="font-heading text-2xl font-semibold tabular-nums">
                  {{ formatCurrency(budget?.total ?? subtotal) }}
                </span>
              </div>
            </div>
          </section>

          <div class="grid gap-8 border-t border-default pt-6 md:grid-cols-2">
            <section>
              <h2 class="ehs-section-title">
                {{ $t('budget.terms') }}
              </h2>
              <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">
                {{ budget?.terms || $t('budget.noTerms') }}
              </p>
            </section>

            <section>
              <h2 class="ehs-section-title">
                {{ $t('budget.observations') }}
              </h2>
              <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">
                {{ budget?.observations || $t('budget.noObservations') }}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>

    <ConfirmDialog
      v-model:open="confirmRegenerateLink"
      :title="$t('budget.regenerateLinkTitle')"
      :description="$t('budget.regenerateLinkDescription')"
      :confirm-label="$t('budget.regenerateLink')"
      confirm-color="primary"
      :loading="regeneratingLink"
      @confirm="handleRegenerateApprovalLink"
    />
  </div>
</template>
