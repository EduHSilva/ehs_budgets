<template>
  <div class="pb-16 md:pb-24">
    <section class="mx-auto w-full max-w-6xl px-4 pt-10 md:pt-16">
      <div class="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <span class="ehs-title-rule" />

          <UBadge
            color="primary"
            variant="subtle"
            class="mb-4"
          >
            {{ $t('landingPage.badge') }}
          </UBadge>

          <h1 class="font-heading text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            {{ $t('landingPage.easyOrcamentos') }}
          </h1>
          <p class="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">
            {{ $t('landingPage.manageClients') }}
          </p>

          <div class="mt-7 flex flex-wrap gap-2.5">
            <UButton
              :label="$t('landingPage.startFree')"
              trailing-icon="i-lucide-arrow-right"
              to="/auth/register"
            />
            <UButton
              :label="$t('landingPage.seePlans')"
              icon="i-lucide-tag"
              to="#planos"
              color="neutral"
              variant="ghost"
            />
            <UButton
              :label="$t('login')"
              icon="i-lucide-log-in"
              to="/auth/login"
              color="neutral"
              variant="outline"
            />
          </div>
        </div>

        <div class="ehs-auth-panel rounded-2xl p-6 md:p-8">
          <div class="flex items-center gap-2.5 text-sm font-semibold text-white/90">
            <span class="ehs-brand-icon flex size-8 items-center justify-center rounded-lg">
              <UIcon
                name="i-lucide-shield-check"
                class="size-4"
              />
            </span>
            EHS Solutions
          </div>

          <h2 class="mt-6 font-heading text-2xl font-semibold leading-tight text-white">
            {{ $t('landingPage.flowCardTitle') }}
          </h2>
          <p class="mt-2 text-sm leading-relaxed text-white/65">
            {{ $t('landingPage.flowCardDescription') }}
          </p>

          <ol class="mt-6 space-y-4">
            <li class="flex items-start gap-3">
              <span class="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
                01
              </span>
              <div>
                <p class="text-sm font-semibold text-white">
                  {{ $t('landingPage.flowStepClient') }}
                </p>
                <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                  {{ $t('landingPage.flowStepClientDescription') }}
                </p>
              </div>
            </li>
            <li class="flex items-start gap-3">
              <span class="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
                02
              </span>
              <div>
                <p class="text-sm font-semibold text-white">
                  {{ $t('landingPage.flowStepProposal') }}
                </p>
                <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                  {{ $t('landingPage.flowStepProposalDescription') }}
                </p>
              </div>
            </li>
            <li class="flex items-start gap-3">
              <span class="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
                03
              </span>
              <div>
                <p class="text-sm font-semibold text-white">
                  {{ $t('landingPage.flowStepApproval') }}
                </p>
                <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                  {{ $t('landingPage.flowStepApprovalDescription') }}
                </p>
              </div>
            </li>
            <li class="flex items-start gap-3">
              <span class="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
                04
              </span>
              <div>
                <p class="text-sm font-semibold text-white">
                  {{ $t('landingPage.flowStepKanban') }}
                </p>
                <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                  {{ $t('landingPage.flowStepKanbanDescription') }}
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <section class="mx-auto w-full max-w-6xl px-4 pt-20 md:pt-28">
      <div class="max-w-2xl">
        <span class="ehs-title-rule" />
        <h2 class="font-heading text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
          {{ $t('landingPage.allYouNeed') }}
        </h2>
        <p class="mt-3 text-base leading-relaxed text-muted">
          {{ $t('landingPage.featuresPlanning') }}
        </p>
      </div>

      <div class="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div class="ehs-card p-5">
          <span class="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UIcon
              name="i-lucide-users"
              class="size-5"
            />
          </span>
          <h3 class="mt-4 font-semibold">
            {{ $t('landingPage.clientsManagement') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.clientsManagementDescription') }}
          </p>
        </div>

        <div class="ehs-card p-5">
          <span class="flex size-10 items-center justify-center rounded-xl bg-warning/10 text-warning">
            <UIcon
              name="i-lucide-kanban"
              class="size-5"
            />
          </span>
          <h3 class="mt-4 font-semibold">
            {{ $t('landingPage.projects') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.projectsDescription') }}
          </p>
        </div>

        <div class="ehs-card p-5">
          <span class="flex size-10 items-center justify-center rounded-xl bg-success/10 text-success">
            <UIcon
              name="i-lucide-badge-check"
              class="size-5"
            />
          </span>
          <h3 class="mt-4 font-semibold">
            {{ $t('landingPage.onlineApproval') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.onlineApprovalDescription') }}
          </p>
        </div>

        <div class="ehs-card p-5">
          <span class="flex size-10 items-center justify-center rounded-xl bg-elevated text-muted">
            <UIcon
              name="i-lucide-layout-dashboard"
              class="size-5"
            />
          </span>
          <h3 class="mt-4 font-semibold">
            {{ $t('landingPage.dashboardCompleted') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.dashboardCompletedDescription') }}
          </p>
        </div>
      </div>
    </section>

    <section
      id="planos"
      class="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-20 md:pt-28"
    >
      <div class="max-w-2xl">
        <span class="ehs-title-rule" />
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          {{ $t('landingPage.seePlans') }}
        </p>
        <h2 class="mt-2 font-heading text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
          {{ $t('landingPage.plansTitle') }}
        </h2>
        <p class="mt-3 text-base leading-relaxed text-muted">
          {{ $t('landingPage.plansDescription') }}
        </p>
      </div>

      <div class="mt-8 grid gap-4 lg:grid-cols-2">
        <div class="ehs-card flex flex-col p-6 md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h3 class="font-heading text-2xl font-semibold">
              {{ $t('landingPage.planFreeName') }}
            </h3>
            <UBadge color="neutral" variant="subtle">
              {{ $t('landingPage.planFreeBadge') }}
            </UBadge>
          </div>

          <p class="mt-4 flex items-baseline gap-1">
            <span class="font-heading text-4xl font-semibold tracking-tight">{{ $t('landingPage.planFreePrice') }}</span>
            <span class="text-sm text-muted">{{ $t('landingPage.planFreePricePeriod') }}</span>
          </p>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.planFreeDescription') }}
          </p>

          <ul class="mt-6 space-y-3 text-sm">
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planFreeFeature1') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planFreeFeature2') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planFreeFeature3') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planFreeFeature4') }}</span>
            </li>
          </ul>

          <UButton
            class="mt-8 w-fit"
            :label="$t('landingPage.planFreeCta')"
            trailing-icon="i-lucide-arrow-right"
            to="/auth/register"
          />
        </div>

        <div class="ehs-card flex flex-col p-6 ring-1 ring-primary/25 md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h3 class="font-heading text-2xl font-semibold">
              {{ $t('landingPage.planPaidName') }}
            </h3>
            <div class="flex flex-wrap gap-1.5">
              <UBadge color="primary" variant="subtle">
                {{ $t('landingPage.planPaidBadgeTrial') }}
              </UBadge>
              <UBadge color="neutral" variant="subtle">
                {{ $t('landingPage.planPaidBadgeCombo') }}
              </UBadge>
            </div>
          </div>

          <p class="mt-4 flex items-baseline gap-1">
            <span class="font-heading text-4xl font-semibold tracking-tight">{{ $t('landingPage.planPaidPrice') }}</span>
            <span class="text-sm text-muted">{{ $t('landingPage.planPaidPricePeriod') }}</span>
          </p>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.planPaidDescription') }}
          </p>

          <div class="mt-5">
            <p class="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              {{ $t('landingPage.planCyclesTitle') }}
            </p>
            <div class="mt-2 grid gap-2 sm:grid-cols-3">
              <div class="rounded-xl border border-default/70 bg-elevated/40 p-3">
                <p class="text-xs font-semibold">
                  {{ $t('landingPage.planCycleMonthlyLabel') }}
                </p>
                <p class="mt-1 text-xs text-muted">
                  {{ $t('landingPage.planCycleMonthlyValue') }}
                </p>
              </div>
              <div class="rounded-xl border border-default/70 bg-elevated/40 p-3">
                <p class="text-xs font-semibold">
                  {{ $t('landingPage.planCycleQuarterlyLabel') }}
                </p>
                <p class="mt-1 text-xs text-muted">
                  {{ $t('landingPage.planCycleQuarterlyValue') }}
                </p>
              </div>
              <div class="rounded-xl border border-default/70 bg-elevated/40 p-3">
                <p class="text-xs font-semibold">
                  {{ $t('landingPage.planCycleYearlyLabel') }}
                </p>
                <p class="mt-1 text-xs text-muted">
                  {{ $t('landingPage.planCycleYearlyValue') }}
                </p>
              </div>
            </div>
          </div>

          <ul class="mt-6 space-y-3 text-sm">
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planPaidFeature1') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planPaidFeature2') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planPaidFeature3') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-success" />
              <span>{{ $t('landingPage.planPaidFeature4') }}</span>
            </li>
          </ul>

          <UButton
            class="mt-8 w-fit"
            :label="$t('landingPage.planPaidCta')"
            trailing-icon="i-lucide-arrow-right"
            to="/auth/register"
          />
        </div>
      </div>

      <p class="mt-6 max-w-3xl text-sm leading-relaxed text-muted">
        {{ $t('landingPage.plansNote') }}
      </p>
    </section>

    <section class="mx-auto w-full max-w-6xl px-4 pt-20 md:pt-28">
      <div class="max-w-2xl">
        <span class="ehs-title-rule" />
        <h2 class="font-heading text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
          {{ $t('landingPage.howItWorksTitle') }}
        </h2>
        <p class="mt-3 text-base leading-relaxed text-muted">
          {{ $t('landingPage.howItWorksDescription') }}
        </p>
      </div>

      <div class="mt-8 grid gap-4 md:grid-cols-3">
        <div class="ehs-card p-6">
          <p class="font-heading text-3xl font-semibold text-primary/60">
            01
          </p>
          <h3 class="mt-3 font-semibold">
            {{ $t('landingPage.stepOneTitle') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.stepOneDescription') }}
          </p>
        </div>

        <div class="ehs-card p-6">
          <p class="font-heading text-3xl font-semibold text-primary/60">
            02
          </p>
          <h3 class="mt-3 font-semibold">
            {{ $t('landingPage.stepTwoTitle') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.stepTwoDescription') }}
          </p>
        </div>

        <div class="ehs-card p-6">
          <p class="font-heading text-3xl font-semibold text-primary/60">
            03
          </p>
          <h3 class="mt-3 font-semibold">
            {{ $t('landingPage.stepThreeTitle') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('landingPage.stepThreeDescription') }}
          </p>
        </div>
      </div>
    </section>

    <section class="mx-auto w-full max-w-6xl px-4 pt-20 md:pt-28">
      <div class="ehs-auth-panel flex flex-col items-start justify-between gap-6 rounded-2xl p-8 md:flex-row md:items-center md:p-12">
        <div class="max-w-xl">
          <h2 class="font-heading text-3xl font-semibold leading-tight tracking-[-0.02em] text-white md:text-4xl">
            {{ $t('landingPage.readyToOrganize') }}
          </h2>
          <p class="mt-3 text-base leading-relaxed text-white/65">
            {{ $t('landingPage.seeDifference') }}
          </p>
        </div>

        <div class="flex shrink-0 flex-wrap gap-2.5">
          <UButton
            :label="$t('landingPage.startFree')"
            trailing-icon="i-lucide-arrow-right"
            to="/auth/register"
          />
          <UButton
            :label="$t('landingPage.aboutMore')"
            icon="i-lucide-log-in"
            to="/auth/login"
            color="neutral"
            variant="outline"
            class="!border-white/25 !bg-white/5 !text-white hover:!bg-white/10"
          />
        </div>
      </div>
    </section>
  </div>
</template>
