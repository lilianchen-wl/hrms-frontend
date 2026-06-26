<script setup lang="ts">
  import { ref, onMounted, computed, h } from 'vue'
  import { NGrid, NGi, NCard, NDataTable, NSpin, NEmpty, NAlert, NStatistic } from 'naive-ui'
  import {
    PeopleOutline,
    SchoolOutline,
    TimeOutline,
    AlertCircleOutline,
  } from '@vicons/ionicons5'
  import { Bar, Doughnut } from 'vue-chartjs'
  import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
  } from 'chart.js'
  import StatsCard from '@/components/common/StatsCard.vue'
  import StatusTag from '@/components/common/StatusTag.vue'
  import IctStaffByOrgTable from '@/components/dashboard/IctStaffByOrgTable.vue'
  import TrainingCompletionBarChart from '@/components/dashboard/TrainingCompletionBarChart.vue'
  import dashboardApi from '@/api/dashboard'
  import { useAuth } from '@/composables/useAuth'
  import { useApprovalStore } from '@/stores/approval'
  import type {
    DashboardStats,
    DepartmentDistribution,
    TrainingTrend,
    IctStaffCountByOrganization,
    PendingItemsCount,
  } from '@/mock/dashboard'
  import type { ApprovalFlow } from '@/types/approval'
  import type { BackendRole } from '@/types/user'
  import type { DataTableColumns } from 'naive-ui'

  ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend)

  const { backendRoles } = useAuth()

  // 角色 × 面板可見性,對應 2026-04 規格(HR_MANAGER/ORG_MANAGER 共用同一張表)。
  // 實際判斷採 union:使用者任一角色允許該面板,即顯示。
  // stats 卡片細分為 4 個子項以對應規格內各角色的單獨需求。
  // 備註:「總人數」規格未列但保留顯示(per user decision 2026-04-22,不處理)。
  const PANEL_VISIBILITY: Record<BackendRole, Record<string, boolean>> = {
    HR_MANAGER: {
      totalPersonnel: true,
      trainingCompletionRate: true,    // 訓練完成率(整體)
      pendingApprovals: true,          // 待審核事項(stats 卡)
      expiredCertificates: true,       // 證照逾期
      ictStaffByOrg: true,             // 機關資訊人員人數(三類細分)
      trainingCompletionByOrg: true,   // 分機關訓練完成率(前 10 名)
      departmentDistribution: true,    // 部門人員分布
      trainingTrends: true,            // 訓練趨勢
      pendingItemsCount: true,         // 待審核事項(數量)大數字卡
      pendingItems: true,              // 待審核事項(詳細內容)
    },
    ORG_MANAGER: {
      totalPersonnel: true,
      trainingCompletionRate: true,
      pendingApprovals: true,
      expiredCertificates: true,
      ictStaffByOrg: true,
      trainingCompletionByOrg: true,
      departmentDistribution: true,
      trainingTrends: true,
      pendingItemsCount: true,
      pendingItems: true,
    },
    HR_VIEWER: {
      totalPersonnel: true,
      trainingCompletionRate: true,    // 訓練完成率(整體)
      pendingApprovals: false,         // 無待審核事項
      expiredCertificates: true,       // 證照逾期
      ictStaffByOrg: true,
      trainingCompletionByOrg: true,   // 分機關訓練完成率(前 10 名)
      departmentDistribution: true,
      trainingTrends: false,           // 無訓練趨勢
      pendingItemsCount: false,
      pendingItems: false,
    },
    DB_MANAGER: {
      totalPersonnel: true,
      trainingCompletionRate: true,    // 訓練完成率(整體)
      pendingApprovals: true,          // 待審核事項(stats 卡)
      expiredCertificates: false,      // 無證照逾期
      ictStaffByOrg: true,
      trainingCompletionByOrg: true,
      departmentDistribution: true,
      trainingTrends: true,
      pendingItemsCount: true,
      pendingItems: true,
    },
    GENERAL_USER: {
      totalPersonnel: false, trainingCompletionRate: false, pendingApprovals: false, expiredCertificates: false,
      ictStaffByOrg: false, trainingCompletionByOrg: false, departmentDistribution: false,
      trainingTrends: false, pendingItemsCount: false, pendingItems: false,
    },
  }

  // 是否有任一 stats 子項需顯示 → 決定 stats 整個區塊是否渲染
  const STATS_KEYS = ['totalPersonnel', 'trainingCompletionRate', 'pendingApprovals', 'expiredCertificates']

  /**
   * Union 判斷:使用者的任一後端角色允許此面板 → 回傳 true。
   * 等價於後端 `@PreAuthorize("hasAnyRole(...)")` 的集合語意,避免單一角色優先序收斂造成面板遺失。
   */
  function canSee(panel: string): boolean {
    return backendRoles.value.some((role) => PANEL_VISIBILITY[role]?.[panel] ?? false)
  }

  const DASHBOARD_ROLES: BackendRole[] = ['HR_MANAGER', 'ORG_MANAGER', 'HR_VIEWER', 'DB_MANAGER']
  const hasAnyDashboardRole = computed(() =>
    backendRoles.value.some((r) => DASHBOARD_ROLES.includes(r))
  )

  const approvalStore = useApprovalStore()

  const isLoading = ref(true)
  const stats = ref<DashboardStats | null>(null)
  const departmentDistribution = ref<DepartmentDistribution[]>([])
  const trainingTrends = ref<TrainingTrend[]>([])
  const ictStaffByOrg = ref<IctStaffCountByOrganization[]>([])
  const pendingItemsCount = ref<PendingItemsCount | null>(null)

  /**
   * 儀表板「待審核事項(詳細內容)」的資料來源改對齊「待處理工作」頁(approvalStore.allPendingList,per-approver),
   * 確保兩處資料與欄位一致。儀表板只顯示前 10 筆(依 submittedAt 降冪)。
   */
  const dashboardPendingFlows = computed<ApprovalFlow[]>(() => {
    return [...approvalStore.allPendingList]
      .sort((a, b) => {
        const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0
        const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0
        return tb - ta
      })
      .slice(0, 10)
  })

  // 無任何儀表板角色 → 顯示無法檢視儀表板提示(僅 GENERAL_USER)
  const hasNoDashboardAccess = computed(() => !hasAnyDashboardRole.value)

  // stats 卡片區塊顯示(任一子項可見即顯示容器),及動態 cols(4 格內的可見數量)
  const showStats = computed(() => STATS_KEYS.some((k) => canSee(k)))
  const visibleStatsCount = computed(() => STATS_KEYS.filter((k) => canSee(k)).length)

  // ===== 待審核事項表格欄位定義(與「待處理工作」頁 pendingColumns 一致) =====
  // 「查看」按鈕導向 /pending-tasks 頁,由該頁處理詳情 Modal 與審核操作
  const pendingColumns: DataTableColumns<ApprovalFlow> = [
    { title: '申請類型', key: 'requestTypeDescription', width: 140 },
    {
      title: '申請人',
      key: 'applicantName',
      width: 100,
      render: (row) => row.applicantName || '—',
    },
    { title: '機關', key: 'organizationName', width: 180 },
    {
      title: '提交時間',
      key: 'submittedAt',
      width: 160,
      render: (row) => {
        if (!row.submittedAt) return '—'
        return new Date(row.submittedAt).toLocaleString('zh-TW', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      },
    },
    {
      title: '狀態',
      key: 'status',
      width: 100,
      render: (row) => h(StatusTag, { status: row.status, text: row.statusDescription }),
    },
    {
      title: '進度',
      key: 'progress',
      width: 80,
      render: (row) =>
        `${row.steps?.filter((s: any) => s.status === 'APPROVED').length ?? 0}/${row.totalSteps}`,
    },
  ]

  // ===== Chart data =====
  const departmentChartData = computed(() => ({
    labels: departmentDistribution.value.map((d) => d.name),
    datasets: [
      {
        data: departmentDistribution.value.map((d) => d.value),
        backgroundColor: ['#18A0A0', '#52C41A', '#FAAD14', '#FF4D4F', '#722ED1', '#1890FF', '#EB2F96'],
      },
    ],
  }))

  const trainingChartData = computed(() => ({
    labels: trainingTrends.value.map((t) => t.month),
    datasets: [
      { label: '已完成', data: trainingTrends.value.map((t) => t.completed), backgroundColor: '#52C41A' },
      { label: '已報名', data: trainingTrends.value.map((t) => t.enrolled), backgroundColor: '#18A0A0' },
    ],
  }))

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const } },
  }

  // ===== API 呼叫:依角色動態組裝(不該看到的端點不呼叫,避免 403 雜訊) =====
  async function loadDashboard() {
    if (hasNoDashboardAccess.value) {
      isLoading.value = false
      return
    }

    const tasks: Promise<void>[] = []

    if (showStats.value) {
      tasks.push(
        dashboardApi.getStats().then((data) => { stats.value = data }).catch((e) => console.error('getStats failed:', e))
      )
    }
    // trainingCompletionByOrg 的資料由 TrainingCompletionBarChart 元件內部 mount 時自取
    if (canSee('ictStaffByOrg')) {
      tasks.push(
        dashboardApi.getIctStaffByOrganization().then((data) => { ictStaffByOrg.value = data }).catch((e) => console.error('getIctStaffByOrganization failed:', e))
      )
    }
    if (canSee('departmentDistribution')) {
      tasks.push(
        dashboardApi.getDepartmentDistribution().then((data) => { departmentDistribution.value = data }).catch((e) => console.error('getDepartmentDistribution failed:', e))
      )
    }
    if (canSee('trainingTrends')) {
      tasks.push(
        dashboardApi.getTrainingTrends().then((data) => { trainingTrends.value = data }).catch((e) => console.error('getTrainingTrends failed:', e))
      )
    }
    if (canSee('pendingItems')) {
      // 取 approvalStore 的 per-approver 清單(與「待處理工作」頁相同資料來源)
      tasks.push(
        approvalStore.fetchPendingList().catch((e) => console.error('fetchPendingList failed:', e))
      )
    }
    if (canSee('pendingItemsCount')) {
      tasks.push(
        dashboardApi.getPendingItemsCount().then((data) => { pendingItemsCount.value = data }).catch((e) => console.error('getPendingItemsCount failed:', e))
      )
    }

    await Promise.all(tasks)
    isLoading.value = false
  }

  onMounted(loadDashboard)
</script>

<template>
  <div class="role-based-dashboard">
    <!-- 無任何儀表板角色(僅 GENERAL_USER)→ 顯示提示 -->
    <NAlert v-if="hasNoDashboardAccess" type="info" title="儀表板未開放">
      您目前的角色無法檢視儀表板。若需存取權限請聯絡管理員。
    </NAlert>

    <NSpin v-else :show="isLoading">
      <!-- Stats Cards(依規格逐項 v-if,動態 cols) -->
      <NGrid v-if="showStats" :x-gap="16" :y-gap="16" :cols="visibleStatsCount" class="mb-6">
        <NGi v-if="canSee('totalPersonnel')">
          <StatsCard
            title="總人數"
            :value="stats?.totalPersonnel || 0"
            suffix="人"
            :icon="PeopleOutline"
            icon-color="#18A0A0"
            :progress="((stats?.activePersonnel || 0) / (stats?.totalPersonnel || 1)) * 100"
            progress-status="success"
          />
        </NGi>
        <NGi v-if="canSee('trainingCompletionRate')">
          <StatsCard
            title="訓練完成率"
            :value="stats?.trainingCompletionRate || 0"
            suffix="%"
            :icon="SchoolOutline"
            icon-color="#52C41A"
          />
        </NGi>
        <NGi v-if="canSee('pendingApprovals')">
          <StatsCard
            title="待審核事項"
            :value="stats?.pendingApprovals || 0"
            suffix="件"
            :icon="TimeOutline"
            icon-color="#FAAD14"
          />
        </NGi>
        <NGi v-if="canSee('expiredCertificates')">
          <StatsCard
            title="證照逾期"
            :value="stats?.expiredCertificates || 0"
            suffix="張"
            :icon="AlertCircleOutline"
            icon-color="#FF4D4F"
          />
        </NGi>
      </NGrid>

      <!-- 機關資訊人員人數(三類別細分) -->
      <NCard v-if="canSee('ictStaffByOrg')" title="機關資訊人員人數" class="mb-6">
        <IctStaffByOrgTable :rows="ictStaffByOrg" />
      </NCard>

      <!-- 分機關訓練完成率(完成率由低至高前 10 名) -->
      <NCard v-if="canSee('trainingCompletionByOrg')" title="分機關訓練完成率(完成率由低至高前 10 名)" class="mb-6">
        <TrainingCompletionBarChart :sort="'ASC'" :limit="10" />
      </NCard>

      <!-- 部門人員分布 + 訓練趨勢 -->
      <NGrid :x-gap="16" :y-gap="16" :cols="canSee('trainingTrends') ? 2 : 1" class="mb-6">
        <NGi v-if="canSee('departmentDistribution')">
          <NCard title="部門人員分布">
            <div style="height: 300px">
              <Doughnut
                v-if="departmentChartData.labels.length > 0"
                :data="departmentChartData"
                :options="chartOptions"
              />
              <NEmpty v-else description="暫無資料" />
            </div>
          </NCard>
        </NGi>
        <NGi v-if="canSee('trainingTrends')">
          <NCard title="訓練趨勢(近 6 個月)">
            <div style="height: 300px">
              <Bar
                v-if="trainingChartData.labels.length > 0"
                :data="trainingChartData"
                :options="chartOptions"
              />
              <NEmpty v-else description="暫無資料" />
            </div>
          </NCard>
        </NGi>
      </NGrid>

      <!-- 待審核事項(數量)— 突顯大數字 -->
      <NCard v-if="canSee('pendingItemsCount')" class="mb-6">
        <NStatistic label="待審核事項(數量)" tabular-nums>
          <span style="color: #FAAD14; font-size: 2.5rem; font-weight: 600;">
            {{ pendingItemsCount?.count ?? 0 }}
          </span>
          <template #suffix>件</template>
        </NStatistic>
      </NCard>

      <!-- 待審核事項(詳細內容)— 與「待處理工作」頁欄位一致,顯示前 10 筆 -->
      <NCard v-if="canSee('pendingItems')" title="待審核事項(詳細內容)">
        <NDataTable
          :columns="pendingColumns"
          :data="dashboardPendingFlows"
          :row-key="(row: ApprovalFlow) => row.id"
          :bordered="false"
          :single-line="false"
          size="small"
        />
      </NCard>
    </NSpin>
  </div>
</template>
