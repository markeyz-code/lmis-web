<script setup lang="ts">
const api = useApi();
const toast = useToast();
const mobileOpen = ref(false);
const submitted = ref(false);
const submitting = ref(false);
const form = reactive({
  organizationName: '',
  contactName: '',
  email: '',
  phone: '',
  role: 'Laboratory leadership',
  message: '',
});

const problems = [
  { number: '01', title: 'Paper everywhere', text: 'Requisition forms, bench sheets and report drafts that nobody can find or trust.' },
  { number: '02', title: 'Samples get separated', text: 'A specimen leaves reception and the chain of custody becomes a guessing game.' },
  { number: '03', title: 'Departments work alone', text: 'Chemistry, haematology, microbiology and histopathology keep disconnected records.' },
  { number: '04', title: 'TAT is invisible', text: 'Nobody knows which case is late until a clinician calls to complain.' },
  { number: '05', title: 'Audit day is painful', text: 'Quality evidence is reconstructed from memory, spreadsheets and paper files.' },
  { number: '06', title: 'Revenue slips away', text: 'Tests are performed but not billed, and invoices live outside the clinical workflow.' },
];

const departments = [
  { name: 'Histopathology', tag: 'Blocks, slides & synoptic reports', image: '/screens/report-editor.webp', copy: 'Specimen-to-slide custody, CAP-style reporting and pathologist sign-out.' },
  { name: 'Clinical Chemistry', tag: 'Autoverification & critical alerts', image: '/screens/results.jpg', copy: 'Reference ranges, delta checks and rules that release safe results.' },
  { name: 'Haematology', tag: 'FBC, coagulation & Westgard QC', image: '/screens/qc.jpg', copy: 'Analyser worklists, morphology and quality control in one place.' },
  { name: 'Microbiology', tag: 'Culture, organism ID & AST', image: '/screens/disciplines.jpg', copy: 'Plating, incubation, susceptibility and infection-control visibility.' },
];

const demoAccounts = [
  { department: 'Histopathology', email: 'pathologist@lagoslab.ng', password: 'Pathologist#2026' },
  { department: 'Clinical Chemistry', email: 'chemistry@lagoslab.ng', password: 'Chemistry#2026' },
  { department: 'Haematology', email: 'haematology@lagoslab.ng', password: 'Haematology#2026' },
  { department: 'Microbiology', email: 'microbiology@lagoslab.ng', password: 'Microbiology#2026' },
];

const metrics = [
  { value: '4', label: 'disciplines in one record' },
  { value: '0', label: 'lost specimen handoffs' },
  { value: '1', label: 'audit trail per action' },
  { value: '24/7', label: 'offline-first access' },
];

const nav = [
  { href: '#problems', label: 'Why LIMS' },
  { href: '#departments', label: 'Departments' },
  { href: '#workflow', label: 'Workflow' },
  { href: '#demo', label: 'Demo' },
];

async function submit(): Promise<void> {
  if (!form.organizationName.trim() || !form.contactName.trim() || !form.email.trim()) {
    toast.error('Three details needed', 'Hospital, name and email are required.');
    return;
  }
  submitting.value = true;
  try {
    await api.post('/leads', {
      type: 'DEMO',
      organizationName: form.organizationName.trim(),
      contactName: form.contactName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      clinicalRole: form.role,
      departments: departments.map((department) => department.name),
      monthlyVolume: null,
      message: form.message.trim() || null,
    });
    submitted.value = true;
    toast.success('Demo request received', 'We will contact you to schedule a walkthrough.');
  } catch (caught) {
    toast.error('Could not send request', apiErrorMessage(caught));
  } finally {
    submitting.value = false;
  }
}

function loginHref(email: string): string {
  return `/login?demo=${encodeURIComponent(email)}`;
}
</script>

<template>
  <div class="min-h-screen overflow-x-clip bg-canvas">
    <header class="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-shell items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <NuxtLink to="/" class="flex items-center gap-3"><AppWordmark compact /><span class="hidden border-l border-line pl-3 font-mono text-[8px] uppercase tracking-caps text-muted sm:block">Built for every laboratory</span></NuxtLink>
        <nav class="hidden items-center gap-6 md:flex"><a v-for="item in nav" :key="item.href" :href="item.href" class="font-mono text-[10px] uppercase tracking-wide2 text-muted transition-colors hover:text-ink">{{ item.label }}</a></nav>
        <div class="flex items-center gap-2">
          <NuxtLink to="/login" class="btn btn-secondary btn-sm">Sign in</NuxtLink>
          <a href="#demo" class="btn btn-primary btn-sm hidden sm:inline-flex">Book a walkthrough <AppIcon name="arrow-right" :size="12" /></a>
          <button type="button" class="btn btn-ghost btn-sm md:hidden" aria-label="Open navigation" @click="mobileOpen = !mobileOpen"><AppIcon :name="mobileOpen ? 'close' : 'menu'" :size="16" /></button>
        </div>
      </div>
      <nav v-if="mobileOpen" class="border-t border-line bg-surface px-4 py-3 md:hidden"><a v-for="item in nav" :key="item.href" :href="item.href" class="block px-2 py-2 font-mono text-[10px] uppercase tracking-wide2 text-muted" @click="mobileOpen = false">{{ item.label }}</a></nav>
    </header>

    <main>
      <section class="border-b border-line">
        <div class="mx-auto grid max-w-shell gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <p class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-caps text-accent"><span class="h-1.5 w-1.5 bg-accent" />One laboratory. Every result. One record.</p>
            <h1 class="display mt-5 max-w-3xl text-[3.2rem] leading-[0.92] tracking-tight text-ink sm:text-[4.6rem] lg:text-[5.4rem]">Stop running a hospital laboratory on paper.</h1>
            <p class="mt-6 max-w-xl text-base leading-relaxed text-muted">A single LIMS for reception, every bench, the pathologist and the front office — so specimens, results and money stop falling through the cracks.</p>
            <div class="mt-8 flex flex-wrap gap-3"><a href="#demo" class="btn btn-primary">See it with live data <AppIcon name="arrow-right" :size="13" /></a><NuxtLink to="/login" class="btn btn-secondary">Open the demo</NuxtLink></div>
            <div class="mt-8 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[9px] uppercase tracking-wide2 text-muted"><span class="flex items-center gap-1.5"><AppIcon name="check" :size="11" class="text-success" /> ISO 15189-ready</span><span class="flex items-center gap-1.5"><AppIcon name="check" :size="11" class="text-success" /> Multi-discipline</span><span class="flex items-center gap-1.5"><AppIcon name="check" :size="11" class="text-success" /> Offline-first</span></div>
          </div>
          <div class="relative min-w-0">
            <div class="overflow-hidden rounded-2xl border border-line bg-raised shadow-lift">
              <div class="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-3"><span class="h-2 w-2 rounded-full bg-danger/70" /><span class="h-2 w-2 rounded-full bg-warning/70" /><span class="h-2 w-2 rounded-full bg-success/70" /><span class="ml-3 font-mono text-[9px] uppercase tracking-wide2 text-muted">Lagos Central Medical Laboratory</span></div>
              <img src="/screens/dashboard-light.webp" alt="Laboratory operations dashboard" class="aspect-[16/10] w-full object-cover" />
            </div>
            <div class="absolute -bottom-5 -left-2 rounded-xl border border-line bg-surface p-3 shadow-lift sm:-left-5"><p class="font-mono text-[8px] uppercase tracking-wide2 text-muted">Turnaround</p><p class="mt-1 display text-2xl text-success">On time</p></div>
            <div class="absolute -right-2 top-6 rounded-xl border border-line bg-surface p-3 shadow-lift sm:-right-5"><p class="font-mono text-[8px] uppercase tracking-wide2 text-muted">Specimen custody</p><p class="mt-1 flex items-center gap-1.5 text-xs font-medium"><span class="h-2 w-2 rounded-full bg-success" />Accounted for</p></div>
          </div>
        </div>
      </section>

      <section id="problems" class="border-b border-line bg-raised">
        <div class="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="label-caps text-accent">The daily reality</p><h2 class="display mt-3 max-w-xl text-3xl sm:text-4xl">The problems are not small. They are systemic.</h2></div><p class="max-w-sm text-sm text-muted">Most laboratory failures happen between departments, not inside the analyser.</p></div>
          <div class="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            <article v-for="problem in problems" :key="problem.number" class="bg-surface p-6 transition-colors hover:bg-canvas"><span class="font-mono text-[9px] tracking-caps text-accent">{{ problem.number }}</span><h3 class="mt-4 display text-xl">{{ problem.title }}</h3><p class="mt-2 max-w-sm text-sm leading-relaxed text-muted">{{ problem.text }}</p></article>
          </div>
        </div>
      </section>

      <section id="workflow" class="border-b border-line">
        <div class="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <p class="label-caps text-accent">One timeline</p>
          <div class="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><h2 class="display max-w-2xl text-3xl sm:text-4xl">From the front desk to the signed report, nobody has to guess.</h2><p class="max-w-sm text-sm text-muted">Every handoff is scanned, timestamped and visible to the people who need it.</p></div>
          <div class="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div class="border border-line bg-surface p-5"><span class="font-mono text-[9px] text-accent">01 / RECEIVE</span><h3 class="mt-4 display text-xl">Voice-assisted intake</h3><p class="mt-2 text-xs leading-relaxed text-muted">Register the patient and dictate history at reception. No paper requisition.</p></div>
            <div class="border border-line bg-surface p-5"><span class="font-mono text-[9px] text-accent">02 / TRACK</span><h3 class="mt-4 display text-xl">Specimen custody</h3><p class="mt-2 text-xs leading-relaxed text-muted">Scan every transfer from collection to bench to archive.</p></div>
            <div class="border border-line bg-surface p-5"><span class="font-mono text-[9px] text-accent">03 / WORK</span><h3 class="mt-4 display text-xl">Discipline worklists</h3><p class="mt-2 text-xs leading-relaxed text-muted">Each bench sees only its work, with the context it needs.</p></div>
            <div class="border border-line bg-surface p-5"><span class="font-mono text-[9px] text-accent">04 / RELEASE</span><h3 class="mt-4 display text-xl">Dictated sign-out</h3><p class="mt-2 text-xs leading-relaxed text-muted">Pathologists dictate reports; verification is structured and auditable.</p></div>
          </div>
        </div>
      </section>

      <section id="departments" class="border-b border-line bg-rail text-rail-ink">
        <div class="mx-auto max-w-shell px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="font-mono text-[10px] uppercase tracking-caps text-accent">Every department</p><h2 class="display mt-3 max-w-2xl text-3xl sm:text-4xl">One platform. Not four disconnected systems.</h2></div><p class="max-w-sm text-sm leading-relaxed text-rail-muted">The same patient record follows the specimen across every discipline.</p></div>
          <div class="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <NuxtLink v-for="department in departments" :key="department.name" :to="`/login?demo=${encodeURIComponent(demoAccounts.find((account) => account.department === department.name)?.email ?? '')}`" class="group overflow-hidden rounded-xl border border-rail-line bg-rail-ink/5 transition-colors hover:bg-rail-ink/10">
              <img :src="department.image" :alt="`${department.name} workspace`" class="aspect-[16/10] w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" loading="lazy" />
              <div class="p-4"><p class="font-mono text-[9px] uppercase tracking-wide2 text-accent">{{ department.tag }}</p><h3 class="mt-2 display text-xl text-rail-ink">{{ department.name }}</h3><p class="mt-2 text-xs leading-relaxed text-rail-muted">{{ department.copy }}</p></div>
            </NuxtLink>
          </div>
        </div>
      </section>

      <section class="border-b border-line">
        <div class="mx-auto grid max-w-shell gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div v-for="metric in metrics" :key="metric.label"><p class="display text-4xl text-accent">{{ metric.value }}</p><p class="mt-2 max-w-[180px] font-mono text-[9px] uppercase tracking-wide2 text-muted">{{ metric.label }}</p></div>
        </div>
      </section>

      <section id="demo" class="border-b border-line bg-raised">
        <div class="mx-auto grid max-w-shell gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <p class="label-caps text-accent">Try the real thing</p>
            <h2 class="display mt-3 text-3xl sm:text-4xl">A hospital with every department already configured.</h2>
            <p class="mt-4 max-w-lg text-sm leading-relaxed text-muted">Lagos Central Medical Laboratory runs all four disciplines with department-scoped logins, configured tests and live cases. Open a department and follow the work.</p>
            <div class="mt-6 grid gap-2 sm:grid-cols-2">
              <NuxtLink v-for="account in demoAccounts" :key="account.email" :to="loginHref(account.email)" class="flex items-center justify-between gap-3 border border-line bg-surface px-4 py-3 transition-colors hover:border-accent">
                <span><span class="block text-xs font-medium">{{ account.department }}</span><span class="mono mt-0.5 block text-[9px] text-muted">{{ account.email }}</span></span><AppIcon name="arrow-right" :size="13" class="shrink-0 text-accent" />
              </NuxtLink>
            </div>
            <p class="mt-4 font-mono text-[9px] uppercase tracking-wide2 text-muted">Lab code: LAGOS · Demo credentials are pre-filled</p>
          </div>
          <div class="rounded-xl border border-line bg-surface p-5 sm:p-7">
            <div v-if="submitted" class="flex min-h-[320px] flex-col justify-center text-center"><span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success"><AppIcon name="check" :size="22" /></span><h3 class="display mt-4 text-2xl">Request received.</h3><p class="mt-2 text-sm text-muted">We will reach out to schedule a walkthrough of the full hospital setup.</p><button class="btn btn-secondary mt-5" @click="submitted = false">Send another request</button></div>
            <form v-else class="space-y-3" @submit.prevent="submit">
              <div><p class="label-caps text-accent">Book a walkthrough</p><h3 class="display mt-2 text-2xl">Bring your current workflow.</h3></div>
              <label class="block"><span class="label-caps">Hospital or laboratory</span><input v-model="form.organizationName" class="input mt-1" required placeholder="Hospital name" /></label>
              <div class="grid gap-3 sm:grid-cols-2"><label class="block"><span class="label-caps">Your name</span><input v-model="form.contactName" class="input mt-1" required placeholder="Full name" /></label><label class="block"><span class="label-caps">Work email</span><input v-model="form.email" type="email" class="input mt-1" required placeholder="you@hospital.ng" /></label></div>
              <div class="grid gap-3 sm:grid-cols-2"><label class="block"><span class="label-caps">Phone</span><input v-model="form.phone" class="input mt-1" placeholder="Optional" /></label><label class="block"><span class="label-caps">Role</span><select v-model="form.role" class="select mt-1"><option>Laboratory leadership</option><option>Pathologist</option><option>Laboratory manager / quality</option><option>Hospital IT</option><option>Finance / operations</option></select></label></div>
              <label class="block"><span class="label-caps">What is breaking today?</span><textarea v-model="form.message" class="textarea mt-1 min-h-[72px]" placeholder="Paper records, TAT, audit, specimen loss, billing…" /></label>
              <button type="submit" class="btn btn-primary w-full" :disabled="submitting">{{ submitting ? 'Sending…' : 'Request a walkthrough' }}<AppIcon name="arrow-right" :size="13" /></button>
              <p class="text-center text-[9px] text-muted">No public sign-up. We will contact you directly.</p>
            </form>
          </div>
        </div>
      </section>

      <section class="bg-rail text-rail-ink">
        <div class="mx-auto flex max-w-shell flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div><p class="font-mono text-[9px] uppercase tracking-caps text-accent">Ready when you are</p><h2 class="display mt-2 text-3xl">Your laboratory already knows the workflow. Give it one system.</h2></div>
          <div class="flex flex-wrap gap-2"><a href="#demo" class="btn btn-primary">Book a demo</a><NuxtLink to="/login" class="btn border-rail-line text-rail-ink hover:bg-rail-ink/10">Sign in</NuxtLink></div>
        </div>
      </section>
    </main>

    <footer class="border-t border-line bg-canvas"><div class="mx-auto flex max-w-shell flex-col justify-between gap-3 px-4 py-5 font-mono text-[9px] uppercase tracking-wide2 text-muted sm:flex-row sm:items-center lg:px-8"><span>Laboratory LIMS · Multi-discipline clinical system</span><div class="flex flex-wrap gap-4"><NuxtLink to="/login" class="hover:text-ink">Clinical</NuxtLink><NuxtLink to="/portal/login" class="hover:text-ink">Referral portal</NuxtLink><a href="#demo" class="hover:text-ink">Book demo</a></div></div></footer>
  </div>
</template>
