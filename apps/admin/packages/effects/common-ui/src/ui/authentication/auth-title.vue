<template>
  <div class="mb-8 sm:mx-auto sm:w-full sm:max-w-md">
    <h2
      class="text-foreground mb-2 text-3xl font-bold leading-9 tracking-tight lg:text-4xl"
    >
      <slot></slot>
    </h2>

    <p class="text-muted-foreground text-sm leading-6 lg:text-base">
      <slot name="desc"></slot>
    </p>
  </div>
</template>
