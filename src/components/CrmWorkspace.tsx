import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileCheck2,
  Kanban,
  LayoutDashboard,
  List,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiRequest, downloadLeadsCsv } from '../lib/api';
import {
  formatDateTime,
  formatFullINR,
  formatINR,
  formatShortDate,
  isOverdue,
  leadStatusLabel,
  verificationStatusLabel,
} from '../shared/formatters';
import type {
  AuditLog,
  CallLog,
  Lead,
  LeadActivity,
  LeadStatus,
  OfferRecord,
  Partner,
  Property,
  PublicProperty,
  ReportsSummary,
  SiteVisit,
  User,
  WhatsAppMessage,
} from '../shared/types';

type CrmTab = 'dashboard' | 'leads' | 'inventory' | 'visits' | 'reports' | 'admin';

interface LeadWorkspaceDetail {
  lead: Lead;
  activities: LeadActivity[];
  calls: CallLog[];
  messages: WhatsAppMessage[];
  visits: SiteVisit[];
  offers: OfferRecord[];
  matchedProperties: PublicProperty[];
}

export function CrmWorkspace({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { user, exitImpersonation } = useAuth();
  const [tab, setTab] = useState<CrmTab>('dashboard');
  const [marketFilter, setMarketFilter] = useState<'all' | 'Uttarakhand' | 'Delhi NCR'>('all');

  const [report, setReport] = useState<ReportsSummary | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [leadViewMode, setLeadViewMode] = useState<'list' | 'kanban'>('list');

  const isInternal = user && user.role !== 'CHANNEL_PARTNER';
  const canSeeLeads = user && ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'SALES_EXECUTIVE'].includes(user.role);
  const canApproveInventory = user && ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS'].includes(user.role);
  const canManageAdmin = user && ['SUPER_ADMIN', 'ADMIN'].includes(user.role);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4500);
  };

  const loadAll = useCallback(async () => {
    if (!isInternal) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tasks: Promise<unknown>[] = [
        apiRequest<ReportsSummary>('/reports/summary', { query: { market: marketFilter } }).then(setReport),
        apiRequest<Property[]>('/properties').then(setProperties),
      ];
      if (canSeeLeads) {
        tasks.push(apiRequest<Lead[]>('/leads').then(setLeads));
        tasks.push(apiRequest<SiteVisit[]>('/visits').then(setVisits));
      } else {
        setLeads([]);
        setVisits([]);
      }
      if (['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(user.role)) {
        tasks.push(apiRequest<User[]>('/users').then(setUsers));
      }
      if (['SUPER_ADMIN', 'ADMIN', 'INVENTORY_OPS', 'TEAM_LEAD'].includes(user.role)) {
        tasks.push(apiRequest<Partner[]>('/partners').then(setPartners));
      }
      if (canManageAdmin) {
        tasks.push(apiRequest<AuditLog[]>('/audit-logs').then(setAuditLogs));
      }
      await Promise.all(tasks);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load CRM workspace data.');
    } finally {
      setLoading(false);
    }
  }, [isInternal, marketFilter, canSeeLeads, canManageAdmin, user?.role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (user?.role === 'INVENTORY_OPS' && (tab === 'leads' || tab === 'visits' || tab === 'admin')) {
      setTab('inventory');
    }
  }, [user?.role, tab]);

  const scopedLeads = useMemo(
    () => (marketFilter === 'all' ? leads : leads.filter((l) => l.market === marketFilter)),
    [leads, marketFilter]
  );

  const scopedProps = useMemo(
    () => (marketFilter === 'all' ? properties : properties.filter((p) => p.market === marketFilter)),
    [properties, marketFilter]
  );

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Operational CRM Sign In</h1>
        <p className="text-sm text-slate-600">
          Unauthenticated access is blocked. Sign in with an internal staff account (Super Admin, Admin, Team Lead, Sales Executive, or Inventory Ops).
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium cursor-pointer"
        >
          Sign In to CRM
        </button>
      </div>
    );
  }

  if (user.role === 'CHANNEL_PARTNER') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-slate-900">Internal CRM Restricted</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Channel Partner accounts cannot access the internal CRM or customer database. Please use the scoped Partner Portal or switch back to an internal role.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium cursor-pointer"
        >
          Switch Account
        </button>
      </div>
    );
  }

  const navTabs: { id: CrmTab; label: string; icon: React.ComponentType<{ className?: string }>; visible: boolean }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, visible: true },
    { id: 'leads', label: 'Leads & Pipeline', icon: Users, visible: Boolean(canSeeLeads) },
    { id: 'inventory', label: 'Inventory & Queue', icon: Building2, visible: true },
    { id: 'visits', label: 'Site Visits', icon: Calendar, visible: Boolean(canSeeLeads) },
    { id: 'reports', label: 'Reports & Spend', icon: BarChart3, visible: true },
    { id: 'admin', label: 'Admin & Audit', icon: Shield, visible: Boolean(canManageAdmin) },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex flex-col">
      {user.impersonatedBy && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              Audited Support View: inspecting <strong>{user.fullName}</strong> ({user.role}) — initiated by {user.impersonatedBy.fullName}.
            </span>
            <button type="button" onClick={() => exitImpersonation()} className="font-semibold underline cursor-pointer">
              Exit Support View
            </button>
          </div>
        </div>
      )}

      <div className="max-w-[1440px] w-full mx-auto flex-1 flex flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-slate-200 p-4 space-y-6">
          <div className="px-2 pt-1">
            <div className="text-xs font-medium text-slate-500">Signed in as</div>
            <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{user.fullName}</div>
            <div className="text-xs text-[#0F4C3A] font-medium mt-0.5">
              {user.role.replace(/_/g, ' ')} · {user.territory}
            </div>
          </div>

          <nav className="space-y-1 flex-1" aria-label="CRM navigation">
            {navTabs
              .filter((t) => t.visible)
              .map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0F4C3A] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
          </nav>

          <div className="pt-4 border-t border-slate-200 px-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Switch Role / Account
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile Horizontal Workspace Tab Bar */}
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 overflow-x-auto flex items-center gap-1.5">
            {navTabs
              .filter((t) => t.visible)
              .map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'bg-[#0F4C3A] text-white' : 'text-slate-600 bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
          </div>

          {/* Context Toolbar */}
          <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">
                Aaroh Estates CRM / {navTabs.find((t) => t.id === tab)?.label}
              </div>
              <h1 className="font-display text-xl font-semibold text-slate-900">
                {navTabs.find((t) => t.id === tab)?.label}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['all', 'Uttarakhand', 'Delhi NCR'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMarketFilter(m)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      marketFilter === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m === 'all' ? 'All Markets' : m}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadAll}
                aria-label="Refresh workspace data"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-6 flex-1">
            {toast && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-2">
                <span>{toast}</span>
                <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                {tab === 'dashboard' && report && (
                  <DashboardTab
                    report={report}
                    leads={scopedLeads}
                    properties={scopedProps}
                    canSeeLeads={Boolean(canSeeLeads)}
                    onSelectLead={(id) => {
                      setSelectedLeadId(id);
                      setTab('leads');
                    }}
                    onGoInventory={() => setTab('inventory')}
                  />
                )}

                {tab === 'leads' && canSeeLeads && (
                  <LeadsTab
                    leads={scopedLeads}
                    viewMode={leadViewMode}
                    setViewMode={setLeadViewMode}
                    selectedLeadId={selectedLeadId}
                    onSelectLead={setSelectedLeadId}
                    users={users}
                    userRole={user.role}
                    onMutated={(msg) => {
                      showToast(msg);
                      loadAll();
                    }}
                  />
                )}

                {tab === 'inventory' && (
                  <InventoryTab
                    properties={scopedProps}
                    canApprove={Boolean(canApproveInventory)}
                    onMutated={(msg) => {
                      showToast(msg);
                      loadAll();
                    }}
                  />
                )}

                {tab === 'visits' && canSeeLeads && (
                  <VisitsTab
                    visits={visits}
                    onMutated={(msg) => {
                      showToast(msg);
                      loadAll();
                    }}
                  />
                )}

                {tab === 'reports' && report && (
                  <ReportsTab
                    report={report}
                    userRole={user.role}
                    onExported={(msg) => {
                      showToast(msg);
                      if (canManageAdmin) loadAll();
                    }}
                  />
                )}

                {tab === 'admin' && canManageAdmin && (
                  <AdminTab
                    partners={partners}
                    users={users}
                    auditLogs={auditLogs}
                    onMutated={(msg) => {
                      showToast(msg);
                      loadAll();
                    }}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== DASHBOARD TAB ==================== */
function DashboardTab({
  report,
  leads,
  properties,
  canSeeLeads,
  onSelectLead,
  onGoInventory,
}: {
  report: ReportsSummary;
  leads: Lead[];
  properties: Property[];
  canSeeLeads: boolean;
  onSelectLead: (id: string) => void;
  onGoInventory: () => void;
}) {
  const overdueLeads = leads.filter(
    (l) => !['won', 'lost', 'disqualified'].includes(l.status) && isOverdue(l.nextFollowupAt)
  );
  const staleProps = properties.filter(
    (p) => p.publicationStatus === 'published' && isOverdue(p.nextVerificationAt)
  );
  const pendingProps = properties.filter((p) => ['submitted', 'under_review'].includes(p.verificationStatus));

  return (
    <div className="space-y-6">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Total Active Leads</div>
          <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {report.kpis.totalLeads}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Qualified: {report.kpis.qualifiedLeads} ({report.kpis.qualifiedRatePct}%)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Overdue Follow-ups</div>
          <div
            className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums mt-1 ${
              report.kpis.overdueFollowups > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {report.kpis.overdueFollowups}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            10-min SLA Met: {report.kpis.slaMetPct}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Published Inventory</div>
          <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {report.kpis.publishedListings}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Pending Review: {report.kpis.pendingVerification} · Stale: {report.kpis.staleListings}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">
            {report.kpis.expectedBrokerage !== null ? 'Realized / Expected Brokerage' : 'Site Visits'}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {report.kpis.expectedBrokerage !== null
              ? formatINR(report.kpis.expectedBrokerage)
              : `${report.kpis.visitsCompleted} / ${report.kpis.visitsScheduled + report.kpis.visitsCompleted}`}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {report.kpis.totalDealValue !== null
              ? `Deal Volume: ${formatINR(report.kpis.totalDealValue)} (${report.kpis.wonDeals} won)`
              : `Completed / Total Visits`}
          </div>
        </div>
      </div>

      {/* Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canSeeLeads && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <h2 className="text-sm font-semibold text-slate-900">Overdue Follow-ups &amp; Escalations</h2>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">{overdueLeads.length} due</span>
            </div>
            {overdueLeads.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">All open leads are within follow-up schedule.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {overdueLeads.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onSelectLead(l.id)}
                    className="w-full text-left px-5 py-3.5 hover:bg-slate-50 flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {l.contactName} <span className="font-mono text-xs text-slate-500">· {l.leadNumber}</span>
                      </div>
                      <div className="text-xs text-slate-600 truncate mt-0.5">{l.nextAction}</div>
                      <div className="text-xs text-red-700 mt-0.5 font-mono tabular-nums">
                        Due {formatDateTime(l.nextFollowupAt)} · Owner: {l.assignedUserName}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[#0F4C3A] shrink-0">Open</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#0F4C3A]" />
              <h2 className="text-sm font-semibold text-slate-900">Verification &amp; 14-Day Freshness Queue</h2>
            </div>
            <button
              type="button"
              onClick={onGoInventory}
              className="text-xs font-medium text-[#0F4C3A] hover:underline cursor-pointer"
            >
              Manage Queue
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingProps.map((p) => (
              <div key={p.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">{p.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{p.propertyCode}</span> · {p.city} · Partner: {p.partnerDisplayName || 'Internal'}
                  </div>
                </div>
                <span className="text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">Pending Approval</span>
              </div>
            ))}
            {staleProps.map((p) => (
              <div key={p.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">{p.title}</div>
                  <div className="text-xs text-red-700 mt-0.5 font-mono tabular-nums">
                    Freshness expired {formatShortDate(p.nextVerificationAt)} · {p.propertyCode}
                  </div>
                </div>
                <span className="text-xs font-medium text-red-700 whitespace-nowrap shrink-0">Stale (&gt;14d)</span>
              </div>
            ))}
            {pendingProps.length === 0 && staleProps.length === 0 && (
              <div className="p-6 text-sm text-slate-500">Verification queue clear and all published listings are fresh.</div>
            )}
          </div>
        </section>
      </div>

      {/* Funnel Distribution */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Sales Pipeline Funnel</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {report.funnel.map((f) => (
            <div key={f.stage} className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <div className="text-xs text-slate-500 truncate">{f.label}</div>
              <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">{f.count}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ==================== LEADS & PIPELINE TAB ==================== */
function LeadsTab({
  leads,
  viewMode,
  setViewMode,
  selectedLeadId,
  onSelectLead,
  users,
  userRole,
  onMutated,
}: {
  leads: Lead[];
  viewMode: 'list' | 'kanban';
  setViewMode: (m: 'list' | 'kanban') => void;
  selectedLeadId: string | null;
  onSelectLead: (id: string | null) => void;
  users: User[];
  userRole: string;
  onMutated: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (search.trim()) {
        const needle = search.trim().toLowerCase();
        return (
          l.contactName.toLowerCase().includes(needle) ||
          l.leadNumber.toLowerCase().includes(needle) ||
          l.contactMobile.includes(needle) ||
          (l.propertyTitle || '').toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [leads, search, statusFilter]);

  const kanbanCols: { id: string; label: string; statuses: LeadStatus[] }[] = [
    { id: 'new', label: 'New / Assigned', statuses: ['new', 'assigned', 'attempting_contact'] },
    { id: 'connected', label: 'Connected', statuses: ['connected', 'nurture'] },
    { id: 'qualified', label: 'Qualified', statuses: ['qualified'] },
    { id: 'visit', label: 'Visit Scheduled', statuses: ['visit_scheduled'] },
    { id: 'negotiation', label: 'Negotiation', statuses: ['negotiation'] },
    { id: 'closed', label: 'Won / Lost', statuses: ['won', 'lost', 'disqualified'] },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead #, name, phone, property…"
            className="flex-1 min-w-[200px] min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="all">All Stages</option>
            {['new', 'assigned', 'attempting_contact', 'connected', 'qualified', 'visit_scheduled', 'negotiation', 'won', 'lost', 'nurture'].map(
              (s) => (
                <option key={s} value={s}>
                  {leadStatusLabel(s)}
                </option>
              )
            )}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span>Pipeline</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No leads match your current filter.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-medium">Lead &amp; Contact</th>
                    <th className="py-3 px-4 font-medium">Interest &amp; Market</th>
                    <th className="py-3 px-4 font-medium">Stage &amp; Score</th>
                    <th className="py-3 px-4 font-medium">Owner &amp; Next Action</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((l) => {
                    const overdue = !['won', 'lost', 'disqualified'].includes(l.status) && isOverdue(l.nextFollowupAt);
                    return (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-medium text-slate-900">{l.contactName}</div>
                          <div className="font-mono text-xs text-slate-500 mt-0.5 tabular-nums">
                            {l.leadNumber} · {l.contactMobile}
                          </div>
                          {l.possibleDuplicateOf && (
                            <div className="text-xs text-amber-700 font-medium mt-1">
                              Possible duplicate of {l.possibleDuplicateOf} (review needed)
                            </div>
                          )}
                          {l.contactDoNotContact && (
                            <div className="text-xs text-red-700 font-medium mt-1">DNC / Consent Withdrawn</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <div className="text-xs font-medium text-slate-900">{l.propertyTitle || `${l.category} · ${l.market}`}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {l.market} · {l.source.replace(/_/g, ' ')}
                            {l.budgetMax ? ` · Up to ${formatINR(l.budgetMax)}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <div className="text-xs font-semibold text-[#0F4C3A]">{leadStatusLabel(l.status)}</div>
                          <div className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">Score: {l.score}/100</div>
                        </td>
                        <td className="py-3.5 px-4 align-top max-w-xs">
                          <div className="text-xs font-medium text-slate-900">{l.assignedUserName}</div>
                          <div className="text-xs text-slate-600 truncate mt-0.5">{l.nextAction}</div>
                          <div className={`font-mono text-xs tabular-nums mt-0.5 ${overdue ? 'text-red-700 font-medium' : 'text-slate-500'}`}>
                            {overdue ? 'Overdue: ' : 'Due: '}
                            {formatDateTime(l.nextFollowupAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-right">
                          <button
                            type="button"
                            onClick={() => onSelectLead(l.id)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                          >
                            Open Workspace
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {kanbanCols.map((col) => {
            const colLeads = filtered.filter((l) => col.statuses.includes(l.status));
            return (
              <div
                key={col.id}
                className="w-72 shrink-0 bg-slate-100/80 border border-slate-200 rounded-xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-900">{col.label}</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">{colLeads.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colLeads.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectLead(l.id)}
                      className="w-full text-left bg-white border border-slate-200 rounded-lg p-3.5 hover:border-[#0F4C3A] transition-colors space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500">{l.leadNumber}</span>
                        <span className="font-mono text-slate-700 tabular-nums">{l.score} pts</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900">{l.contactName}</div>
                      <div className="text-xs text-slate-600 line-clamp-1">{l.propertyTitle || l.category}</div>
                      <div className="text-xs text-slate-500 pt-1 border-t border-slate-100 flex items-center justify-between">
                        <span>{l.assignedUserName.split(' ')[0]}</span>
                        <span>{l.market}</span>
                      </div>
                    </button>
                  ))}
                  {colLeads.length === 0 && (
                    <div className="text-xs text-slate-400 text-center py-6">No leads</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedLeadId && (
        <LeadDetailDrawer
          leadId={selectedLeadId}
          users={users}
          userRole={userRole}
          onClose={() => onSelectLead(null)}
          onMutated={onMutated}
        />
      )}
    </div>
  );
}

/* ==================== LEAD DETAIL WORKSPACE DRAWER ==================== */
function LeadDetailDrawer({
  leadId,
  users,
  userRole,
  onClose,
  onMutated,
}: {
  leadId: string;
  users: User[];
  userRole: string;
  onClose: () => void;
  onMutated: (msg: string) => void;
}) {
  const [detail, setDetail] = useState<LeadWorkspaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'qualify' | 'comm' | 'visits' | 'match'>('qualify');

  // Form states
  const [status, setStatus] = useState<LeadStatus>('assigned');
  const [disposition, setDisposition] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [timeline, setTimeline] = useState('1-3 Months');
  const [purpose, setPurpose] = useState('End Use');
  const [fundingReadiness, setFundingReadiness] = useState('Undisclosed');
  const [lostReason, setLostReason] = useState('');
  const [scoreOverride, setScoreOverride] = useState('');
  const [scoreOverrideNote, setScoreOverrideNote] = useState('');

  const [reassignUserId, setReassignUserId] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  const [callDisposition, setCallDisposition] = useState('Connected');
  const [callDuration, setCallDuration] = useState('180');
  const [callNotes, setCallNotes] = useState('');

  const [waTemplate, setWaTemplate] = useState('callback_followup_v1');
  const [waBody, setWaBody] = useState('Namaste, following up on your property enquiry with Aaroh Estates. Would you like to schedule a site visit this week?');

  const [visitDate, setVisitDate] = useState('');
  const [visitMeetingPoint, setVisitMeetingPoint] = useState('');

  const [dealValue, setDealValue] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await apiRequest<LeadWorkspaceDetail>(`/leads/${leadId}/workspace`);
      setDetail(res);
      setStatus(res.lead.status);
      setDisposition(res.lead.disposition);
      setNextAction(res.lead.nextAction);
      setTimeline(res.lead.timeline);
      setPurpose(res.lead.purpose);
      setFundingReadiness(res.lead.fundingReadiness || 'Undisclosed');
      setLostReason(res.lead.lostReason || '');
      setReassignUserId(res.lead.assignedUserId);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to load lead workspace.');
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const canManage = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userRole);

  const handleSaveQualification = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}`, {
        method: 'PATCH',
        body: {
          status,
          disposition,
          nextAction,
          timeline,
          purpose,
          fundingReadiness,
          lostReason: status === 'lost' ? lostReason : undefined,
          scoreOverride: scoreOverride !== '' ? Number(scoreOverride) : undefined,
          scoreOverrideNote: scoreOverride !== '' ? scoreOverrideNote || 'Manager override' : undefined,
        },
      });
      setScoreOverride('');
      setScoreOverrideNote('');
      onMutated('Lead qualification and stage updated.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}/assign`, {
        method: 'POST',
        body: { assignedUserId: reassignUserId, reason: reassignReason },
      });
      setReassignReason('');
      onMutated('Lead reassigned and logged to audit trail.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Reassignment failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogCall = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}/calls`, {
        method: 'POST',
        body: {
          direction: 'outbound',
          durationSeconds: Number(callDuration) || 60,
          disposition: callDisposition,
          notes: callNotes,
        },
      });
      setCallNotes('');
      onMutated('Call logged to activity timeline (recording OFF per policy).');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Call log failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}/messages`, {
        method: 'POST',
        body: { templateName: waTemplate, body: waBody },
      });
      onMutated('Approved WhatsApp template dispatched and logged.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Message blocked.');
    } finally {
      setSaving(false);
    }
  };

  const handleWithdrawConsent = async () => {
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}/consent-withdraw`, { method: 'POST' });
      onMutated('DPDP Consent Withdrawal recorded. Outbound calling & WhatsApp are now blocked.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not update consent.');
    } finally {
      setSaving(false);
    }
  };

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}/visits`, {
        method: 'POST',
        body: { scheduledAt: visitDate, meetingPoint: visitMeetingPoint },
      });
      setVisitDate('');
      setVisitMeetingPoint('');
      onMutated('Site visit scheduled and linked to lead timeline.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not schedule visit.');
    } finally {
      setSaving(false);
    }
  };

  const handleCloseWon = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await apiRequest(`/leads/${leadId}/deals`, {
        method: 'POST',
        body: { dealValue: Number(dealValue) },
      });
      setDealValue('');
      onMutated('Deal booked as Closed Won with brokerage calculations.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not book deal.');
    } finally {
      setSaving(false);
    }
  };

  const handleShareProperty = async (propertyId: string) => {
    try {
      await apiRequest(`/leads/${leadId}/share-property`, {
        method: 'POST',
        body: { propertyId },
      });
      onMutated('Property dossier share recorded on lead timeline.');
      loadDetail();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Share failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
      <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-10 bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-xs text-slate-500">
              {detail?.lead.leadNumber || 'Loading…'} · {detail?.lead.market} · Score {detail?.lead.score ?? '—'}/100
            </div>
            <h2 className="font-display text-xl font-semibold text-slate-900 truncate">
              {detail?.lead.contactName || 'Lead Workspace'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead workspace"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 flex-1">
          {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{err}</div>}

          {loading || !detail ? (
            <div className="h-64 rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <>
              {/* Contact & Consent Strip */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="font-mono text-slate-900 font-medium">
                    {detail.lead.contactMobile} {detail.lead.contactEmail ? `· ${detail.lead.contactEmail}` : ''}
                  </div>
                  <div className="text-slate-600">
                    Consent: <span className="font-mono">{detail.lead.consentNoticeVersion}</span> · Channels:{' '}
                    {detail.lead.contactDoNotContact
                      ? 'WITHDRAWN (DNC Active)'
                      : detail.lead.consentChannels.join(', ') || 'None'}
                  </div>
                </div>
                {!detail.lead.contactDoNotContact && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleWithdrawConsent}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 font-medium cursor-pointer"
                  >
                    Record DPDP Opt-Out (DNC)
                  </button>
                )}
              </div>

              {detail.lead.possibleDuplicateOf && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Duplicate review flagged: shares normalized mobile with <strong>{detail.lead.possibleDuplicateOf}</strong>. Distinct contacts are never auto-merged.
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/leads/${leadId}`, { method: 'PATCH', body: { clearDuplicateFlag: true } });
                      onMutated('Duplicate flag reviewed and cleared.');
                      loadDetail();
                    }}
                    className="font-semibold underline cursor-pointer"
                  >
                    Mark Reviewed
                  </button>
                </div>
              )}

              {/* Sub-navigation */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                {[
                  { id: 'qualify', label: 'Qualification & Stage' },
                  { id: 'comm', label: 'Call & WhatsApp' },
                  { id: 'visits', label: 'Visits & Deal' },
                  { id: 'match', label: 'Match & Timeline' },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSubTab(st.id as typeof subTab)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      subTab === st.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {subTab === 'qualify' && (
                <div className="space-y-6">
                  <form onSubmit={handleSaveQualification} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Lead Stage</label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as LeadStatus)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          {['new', 'assigned', 'attempting_contact', 'connected', 'qualified', 'nurture', 'disqualified', 'visit_scheduled', 'negotiation', 'won', 'lost'].map(
                            (s) => (
                              <option key={s} value={s}>
                                {leadStatusLabel(s)}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Timeline</label>
                        <select
                          value={timeline}
                          onChange={(e) => setTimeline(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="Immediate (0-30 days)">Immediate (0-30 days)</option>
                          <option value="1-3 Months">1-3 Months</option>
                          <option value="3-6 Months">3-6 Months</option>
                          <option value="6+ Months">6+ Months</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Purpose</label>
                        <select
                          value={purpose}
                          onChange={(e) => setPurpose(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="End Use">End Use</option>
                          <option value="Investment">Investment</option>
                          <option value="Holiday Home">Holiday Home</option>
                          <option value="Commercial Operations">Commercial Operations</option>
                          <option value="Undisclosed">Undisclosed</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Funding Readiness</label>
                        <select
                          value={fundingReadiness}
                          onChange={(e) => setFundingReadiness(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="Self-Funded">Self-Funded</option>
                          <option value="Loan Pre-Approved">Loan Pre-Approved</option>
                          <option value="Loan Needed">Loan Needed</option>
                          <option value="Undisclosed">Undisclosed</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Disposition Summary</label>
                      <input
                        type="text"
                        value={disposition}
                        onChange={(e) => setDisposition(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Mandatory Next Action *</label>
                      <input
                        type="text"
                        required={!['won', 'lost', 'disqualified'].includes(status)}
                        value={nextAction}
                        onChange={(e) => setNextAction(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>

                    {status === 'lost' && (
                      <div>
                        <label className="block text-xs font-medium text-red-700 mb-1">Lost Reason (Mandatory) *</label>
                        <input
                          type="text"
                          required
                          value={lostReason}
                          onChange={(e) => setLostReason(e.target.value)}
                          placeholder="e.g. Price mismatch / Bought competing project"
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-red-300 text-sm"
                        />
                      </div>
                    )}

                    {canManage && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Manager Score Override (0–100)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={scoreOverride}
                            onChange={(e) => setScoreOverride(e.target.value)}
                            placeholder={`Current: ${detail.lead.score}`}
                            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Override Audit Note</label>
                          <input
                            type="text"
                            value={scoreOverrideNote}
                            onChange={(e) => setScoreOverrideNote(e.target.value)}
                            placeholder="Reason for manual score change"
                            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium cursor-pointer"
                    >
                      {saving ? 'Saving…' : 'Save Lead Update'}
                    </button>
                  </form>

                  {canManage && users.length > 0 && (
                    <form onSubmit={handleReassign} className="pt-5 border-t border-slate-200 space-y-3">
                      <h3 className="text-sm font-semibold text-slate-900">Audited Owner Reassignment</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <select
                          value={reassignUserId}
                          onChange={(e) => setReassignUserId(e.target.value)}
                          className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          {users
                            .filter((u) => ['SALES_EXECUTIVE', 'TEAM_LEAD', 'ADMIN'].includes(u.role))
                            .map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.fullName} ({u.territory})
                              </option>
                            ))}
                        </select>
                        <input
                          type="text"
                          required
                          value={reassignReason}
                          onChange={(e) => setReassignReason(e.target.value)}
                          placeholder="Reason for reassignment (audited)"
                          className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={saving}
                        className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        Reassign Lead
                      </button>
                    </form>
                  )}
                </div>
              )}

              {subTab === 'comm' && (
                <div className="space-y-6">
                  {/* Click-to-call logger */}
                  <form onSubmit={handleLogCall} className="space-y-3 border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <PhoneCall className="w-4 h-4 text-[#0F4C3A]" />
                        <span>Click-to-Call Log</span>
                      </div>
                      <span className="font-mono text-xs text-slate-500">Recording: OFF (Policy)</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={callDisposition}
                        onChange={(e) => setCallDisposition(e.target.value)}
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value="Connected">Connected</option>
                        <option value="Callback Requested">Callback Requested</option>
                        <option value="No Answer">No Answer</option>
                        <option value="Busy">Busy</option>
                        <option value="Not Interested">Not Interested</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={callDuration}
                        onChange={(e) => setCallDuration(e.target.value)}
                        placeholder="Duration (sec)"
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                      />
                    </div>
                    <input
                      type="text"
                      value={callNotes}
                      onChange={(e) => setCallNotes(e.target.value)}
                      placeholder="Call outcome notes…"
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer"
                    >
                      Log Call Outcome
                    </button>
                  </form>

                  {/* WhatsApp Business Template Sender */}
                  <form onSubmit={handleSendWhatsApp} className="space-y-3 border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <MessageSquare className="w-4 h-4 text-[#0F4C3A]" />
                        <span>WhatsApp Business Inbox (Approved Templates)</span>
                      </div>
                      <span className={`text-xs font-medium ${detail.lead.contactDoNotContact ? 'text-red-700' : 'text-emerald-700'}`}>
                        {detail.lead.contactDoNotContact ? 'Opted Out (Blocked)' : 'Opt-In Verified'}
                      </span>
                    </div>
                    <select
                      value={waTemplate}
                      onChange={(e) => setWaTemplate(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                    >
                      <option value="callback_followup_v1">callback_followup_v1</option>
                      <option value="site_visit_confirmation_v1">site_visit_confirmation_v1</option>
                      <option value="property_dossier_share_v1">property_dossier_share_v1</option>
                    </select>
                    <textarea
                      rows={3}
                      value={waBody}
                      onChange={(e) => setWaBody(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer"
                    >
                      Send WhatsApp Template
                    </button>
                  </form>

                  {/* Recent Messages & Calls */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-700">Recent Messages ({detail.messages.length})</h3>
                    {detail.messages.map((m) => (
                      <div key={m.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex justify-between text-slate-500">
                          <span className="font-mono">{m.templateName}</span>
                          <span>{m.status} · {formatDateTime(m.sentAt)}</span>
                        </div>
                        <p className="text-slate-800">{m.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {subTab === 'visits' && (
                <div className="space-y-6">
                  <form onSubmit={handleScheduleVisit} className="space-y-3 border border-slate-200 rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-slate-900">Schedule Site Visit</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="datetime-local"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={visitMeetingPoint}
                        onChange={(e) => setVisitMeetingPoint(e.target.value)}
                        placeholder="Meeting point (e.g. Site Gate)"
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer"
                    >
                      Schedule Site Visit
                    </button>
                  </form>

                  {canManage && (
                    <form onSubmit={handleCloseWon} className="space-y-3 border border-slate-200 rounded-xl p-4">
                      <h3 className="text-sm font-semibold text-slate-900">Book Deal (Closed Won — Admin / Team Lead)</h3>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="number"
                          required
                          min={100000}
                          value={dealValue}
                          onChange={(e) => setDealValue(e.target.value)}
                          placeholder="Final Deal Value in INR (e.g. 35500000)"
                          className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                        />
                        <button
                          type="submit"
                          disabled={saving}
                          className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                        >
                          Book Won Deal
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-700">Linked Visits ({detail.visits.length})</h3>
                    {detail.visits.map((v) => (
                      <div key={v.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="font-semibold text-slate-900">{v.propertyTitle}</div>
                        <div className="text-slate-600">
                          {formatDateTime(v.scheduledAt)} · {v.meetingPoint} · Status: <strong>{v.status}</strong>
                        </div>
                        {v.outcome && <div className="text-emerald-800">Outcome: {v.outcome}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {subTab === 'match' && (
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Matching Verified Inventory ({detail.lead.market})
                    </h3>
                    {detail.matchedProperties.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">{p.title}</div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            {p.propertyCode} · {formatINR(p.priceAmount, p.priceOnRequest)} · {p.city}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleShareProperty(p.id)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Log Share
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-900">Unified Activity Timeline</h3>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                      {detail.activities.map((a) => (
                        <div key={a.id} className="p-3.5 text-xs space-y-1">
                          <div className="flex justify-between text-slate-500">
                            <span className="font-medium text-slate-700">{a.actorName}</span>
                            <span className="font-mono tabular-nums">{formatDateTime(a.occurredAt)}</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{a.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== INVENTORY & VERIFICATION QUEUE TAB ==================== */
function InventoryTab({
  properties,
  canApprove,
  onMutated,
}: {
  properties: Property[];
  canApprove: boolean;
  onMutated: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'published' | 'stale'>('all');
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const list = useMemo(() => {
    if (filter === 'pending') return properties.filter((p) => ['submitted', 'under_review', 'changes_requested'].includes(p.verificationStatus));
    if (filter === 'published') return properties.filter((p) => p.publicationStatus === 'published');
    if (filter === 'stale') return properties.filter((p) => p.publicationStatus === 'published' && isOverdue(p.nextVerificationAt));
    return properties;
  }, [properties, filter]);

  const handleReview = async (propId: string, decision: 'approved' | 'changes_requested' | 'rejected') => {
    setErr(null);
    setBusyId(propId);
    try {
      await apiRequest(`/properties/${propId}/review`, {
        method: 'POST',
        body: {
          decision,
          reason:
            reviewReason.trim() ||
            (decision === 'approved' ? 'Documentation, authorization, and RERA fields verified.' : ''),
          publishNow: decision === 'approved',
        },
      });
      setReviewingId(null);
      setReviewReason('');
      onMutated(
        decision === 'approved'
          ? 'Listing verified and published to public website.'
          : `Listing marked ${decision.replace('_', ' ')} with recorded reason.`
      );
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Review action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusPatch = async (propId: string, body: Record<string, unknown>, msg: string) => {
    setErr(null);
    setBusyId(propId);
    try {
      await apiRequest(`/properties/${propId}/status`, { method: 'PATCH', body });
      onMutated(msg);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {[
            { id: 'all', label: `All (${properties.length})` },
            {
              id: 'pending',
              label: `Review Queue (${properties.filter((p) => ['submitted', 'under_review', 'changes_requested'].includes(p.verificationStatus)).length})`,
            },
            {
              id: 'published',
              label: `Published (${properties.filter((p) => p.publicationStatus === 'published').length})`,
            },
            {
              id: 'stale',
              label: `Stale >14d (${properties.filter((p) => p.publicationStatus === 'published' && isOverdue(p.nextVerificationAt)).length})`,
            },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as typeof filter)}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                filter === f.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{err}</div>}

      <div className="space-y-3">
        {list.map((p) => {
          const stale = p.publicationStatus === 'published' && isOverdue(p.nextVerificationAt);
          return (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono text-slate-800">{p.propertyCode}</span>
                    <span>·</span>
                    <span>{p.market} / {p.city}</span>
                    <span>·</span>
                    <span>{p.sourceType.replace('_', ' ')}{p.partnerDisplayName ? ` (${p.partnerDisplayName})` : ''}</span>
                    <span>·</span>
                    <span
                      className={`font-medium ${
                        p.verificationStatus === 'approved'
                          ? 'text-emerald-700'
                          : p.verificationStatus === 'submitted'
                            ? 'text-amber-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {verificationStatusLabel(p.verificationStatus)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">{p.title}</h3>
                  <div className="text-xs text-slate-600 font-mono tabular-nums">
                    {formatINR(p.priceAmount, p.priceOnRequest)} · {p.areaValue} {p.areaUnit} · Pub: {p.publicationStatus} · Avail: {p.availabilityStatus}
                  </div>
                  <div className="text-xs text-slate-500">
                    Owner: {p.ownerName} · Commission: {p.commissionTerms} · Next Re-check:{' '}
                    <span className={`font-mono ${stale ? 'text-red-700 font-semibold' : ''}`}>
                      {formatShortDate(p.nextVerificationAt)}
                    </span>
                  </div>
                  {p.duplicateFlagOf && (
                    <div className="text-xs text-amber-700 font-medium">
                      Duplicate Check Flag: Similar to {p.duplicateFlagOf} — human verification required.
                    </div>
                  )}
                </div>

                {canApprove && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {p.verificationStatus !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleReview(p.id, 'approved')}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        Approve &amp; Publish
                      </button>
                    )}

                    {p.verificationStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => setReviewingId(reviewingId === p.id ? null : p.id)}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        Request Changes / Reject
                      </button>
                    )}

                    {p.publicationStatus === 'published' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            handleStatusPatch(p.id, { reconfirmFreshness: true }, `${p.propertyCode} re-verified for 14 days.`)
                          }
                          className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          Re-confirm Freshness
                        </button>
                        <select
                          aria-label={`Availability for ${p.propertyCode}`}
                          value={p.availabilityStatus}
                          onChange={(e) =>
                            handleStatusPatch(
                              p.id,
                              { availabilityStatus: e.target.value },
                              `${p.propertyCode} availability updated to ${e.target.value}.`
                            )
                          }
                          className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          <option value="available">Available</option>
                          <option value="under_offer">Under Offer</option>
                          <option value="sold">Sold</option>
                          <option value="leased">Leased</option>
                          <option value="unavailable">Unavailable</option>
                        </select>
                      </>
                    )}
                  </div>
                )}
              </div>

              {reviewingId === p.id && canApprove && (
                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={reviewReason}
                    onChange={(e) => setReviewReason(e.target.value)}
                    placeholder="Enter mandatory review note / rejection reason…"
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => handleReview(p.id, 'changes_requested')}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => handleReview(p.id, 'rejected')}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-red-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    Reject Listing
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== SITE VISITS TAB ==================== */
function VisitsTab({
  visits,
  onMutated,
}: {
  visits: SiteVisit[];
  onMutated: (msg: string) => void;
}) {
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState('');
  const [feedback, setFeedback] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const updateVisit = async (id: string, status: string, outcomeText?: string, feedbackText?: string) => {
    setErr(null);
    try {
      await apiRequest(`/visits/${id}`, {
        method: 'PATCH',
        body: { status, outcome: outcomeText, feedback: feedbackText },
      });
      setCompletingId(null);
      setOutcome('');
      setFeedback('');
      onMutated(`Site visit marked ${status}.`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to update site visit.');
    }
  };

  return (
    <div className="space-y-4">
      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{err}</div>}
      {visits.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No site visits scheduled yet. Schedule a visit from any lead workspace.
        </div>
      ) : (
        <div className="space-y-3">
          {visits.map((v) => (
            <div key={v.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {formatDateTime(v.scheduledAt)} · Status: <strong className="text-slate-900">{v.status}</strong>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">{v.propertyTitle}</h3>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Buyer: {v.buyerName} · Executive: {v.assignedUserName} · Meeting Point: {v.meetingPoint}
                  </div>
                  {v.outcome && <div className="text-xs text-emerald-800 mt-1">Outcome: {v.outcome}</div>}
                </div>

                {v.status !== 'completed' && v.status !== 'cancelled' && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {v.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => updateVisit(v.id, 'confirmed')}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                      >
                        Confirm
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCompletingId(completingId === v.id ? null : v.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer"
                    >
                      Record Outcome
                    </button>
                    <button
                      type="button"
                      onClick={() => updateVisit(v.id, 'no_show', 'Buyer did not arrive')}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 cursor-pointer"
                    >
                      No-Show
                    </button>
                  </div>
                )}
              </div>

              {completingId === v.id && (
                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    placeholder="Mandatory visit outcome (e.g. Shortlisted / Price concern)"
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Buyer feedback / objections"
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => updateVisit(v.id, 'completed', outcome, feedback)}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    Mark Completed
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==================== REPORTS & MARKETING GUARDRAILS TAB ==================== */
function ReportsTab({
  report,
  userRole,
  onExported,
}: {
  report: ReportsSummary;
  userRole: string;
  onExported: (msg: string) => void;
}) {
  const [unmaskPii, setUnmaskPii] = useState(false);
  const [exportErr, setExportErr] = useState<string | null>(null);

  const totalBudget = report.campaigns.reduce((s, c) => s + c.monthlyBudget, 0);
  const totalSpent = report.campaigns.reduce((s, c) => s + c.spentToDate, 0);
  const canExport = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userRole);

  const handleExport = async () => {
    setExportErr(null);
    try {
      const csv = await downloadLeadsCsv(userRole === 'SUPER_ADMIN' && unmaskPii);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aaroh-estates-leads.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onExported(`Leads CSV exported (${userRole === 'SUPER_ADMIN' && unmaskPii ? 'unmasked PII' : 'PII masked'}) and recorded in audit logs.`);
    } catch (e) {
      setExportErr(e instanceof ApiError ? e.message : 'Export failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* CSV Export Control */}
      {canExport && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Permission-Gated Leads Export (CSV)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Phone and email are masked by default in broad exports. Every export writes an immutable audit log entry.
            </p>
            {exportErr && <p className="text-xs text-red-700 mt-1">{exportErr}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {userRole === 'SUPER_ADMIN' && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unmaskPii}
                  onChange={(e) => setUnmaskPii(e.target.checked)}
                  className="w-4 h-4 accent-[#0F4C3A]"
                />
                <span>Include unmasked PII (Super Admin)</span>
              </label>
            )}
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Export Leads CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* Marketing Budget Guardrail (Below ₹50,000/month per PRD Section 22) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Monthly Marketing Budget Guardrail</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict monthly paid media ceiling: {formatFullINR(report.monthlyMarketingCeiling)} (evaluated on qualified leads &amp; visits, not raw CPL)
            </p>
          </div>
          <div className="font-mono text-xs tabular-nums text-emerald-800 font-medium">
            Planned: {formatFullINR(totalBudget)} · Spent: {formatFullINR(totalSpent)}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Campaign / Spend Head</th>
                <th className="py-3 px-4 font-medium">Platform</th>
                <th className="py-3 px-4 font-medium text-right">Monthly Cap</th>
                <th className="py-3 px-4 font-medium text-right">Spent</th>
                <th className="py-3 px-4 font-medium text-right">Qualified Leads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-medium text-slate-900 text-xs">{c.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{c.platform}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatFullINR(c.monthlyBudget)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatFullINR(c.spentToDate)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    {c.qualifiedCount} / {c.leadsCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Agent Productivity Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Team Productivity &amp; SLA Adherence</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Advisor</th>
                <th className="py-3 px-4 font-medium">Territory</th>
                <th className="py-3 px-4 font-medium text-right">Assigned</th>
                <th className="py-3 px-4 font-medium text-right">Qualified</th>
                <th className="py-3 px-4 font-medium text-right">Visits Done</th>
                <th className="py-3 px-4 font-medium text-right">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.agents.map((a) => (
                <tr key={a.userId}>
                  <td className="py-3 px-4 font-medium text-slate-900 text-xs">{a.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{a.territory}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{a.assignedLeads}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{a.qualifiedLeads}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{a.visitsCompleted}</td>
                  <td className={`py-3 px-4 text-right font-mono text-xs tabular-nums ${a.overdueTasks > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}`}>
                    {a.overdueTasks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ==================== ADMIN, PARTNERS & AUDIT LOGS TAB ==================== */
function AdminTab({
  partners,
  users,
  auditLogs,
  onMutated,
}: {
  partners: Partner[];
  users: User[];
  auditLogs: AuditLog[];
  onMutated: (msg: string) => void;
}) {
  const handlePartnerStatus = async (id: string, status: 'approved' | 'suspended') => {
    await apiRequest(`/partners/${id}/status`, { method: 'PATCH', body: { status } });
    onMutated(
      status === 'suspended'
        ? 'Partner suspended (login and edits disabled; published listings retained pending admin review).'
        : 'Channel partner approved and agreement marked signed.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Partner Directory */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Channel Partner Directory &amp; Approvals</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve new partner applications or suspend accounts. Suspending immediately revokes partner login while retaining live inventory pending admin decision.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Partner Entity</th>
                <th className="py-3 px-4 font-medium">RERA &amp; Cities</th>
                <th className="py-3 px-4 font-medium">Rate</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partners.map((p) => (
                <tr key={p.id}>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900 text-xs">{p.displayName}</div>
                    <div className="text-xs text-slate-500">
                      {p.primaryContact} · {p.email}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div className="font-mono text-slate-800">{p.reraRegistrationNo}</div>
                    <div className="text-slate-500">{p.serviceCities.join(', ')}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums">{p.commissionRatePct}%</td>
                  <td className="py-3.5 px-4 text-xs font-medium">
                    <span
                      className={
                        p.status === 'approved'
                          ? 'text-emerald-700'
                          : p.status === 'suspended'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }
                    >
                      {p.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {p.status !== 'approved' ? (
                      <button
                        type="button"
                        onClick={() => handlePartnerStatus(p.id, 'approved')}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0F4C3A] text-white text-xs font-medium cursor-pointer"
                      >
                        Approve
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePartnerStatus(p.id, 'suspended')}
                        className="min-h-[36px] px-3 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Users & Roles */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#0F4C3A]" />
          <h2 className="text-sm font-semibold text-slate-900">Users &amp; Server-Enforced RBAC</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Territory</th>
                <th className="py-3 px-4 font-medium">MFA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-slate-900">{u.fullName}</div>
                    <div className="text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-800">{u.role}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{u.territory}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{u.mfaEnabled ? 'Required' : 'Standard'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0F4C3A]" />
          <h2 className="text-sm font-semibold text-slate-900">Immutable Security &amp; Operations Audit Log</h2>
        </div>
        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-mono text-slate-800 font-medium">
                  {log.action} <span className="text-slate-400">· {log.entityType}/{log.entityId}</span>
                </div>
                <div className="text-slate-600">{log.summary}</div>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-slate-700 font-medium">
                  {log.actorName} ({log.actorRole})
                </div>
                <div className="font-mono text-slate-500 tabular-nums">{formatDateTime(log.occurredAt)}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
