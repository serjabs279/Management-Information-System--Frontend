<script setup>
import { ref } from 'vue'
import TabList from '@/components/TabList.vue'
import PayItemTypesView from '@/views/PayItemTypesView.vue'
import PaySchedulesView from '@/views/PaySchedulesView.vue'
import PayrollEmployeePayPanelView from '@/views/PayrollEmployeePayPanelView.vue'
import PayrollHolidaysView from '@/views/PayrollHolidaysView.vue'
import PayrollRulesPanelView from '@/views/PayrollRulesPanelView.vue'
import StatutoryTablesView from '@/views/StatutoryTablesView.vue'

const TAB_ID_PREFIX = 'payroll-engine'
const TABS = Object.freeze([
  { key: 'rules', label: 'Pay rules' },
  { key: 'employees', label: 'Employee pay' },
  { key: 'statutory', label: 'Statutory tables' },
  { key: 'schedules', label: 'Pay schedules' },
  { key: 'items', label: 'Pay item types' },
  { key: 'holidays', label: 'Holidays' },
])

const activeTab = ref('rules')

function getPanelProps(tabKey) {
  return {
    id: `${TAB_ID_PREFIX}-panel-${tabKey}`,
    role: 'tabpanel',
    'aria-labelledby': `${TAB_ID_PREFIX}-tab-${tabKey}`,
  }
}
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">Payroll engine</h2>
        <p class="text-sm text-ink-muted">All company-wide payroll rules and every employee's pay setup live here.</p>
      </div>
      <TabList v-model="activeTab" :tabs="TABS" :id-prefix="TAB_ID_PREFIX" />
    </section>

    <div v-if="activeTab === 'rules'" v-bind="getPanelProps('rules')" class="rounded-lg border border-line bg-surface px-4 py-3">
      <PayrollRulesPanelView />
    </div>
    <div v-if="activeTab === 'employees'" v-bind="getPanelProps('employees')">
      <PayrollEmployeePayPanelView />
    </div>
    <div v-if="activeTab === 'statutory'" v-bind="getPanelProps('statutory')">
      <StatutoryTablesView />
    </div>
    <div v-if="activeTab === 'schedules'" v-bind="getPanelProps('schedules')">
      <PaySchedulesView />
    </div>
    <div v-if="activeTab === 'items'" v-bind="getPanelProps('items')">
      <PayItemTypesView />
    </div>
    <div v-if="activeTab === 'holidays'" v-bind="getPanelProps('holidays')">
      <PayrollHolidaysView />
    </div>
  </div>
</template>
