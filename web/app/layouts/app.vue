<template>
  <div class="flex min-h-dvh">
    <SideBar class="print:hidden" />
    <div class="flex min-w-0 flex-1 flex-col">
      <AppHeader class="print:hidden" />
      <main class="flex-1">
        <div class="mx-auto w-full max-w-[1440px] px-4 py-5 md:px-8 md:py-8 print:max-w-none print:p-0">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
