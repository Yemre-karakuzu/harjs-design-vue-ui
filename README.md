# @harjs/vue-ui

A lightweight, premium, and fully type-safe UI component library built explicitly for modern Vue and Nuxt applications to streamline application development.

[![npm version](https://img.shields.io/npm/v/@harjs/vue-ui.svg?style=flat-square)](https://www.npmjs.com/package/@harjs/vue-ui)
[![npm downloads](https://img.shields.io/npm/dm/@harjs/vue-ui.svg?style=flat-square)](https://www.npmjs.com/package/@harjs/vue-ui)
[![license](https://img.shields.io/npm/l/@harjs/vue-ui.svg?style=flat-square)](https://github.com/kaancetin-f/harjs-design-vue-ui/blob/main/LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@harjs/vue-ui?style=flat-square)](https://bundlephobia.com/package/@harjs/vue-ui)

---

## Installation

```bash
npm install @harjs/vue-ui
```

## Usage

Import the stylesheet once at your app's entry point (for example `main.ts`, or the `css` array in `nuxt.config.ts`). Components ship without CSS imports, so they render unstyled without it.

```ts
import "@harjs/vue-ui/styles.css";
```

```vue
<script setup lang="ts">
import { Button } from "@harjs/vue-ui";
</script>

<template>
  <Button @click="save">Save</Button>
</template>
```

## Providers

`useNotification` and `useConfirm` need a `NotificationProvider`, `useLoading` a `LoadingProvider` and `useLayout` a `ConfigProvider` above the component that calls them.

```vue
<template>
  <ConfigProvider>
    <LoadingProvider>
      <NotificationProvider>
        <App />
      </NotificationProvider>
    </LoadingProvider>
  </ConfigProvider>
</template>
```

## Development

The component rules and the React to Vue mapping are in [CLAUDE.md](./CLAUDE.md).
