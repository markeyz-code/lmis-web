<script setup lang="ts">
definePageMeta({ title: 'Clinical chemistry', capabilities: ['results'] });
useHead({ title: 'Clinical chemistry' });

const api = useApi();
const { dateTime } = useFormat();
const loading = ref(true);
const error = ref<string | null>(null);
const configs = ref<any[]>([]);
const calculators = ref<any[]>([]);
const eqas = ref<any[]>([]);
const lotChanges = ref<any[]>([]);
const timed = ref<any[]>([]);
const routes = ref<any[]>([]);
const outages = ref<any[]>([]);

async function load(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const [c, calc, e, l, t, r, o] = await Promise.all([
      api.get<any[]>('/chemistry/test-configs').catch(() => []),
      api.get<any[]>('/chemistry/calculators').catch(() => []),
      api.get<any[]>('/chemistry/eqa').catch(() => []),
      api.get<any[]>('/chemistry/reagent-lot-changes').catch(() => []),
      api.get<any[]>('/chemistry/timed-collections').catch(() => []),
      api.get<any[]>('/chemistry/analyzer-routes').catch(() => []),
      api.get<any[]>('/chemistry/analyzer-outages').catch(() => []),
    ]);
    configs.value = c;
    calculators.value = calc;
    eqas.value = e;
    lotChanges.value = l;
    timed.value = t;
    routes.value = r;
    outages.value = o;
  } catch (caught) {
    error.value = apiErrorMessage(caught);
  } finally {
    loading.value = false;
  }
}

const activeOutages = computed(() => outages.value.filter((row) => row.status === 'OPEN'));
onMounted(load);
</script>

<template>
  <div>
    <PageHeader
      eyebrow="Clinical chemistry"
      title="Chemistry operations"
      description="Configuration, calculated results, EQA, reagent-lot changes, timed collections and analyzer availability."
    >
      <template #actions>
        <NuxtLink to="/results" class="btn btn-secondary"><AppIcon name="beaker" :size="13" /> Enter results</NuxtLink>
        <button type="button" class="btn btn-primary" :disabled="loading" @click="load">
          <AppIcon name="refresh" :size="13" /> Refresh
        </button>
      </template>
      <template #meta>
        <span>{{ configs.length }} configured tests</span>
        <span>{{ activeOutages.length }} open analyzer outages</span>
        <span>{{ timed.length }} timed collections</span>
      </template>
    </PageHeader>

    <ErrorState v-if="error" :message="error" @retry="load" />
    <LoadingSkeleton v-else-if="loading" :rows="8" />
    <div v-else class="grid gap-5 xl:grid-cols-2">
      <section class="panel">
        <div class="border-b border-line px-5 py-4">
          <p class="label-caps">Configured chemistry tests</p>
          <p class="mt-1 text-xs text-muted">Versioned linearity, dilution, serum-index and delta-check configuration.</p>
        </div>
        <div class="divide-y divide-line">
          <article v-for="row in configs" :key="row.id" class="flex items-start justify-between gap-3 px-5 py-3">
            <div>
              <p class="text-sm font-medium">{{ row.testCode }}</p>
              <p class="mt-0.5 text-[11px] text-muted">
                Version {{ row.version }} · {{ row.analyteConfigs?.length ?? 0 }} analytes
                <span v-if="row.effectiveFrom"> · {{ dateTime(row.effectiveFrom) }}</span>
              </p>
            </div>
            <span class="font-mono text-[9px] uppercase" :class="row.active ? 'text-success' : 'text-muted'">
              {{ row.active ? 'Active' : 'Retired' }}
            </span>
          </article>
          <p v-if="configs.length === 0" class="p-4 text-xs text-muted">No chemistry configurations published yet.</p>
        </div>
      </section>

      <section class="panel">
        <div class="border-b border-line px-5 py-4">
          <p class="label-caps">Calculated results</p>
          <p class="mt-1 text-xs text-muted">Named calculators with versioned equations.</p>
        </div>
        <div class="divide-y divide-line">
          <div v-for="row in calculators" :key="row.code" class="px-5 py-3">
            <p class="text-sm font-medium">{{ row.name }}</p>
            <p class="mono mt-0.5 text-[10px] text-muted">{{ row.code }} · v{{ row.version }} · {{ row.inputs.join(', ') }}</p>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="border-b border-line px-5 py-4">
          <p class="label-caps">EQA and reagent-lot changes</p>
        </div>
        <div class="grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div class="divide-y divide-line">
            <p class="px-5 py-3 font-mono text-[9px] uppercase tracking-wide2 text-muted">EQA</p>
            <div v-for="row in eqas" :key="row.id" class="px-5 py-3 text-xs">
              <p class="font-medium">{{ row.testCode }} · {{ row.program }} {{ row.cycle }}</p>
              <p class="text-muted">{{ row.status }} · reported {{ row.reportedValue ?? '—' }}</p>
            </div>
            <p v-if="eqas.length === 0" class="px-5 py-3 text-xs text-muted">No EQA records.</p>
          </div>
          <div class="divide-y divide-line">
            <p class="px-5 py-3 font-mono text-[9px] uppercase tracking-wide2 text-muted">Reagent lots</p>
            <div v-for="row in lotChanges" :key="row.id" class="px-5 py-3 text-xs">
              <p class="font-medium">{{ row.testCode }}</p>
              <p class="text-muted">{{ row.verificationResult ?? 'Pending verification' }}</p>
            </div>
            <p v-if="lotChanges.length === 0" class="px-5 py-3 text-xs text-muted">No lot changes.</p>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="border-b border-line px-5 py-4">
          <p class="label-caps">Timed collections and analyzer availability</p>
        </div>
        <div class="divide-y divide-line">
          <div v-for="row in timed" :key="row.id" class="flex items-start justify-between gap-3 px-5 py-3 text-xs">
            <div>
              <p class="font-medium">{{ row.type.replaceAll('_', ' ') }}</p>
              <p class="text-muted">{{ row.status }}{{ row.dueAt ? ` · due ${dateTime(row.dueAt)}` : '' }}</p>
            </div>
            <span class="mono text-[10px] text-muted">{{ row.status }}</span>
          </div>
          <p v-if="timed.length === 0" class="px-5 py-3 text-xs text-muted">No timed collections.</p>
          <div v-for="row in routes" :key="row.id" class="px-5 py-3 text-xs">
            <p class="font-medium">Backup route</p>
            <p class="text-muted">{{ row.primaryProfileId }} → {{ row.backupProfileId }} · {{ row.testCodes?.join(', ') || 'All mapped tests' }}</p>
          </div>
          <div v-for="row in activeOutages" :key="row.id" class="px-5 py-3 text-xs text-danger">
            <p class="font-medium">Analyzer outage</p>
            <p>{{ row.profileId }} · {{ row.reason ?? 'No reason recorded' }}</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
