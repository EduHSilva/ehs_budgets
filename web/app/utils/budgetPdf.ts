import type { Budget } from './types'
import { formatCurrency } from './util'

type Translate = (key: string) => string

type BudgetPdfOptions = {
  budget: Budget
  budgetId: string
  t: Translate
  approvalUrl?: string
  paymentUrl?: string
  issuedAt?: string
}

function statusLabel(value: string | undefined, t: Translate) {
  switch (value) {
    case 'DRAFT': return t('budget.draft')
    case 'SEND': return t('budget.send')
    case 'WAITING': return t('budget.waiting')
    case 'APPROVED': return t('budget.approved')
    case 'WORKING': return t('budget.working')
    case 'DONE': return t('budget.done')
    case 'CANCEL': return t('budget.cancel')
    case 'DENY': return t('budget.deny')
    case 'DELETED': return t('budget.deleted')
    default: return value || '-'
  }
}

function itemTotal(quantity: number, price: number) {
  return quantity * price
}

function formatIssuedAt() {
  const formatter = new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
  return formatter.format(new Date())
}

export function getBudgetPdfFileName(budget: Budget | null | undefined, fallbackId: string) {
  const title = (budget?.title || 'budget')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
  return `orcamento-${title || fallbackId}.pdf`
}

export async function buildBudgetPdf({
  budget,
  budgetId,
  t,
  approvalUrl,
  paymentUrl,
  issuedAt = formatIssuedAt()
}: BudgetPdfOptions) {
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

  const items = budget.items ?? []
  const subtotal = items.reduce((acc, item) => acc + itemTotal(item.quantity, item.price), 0)

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.text(budget.title || t('budget.previewTitle'), margin, cursorY)
  cursorY += 8

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(10)
  pdf.text(`${t('budget.documentNumber')}: #${budgetId}`, margin, cursorY)
  cursorY += lineHeight
  pdf.text(`${t('budget.issueDate')}: ${issuedAt}`, margin, cursorY)
  cursorY += lineHeight
  pdf.text(`${t('budget.client')}: ${budget.clientName || budget.client || '-'}`, margin, cursorY)
  cursorY += 8

  writeLabelValue(`${t('budget.status')}:`, statusLabel(budget.status, t))
  writeLabelValue(`${t('budget.validate')}:`, `${budget.validate ?? 0} ${t('budget.validForDays')}`)
  writeLabelValue(`${t('budget.subtotal')}:`, formatCurrency(subtotal))
  writeLabelValue(`${t('budget.total')}:`, formatCurrency(budget.total ?? subtotal))

  if (approvalUrl) {
    addPageIfNeeded(14)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.text(`${t('budget.approvalLink')}`, margin, cursorY)
    cursorY += lineHeight

    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(47, 95, 168)
    const linkLines = pdf.splitTextToSize(approvalUrl, contentWidth)
    for (const line of linkLines) {
      addPageIfNeeded(lineHeight)
      pdf.textWithLink(line, margin, cursorY, { url: approvalUrl })
      cursorY += lineHeight
    }
    pdf.setTextColor(0, 0, 0)
  }

  if (paymentUrl) {
    addPageIfNeeded(14)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.text(`${t('budget.paymentLink')}`, margin, cursorY)
    cursorY += lineHeight

    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(47, 95, 168)
    const paymentLines = pdf.splitTextToSize(paymentUrl, contentWidth)
    for (const line of paymentLines) {
      addPageIfNeeded(lineHeight)
      pdf.textWithLink(line, margin, cursorY, { url: paymentUrl })
      cursorY += lineHeight
    }
    pdf.setTextColor(0, 0, 0)
  }

  cursorY += 4

  writeWrappedBlock(t('budget.description'), budget.description || '')

  addPageIfNeeded(12)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(12)
  pdf.text(t('budget.items'), margin, cursorY)
  cursorY += 7

  const headers = [
    t('budget.itemName'),
    t('budget.itemDescription'),
    t('budget.quantity'),
    t('budget.price'),
    t('budget.total')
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

  if (!items.length) {
    addPageIfNeeded()
    pdf.text(t('budget.noItems'), margin, cursorY)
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
  writeWrappedBlock(t('budget.terms'), budget.terms || t('budget.noTerms'))
  writeWrappedBlock(t('budget.observations'), budget.observations || t('budget.noObservations'))

  return pdf
}
