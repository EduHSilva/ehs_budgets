/**
 * O Nuxt UI resolve `ui.colors.primary` pelo nome de uma escala existente no
 * tema do Tailwind (`--color-<nome>-<shade>`). A escala da marca é registrada
 * como `--color-brand-*` em assets/css/main.css e referenciada aqui.
 */
const colorName = 'brand'

export default defineAppConfig({
  ui: {
    colors: {
      primary: colorName,
      neutral: 'stone'
    },
    card: {
      slots: {
        root: '[&]:rounded-2xl [&]:border [&]:border-[var(--ui-ehs-border)] [&]:bg-[var(--ui-ehs-surface)] [&]:shadow-[var(--ui-ehs-shadow-card)] [&]:divide-[var(--ui-ehs-border)] [&]:overflow-hidden',
        header: '[&]:px-5 [&]:py-4 [&]:sm:px-6 [&]:sm:py-5 [&]:border-b [&]:border-[var(--ui-ehs-border)]/75',
        body: '[&]:px-5 [&]:py-5 [&]:sm:px-6 [&]:sm:py-6',
        footer: '[&]:px-5 [&]:py-4 [&]:sm:px-6 [&]:border-t [&]:border-[var(--ui-ehs-border)]/75'
      }
    },
    table: {
      slots: {
        root: 'relative overflow-auto',
        th: 'px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted text-left rtl:text-right [&:has([role=checkbox])]:pe-0',
        td: 'px-4 py-3.5 text-sm text-default align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0',
        tbody: 'divide-y divide-[var(--ui-ehs-border)]/70 [&>tr]:transition-colors [&>tr:hover]:bg-[color-mix(in_srgb,var(--ui-ehs-surface-2)_45%,transparent)]'
      }
    },
    empty: {
      slots: {
        root: '[&]:rounded-2xl [&]:border [&]:border-dashed [&]:border-[var(--ui-ehs-border-strong)] [&]:bg-[color-mix(in_srgb,var(--ui-ehs-bg)_55%,var(--ui-ehs-surface))] [&]:py-12',
        title: '[&]:font-heading [&]:text-[19px] [&]:font-semibold [&]:tracking-[-0.01em]'
      }
    }
  }
})
