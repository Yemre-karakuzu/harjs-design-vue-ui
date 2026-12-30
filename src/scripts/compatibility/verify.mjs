import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const temporaryRoot = join(repositoryRoot, ".compat-tmp");

// Yayınlanan her bileşen burada en az bir kez render edilir; Nuxt hedefi SSR hatalarını yakalar.
const commonApp = `
<script setup>
import { h, ref } from "vue";
import {
  Accordion, Alert, Avatar, Badge, Breadcrumb, Button, Calendar, Card, Checkbox, Chip, DatePicker, Diagram, Divider,
  DnD, Drawer, EmptyState, Gantt, GridSystem, Icon, Input, KanbanBoard, Layout, Menu, Modal, Pagination, Paper, Pie,
  PopupConfirm, Popover, Progress, Radio, Rating, SearchField, SegmentedControl, Select, Skeleton, Slider, Spinner,
  Splitter, Steps, Switch, Table, Tabs, TextEditor, Timeline, ToggleTip, Tooltip, Tour, TransferList, TreeView,
  Typography, Upload, Wizard,
} from "@harjs/vue-ui";

const { Row, Column, Flex, Box, Grid } = GridSystem;
const open = ref(["a"]);
const segment = ref("day");
const enabled = ref(true);
const rating = ref(3);
const agreed = ref(false);
const plan = ref("a");
const search = ref("");
const range = ref([20, 60]);
const shown = ref(true);
const collapsed = ref(true);
const text = ref("Text");
const amount = ref(12.5);
const phone = ref("");
const tags = ref(["vue"]);
const city = ref({ value: "1", text: "Ankara" });
const cities = ref([]);
const date = ref(new Date(2026, 0, 15));
const dates = ref([]);
const files = ref([]);
const html = ref("<p>Text</p>");
const page = ref(2);
const rows = ref([{ id: "1", name: "Ada" }, { id: "2", name: "Alan" }]);
const tree = [{ id: "a", name: "Group", subitems: [{ id: "a1", name: "Item" }] }];
const moved = ref(["a1"]);
const day = new Date(2026, 0, 15);
const events = [{ id: 1, name: "Event", start: new Date(2026, 0, 15, 10), end: new Date(2026, 0, 15, 11) }];
const tasks = ref([{ id: 1, name: "Task", start: "2026-01-05", end: "2026-01-08" }]);
const nodes = ref([{ id: "a", position: { x: 0, y: 0 }, data: "A" }, { id: "b", position: { x: 200, y: 0 }, data: "B" }]);
const edges = ref([{ id: "e", from: { id: "a", port: "right" }, to: { id: "b", port: "left" } }]);
const board = [{ key: "todo", title: "To do", items: [{ id: "1", name: "Card" }], columnProperties: {} }];
const byId = (item) => item.id;
const options = [{ value: "1", text: "Ankara" }, { value: "2", text: "İzmir" }];
const steps = [{ key: "a", title: "One" }, { key: "b", title: "Two", content: "Content" }];
const trail = [{ label: "Home", href: "/" }, { label: "List", menu: [{ label: "Other" }] }, { label: "Page" }];
const menu = [{ key: "a", render: "A", icon: h(Icon, { icon: "Add" }) }, { key: "b", type: "group", render: "B", submenu: [{ key: "c" }] }];
</script>

<template>
  <Button color="blue">Compatibility smoke test</Button>
  <Button.Group><Button>One</Button><Button>Two</Button></Button.Group>
  <Button.Action title="Actions"><Button>Edit</Button></Button.Action>
  <Button.Split>Save<Button>Save as</Button></Button.Split>
  <Accordion v-model="open" :items="[{ key: 'a', title: 'Title', content: 'Content' }]" />
  <Alert status="success" heading="Heading" :message="['One', ['Two']]" :emphasize="['One']" />
  <Avatar.Group :max="1">
    <Avatar name="Ada Lovelace" status="online" />
    <Avatar v-for="name in ['Alan Turing', 'Grace Hopper']" :key="name" :name="name" />
  </Avatar.Group>
  <Badge :count="120"><Button>Inbox</Button></Badge>
  <Badge.Ribbon text="New"><Card title="Card"><template #actions>Edit</template>Body</Card></Badge.Ribbon>
  <Checkbox v-model="agreed" label="Checkbox" indeterminate />
  <Checkbox.Group title="Group" :columns="2"><Checkbox label="A" /><Checkbox.Card title="B" /></Checkbox.Group>
  <Chip text="Chip" @delete="() => {}" />
  <Divider>Label</Divider>
  <EmptyState title="Empty"><template #action><Button size="sm">Add</Button></template></EmptyState>
  <Row><Column :size="6"><Flex :gap="8"><Box>Box</Box></Flex></Column></Row>
  <Grid :columns="2" :gap="8"><Grid.Item :col-span="2">Item</Grid.Item></Grid>
  <Paper title="Paper" :elevation="4">Body</Paper>
  <Pie title="Pie" :data="[{ value: 1, text: 'A' }, { value: 3, text: 'B' }]" />
  <Progress :value="40" /><Progress :value="40" type="circle" />
  <Radio.Group v-model="plan" title="Plan"><Radio value="a" label="A" /><Radio.Card value="b" title="B" /></Radio.Group>
  <Rating v-model="rating" label="Rating" :config="{ half: true }" />
  <SearchField v-model="search" :shortcut="['⌘', 'K']" />
  <SegmentedControl v-model="segment" :options="[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]" />
  <Skeleton :width="120" />
  <Slider v-model="range" label="Slider" multiple />
  <Switch v-model="enabled" label="Switch" description="Description" />
  <Popover title="Title"><Button>Popover</Button><template #content>Content</template></Popover>
  <Modal v-model:open="shown" title="Modal">Body<template #footer>Footer</template></Modal>
  <Drawer v-model:open="shown" title="Drawer" :tabs="[{ title: 'A' }, { title: 'B' }]"><template #default="{ tab }">{{ tab.title }}</template></Drawer>
  <Tabs name="tabs" :tabs="[{ title: 'A', content: 'A' }, { title: 'B' }]"><template #default="{ index }">{{ index }}</template></Tabs>
  <ToggleTip content="Info" default-open /><Tour :steps="[{ target: 'body', title: 'Tour' }]" />
  <Breadcrumb :items="trail" :max-items="2"><template #separator>›</template></Breadcrumb>
  <Steps name="steps" :steps="steps"><template #content="{ step }">{{ step.title }}</template></Steps>
  <Wizard name="wizard" :steps="steps" /><Wizard.Drawer v-model:open="shown" name="drawer" :steps="steps" />
  <Layout name="layout">
    <Layout.Sider v-model:collapsed="collapsed"><Menu :data="menu" /><template #logo>Logo</template></Layout.Sider>
    <Layout><Layout.Header>Header<template #actions>Actions</template></Layout.Header><Layout.Content>Content</Layout.Content></Layout>
  </Layout>
  <Splitter><Splitter.Panel :config="{ defaultSize: '200px' }">A</Splitter.Panel><Splitter.Panel v-if="shown">B</Splitter.Panel></Splitter>
  <Timeline><Timeline.Item title="Created" :indicator="h(Icon, { icon: 'Add' })">Body</Timeline.Item></Timeline>
  <Tooltip text="Tooltip"><Button>Hover</Button></Tooltip>
  <Typography.Title>Title</Typography.Title>
  <Typography.Blockquote cite="Cite">Quote</Typography.Blockquote><Typography.Kbd>K</Typography.Kbd>
  <Typography.Code code="const a = 1;" />
  <Input v-model="text" label="Input" clearable><Input.AddonBefore>https://</Input.AddonBefore></Input>
  <Input.Textarea v-model="text" label="Textarea" /><Input.Pin v-model="text" :character="4" /><Input.Tags v-model="tags" />
  <Input.Decimal v-model="amount" /><Input.FormattedDecimal v-model="amount" name="amount" /><Input.Phone v-model="phone" />
  <Select v-model="city" :options="options" /><Select v-model="cities" :options="options" multiple />
  <DatePicker v-model="date" /><DatePicker v-model="dates" multiple />
  <Upload v-model="files" text="Upload" /><Upload text="Upload" type="dropzone" multiple />
  <TextEditor v-model="html" />
  <Pagination v-model="page" :total-records="95" :per-page="10" />
  <PopupConfirm title="Title" message="Message" status="delete" :is-open="shown" />
  <Spinner />
  <DnD v-model:data="rows" :item-key="byId"><template #item="{ item }">{{ item.name }}</template></DnD>
  <TransferList v-model="moved" :data="tree" :item-key="byId"><template #item="{ item }">{{ item.name }}</template></TransferList>
  <TreeView :data="tree" :item-key="byId" default-expanded><template #item="{ item }">{{ item.name }}</template></TreeView>
  <Calendar tracked-by="id" :data="events" :default-date="day" default-view="Month"><template #item="{ item }">{{ item.name }}</template></Calendar>
  <KanbanBoard :track-by="byId" :columns="board"><template #item="{ item }">{{ item.name }}</template></KanbanBoard>
  <Table :track-by="byId" :data="rows" :columns="[{ title: 'Name', key: 'name' }]" :config="{ isSearchable: true }">
    <template #cell-name="{ value }">{{ value }}</template>
  </Table>
  <Diagram v-model:nodes="nodes" v-model:edges="edges" />
  <Gantt v-model:data="tasks" title="Gantt" />
</template>
`;

const fixtures = {
  vite: {
    package: {
      type: "module",
      scripts: { build: "vite build" },
      dependencies: {
        "@vitejs/plugin-vue": "5.2.4",
        vite: "6.4.6",
        vue: "3.5.48",
      },
    },
    files: {
      "index.html": '<div id="root"></div><script type="module" src="/src.js"></script>',
      "src.js": `
import { createApp } from "vue";
import "@harjs/vue-ui/styles.css";
import App from "./App.vue";

createApp(App).mount("#root");
`,
      "App.vue": commonApp,
      "vite.config.js": `
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({ plugins: [vue()] });
`,
    },
  },
  // Sayfa build sırasında prerender edilir; kütüphanenin SSR'da da çalıştığını doğrular.
  nuxt: {
    prerendered: ".output/public/index.html",
    package: {
      type: "module",
      scripts: { build: "nuxt generate" },
      dependencies: {
        nuxt: "4.7.1",
        vue: "3.5.48",
      },
    },
    files: {
      "nuxt.config.js": `
export default defineNuxtConfig({
  css: ["@harjs/vue-ui/styles.css"],
  telemetry: false,
  nitro: { prerender: { failOnError: true } },
});
`,
      "app/app.vue": commonApp,
    },
  },
  // Webpack kullanan eski Vue projeleri.
  "vue-cli": {
    package: {
      scripts: { build: "vue-cli-service build" },
      dependencies: {
        "@vue/cli-service": "5.0.9",
        vue: "3.5.48",
      },
      browserslist: ["> 1%", "last 2 versions", "not dead"],
    },
    files: {
      "public/index.html": '<!DOCTYPE html><html lang="en"><body><div id="app"></div></body></html>',
      "src/main.js": `
import { createApp } from "vue";
import "@harjs/vue-ui/styles.css";
import App from "./App.vue";

createApp(App).mount("#app");
`,
      "src/App.vue": commonApp,
    },
  },
  quasar: {
    package: {
      type: "module",
      scripts: { build: "quasar build" },
      dependencies: {
        "@quasar/app-vite": "3.11.0",
        "@quasar/extras": "2.1.0",
        quasar: "2.37.0",
        vue: "3.5.48",
        "vue-router": "4.6.5",
      },
    },
    files: {
      "index.html": '<!DOCTYPE html><html lang="en"><head><title>compat</title></head><body><!-- quasar:entry-point --></body></html>',
      "quasar.config.js": `
import { defineConfig } from "#q-app";

export default defineConfig(() => ({ boot: ["harjs"] }));
`,
      "src/boot/harjs.js": `
import { defineBoot } from "#q-app";
import "@harjs/vue-ui/styles.css";

export default defineBoot(() => {});
`,
      // Quasar yönlendirici dosyasını zorunlu tutar
      "src/router/index.js": `
import { defineRouter } from "#q-app";
import { createMemoryHistory, createRouter } from "vue-router";

export default defineRouter(() =>
  createRouter({ history: createMemoryHistory(), routes: [{ path: "/", component: { render: () => null } }] }),
);
`,
      "src/App.vue": commonApp,
    },
  },
  // Bileşenler build sırasında sunucuda çizilir, tarayıcı paketi ayrıca derlenir.
  astro: {
    prerendered: "dist/index.html",
    package: {
      type: "module",
      scripts: { build: "astro build" },
      dependencies: {
        "@astrojs/vue": "7.1.7",
        astro: "7.5.5",
        vue: "3.5.48",
      },
    },
    files: {
      "astro.config.mjs": `
import { defineConfig } from "astro/config";
import vue from "@astrojs/vue";

export default defineConfig({ integrations: [vue()] });
`,
      "src/pages/index.astro": `
---
import "@harjs/vue-ui/styles.css";
import App from "../App.vue";
---
<html lang="en"><body><App client:load /></body></html>
`,
      "src/App.vue": commonApp,
    },
  },
  vitepress: {
    prerendered: ".vitepress/dist/index.html",
    package: {
      type: "module",
      scripts: { build: "vitepress build" },
      dependencies: {
        vitepress: "1.6.4",
        vue: "3.5.48",
      },
    },
    files: {
      ".vitepress/theme/index.js": `
import DefaultTheme from "vitepress/theme";
import "@harjs/vue-ui/styles.css";

export default DefaultTheme;
`,
      "App.vue": commonApp,
      "index.md": `
<script setup>
import App from "./App.vue";
</script>

<App />
`,
    },
  },
};

function run(command, args, cwd = repositoryRoot, capture = false) {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  });
}

function writeFixture(name, fixture, packageTarball) {
  const fixtureRoot = join(temporaryRoot, name);
  const packageJson = {
    name: `compat-${name}`,
    private: true,
    ...fixture.package,
    dependencies: {
      ...fixture.package.dependencies,
      "@harjs/vue-ui": `file:${packageTarball}`,
    },
  };

  mkdirSync(fixtureRoot, { recursive: true });
  writeFileSync(join(fixtureRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`);

  for (const [path, content] of Object.entries(fixture.files)) {
    const outputPath = join(fixtureRoot, path);
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, content.trimStart());
  }

  return fixtureRoot;
}

const requested = process.argv.slice(2);
const targets = requested.length > 0 ? requested : Object.keys(fixtures);
const unknown = targets.filter((target) => !fixtures[target]);

if (unknown.length > 0) {
  throw new Error(`Unknown compatibility target(s): ${unknown.join(", ")}`);
}

rmSync(temporaryRoot, { recursive: true, force: true });
mkdirSync(temporaryRoot, { recursive: true });

try {
  run("npm", ["run", "build"]);
  const packResult = JSON.parse(
    run("npm", ["pack", "--json", "--pack-destination", temporaryRoot], repositoryRoot, true),
  );
  const packageTarball = join(temporaryRoot, packResult[0].filename);

  for (const target of targets) {
    const fixtureRoot = writeFixture(target, fixtures[target], packageTarball);
    console.log(`\nVerifying ${target}...`);
    run("npm", ["install", "--no-package-lock", "--legacy-peer-deps"], fixtureRoot);
    run("npm", ["run", "build"], fixtureRoot);

    // Derleme geçse de sayfa boş üretilmiş olabilir
    const { prerendered } = fixtures[target];
    if (prerendered && !readFileSync(join(fixtureRoot, prerendered), "utf8").includes("har-button")) {
      throw new Error(`${target}: ${prerendered} does not contain the rendered components`);
    }
  }

  console.log(`\nVerified: ${targets.join(", ")}`);
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true });
}
