"use client";

import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import {
  Boxes,
  PlusCircle,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Wrench,
} from "lucide-react";
import {
  Asset,
  AssetMetricsData as MetricsType,
  AssetRepairTicket,
  RepairMetrics,
  RepairTicketFormValues,
  UserRolePermission,
  fetchAssetsFromDb,
  createAssetInDb,
  updateAssetInDb,
  retireAssetInDb,
  fetchRepairsFromDb,
  createRepairInDb,
  computeAssetMetrics,
  computeRepairMetrics,
  createHandover,
  getStoredHandovers,
  AssetFormValues,
  HandoverFormValues,
  AssetMetrics,
  AssetFilters,
  FilterState,
  AssetTable,
  AssetDetailDrawer,
  AssetFormModal,
  AssetHandoverModal,
  AssetQrSignatureModal,
  StateSimulatorBar,
  AssetRepairModal,
  AssetRepairDetailDrawer,
  AssetRepairTrackerView,
} from "@/modules/asset-management";

export default function AdminAssetsPage() {
  // Active workspace tab
  const [activeTab, setActiveTab] = useState<"inventory" | "repairs">("inventory");

  // Data states
  const [assets, setAssets] = useState<Asset[]>([]);
  const [repairs, setRepairs] = useState<AssetRepairTicket[]>([]);
  const [metrics, setMetrics] = useState<MetricsType>({
    total: 0,
    active: 0,
    inRepair: 0,
    retiredOrAvailable: 0,
    pendingSignature: 0,
  });
  const [repairMetrics, setRepairMetrics] = useState<RepairMetrics>({
    total: 0,
    open: 0,
    inProgress: 0,
    completed: 0,
    hardwareCount: 0,
    softwareCount: 0,
    totalRepairCost: 0,
  });

  // Simulator & SOP states
  const [userRole, setUserRole] = useState<UserRolePermission>("head_it");
  const [actorName, setActorName] = useState<string>("Admin IT");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSkeleton, setIsSkeleton] = useState<boolean>(false);
  const [isError, setIsError] = useState<boolean>(false);
  const [isEmptySimulated, setIsEmptySimulated] = useState<boolean>(false);

  // Filters state
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    category: "",
    status: "",
    condition: "",
    purchaseYear: "",
    priceRange: "",
    location: "",
    pic: "",
  });

  // Modals & Drawers state
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [isHandoverOpen, setIsHandoverOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isRepairModalOpen, setIsRepairModalOpen] = useState(false);
  const [selectedRepair, setSelectedRepair] = useState<AssetRepairTicket | null>(null);
  const [isRepairDetailOpen, setIsRepairDetailOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const [dbAssets, dbRepairs] = await Promise.all([
        fetchAssetsFromDb(),
        fetchRepairsFromDb(),
      ]);
      const pendingHandovers = getStoredHandovers().filter(
        (h) => h.status === "pending_signatures"
      ).length;

      setAssets(dbAssets);
      setMetrics(computeAssetMetrics(dbAssets, pendingHandovers));
      setRepairs(dbRepairs);
      setRepairMetrics(computeRepairMetrics(dbRepairs));
    } catch (err: any) {
      console.error("Load assets from Supabase error:", err);
      setErrorMessage(err?.message || "Gagal memuat data dari Supabase");
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    async function loadUserRole() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, full_name")
        .eq("id", user.id)
        .maybeSingle();

      const resolvedName =
        profile?.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Tim IT";
      setActorName(resolvedName);

      if (profile?.role === "it_support") {
        setUserRole("it_support");
      } else if (profile?.role === "head_it") {
        setUserRole("head_it");
      }
    }
    loadUserRole();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Available unique locations & purchase years for filter
  const availableLocations = useMemo(() => {
    const set = new Set(assets.map((a) => a.location).filter(Boolean));
    return Array.from(set);
  }, [assets]);

  const availableYears = useMemo(() => {
    const set = new Set(
      assets
        .map((a) => a.purchaseYear || Number(a.acquisitionDate?.slice(0, 4)))
        .filter((y) => !Number.isNaN(y) && y > 0)
    );
    return Array.from(set).sort((a, b) => b - a);
  }, [assets]);

  // Filtered assets
  const filteredAssets = useMemo(() => {
    if (isEmptySimulated) return [];

    return assets.filter((asset) => {
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesTag = asset.assetTag.toLowerCase().includes(query);
        const matchesName = asset.name.toLowerCase().includes(query);
        const matchesSerial = asset.serialNumber.toLowerCase().includes(query);
        const matchesBrand = (asset.brand || "").toLowerCase().includes(query);
        const matchesModel = asset.brandModel.toLowerCase().includes(query);
        const matchesSpecs = asset.specs.toLowerCase().includes(query);
        if (
          !matchesTag &&
          !matchesName &&
          !matchesSerial &&
          !matchesBrand &&
          !matchesModel &&
          !matchesSpecs
        ) {
          return false;
        }
      }

      if (filters.category && asset.category !== filters.category) {
        return false;
      }

      if (filters.status && asset.status !== filters.status) {
        return false;
      }

      if (filters.condition && asset.condition !== filters.condition) {
        return false;
      }

      if (
        filters.purchaseYear &&
        String(asset.purchaseYear || asset.acquisitionDate?.slice(0, 4)) !==
          filters.purchaseYear
      ) {
        return false;
      }

      if (
        filters.priceRange &&
        asset.purchasePriceRange !== filters.priceRange
      ) {
        return false;
      }

      if (filters.location && asset.location !== filters.location) {
        return false;
      }

      if (
        filters.pic &&
        !asset.currentPic.toLowerCase().includes(filters.pic.toLowerCase())
      ) {
        return false;
      }

      return true;
    });
  }, [assets, filters, isEmptySimulated]);

  // Handlers for mutations (Supabase PostgreSQL)
  const handleCreateAsset = async (values: AssetFormValues) => {
    try {
      const newAsset = await createAssetInDb(values, actorName);
      await loadData();
      showToast(
        `Aset ${newAsset.assetTag} (${newAsset.name}) berhasil disimpan ke database!`
      );
    } catch (err: any) {
      alert("Gagal menyimpan aset ke database: " + (err?.message || err));
      throw err;
    }
  };

  const handleUpdateAsset = async (values: AssetFormValues) => {
    if (!selectedAsset) return;
    try {
      const updated = await updateAssetInDb(selectedAsset.id, values, actorName);
      await loadData();
      showToast(`Data aset ${updated.assetTag} berhasil diperbarui di database!`);
    } catch (err: any) {
      alert("Gagal memperbarui aset di database: " + (err?.message || err));
      throw err;
    }
  };

  const handleRetireAsset = async (asset: Asset) => {
    if (
      confirm(
        `Yakin ingin mengafkirkan aset ${asset.assetTag} (${asset.name})? Status akan diubah ke Afkir.`
      )
    ) {
      try {
        await retireAssetInDb(asset.id, "Diafkirkan via menu admin aset", actorName);
        await loadData();
        showToast(`Aset ${asset.assetTag} telah diafkirkan.`);
      } catch (err: any) {
        alert("Gagal mengafkirkan aset: " + (err?.message || err));
      }
    }
  };

  const handleHandoverSubmit = async (
    assetId: string,
    values: HandoverFormValues
  ) => {
    const handover = createHandover(assetId, values, actorName);
    await loadData();
    showToast(
      `Dokumen ${handover.documentNumber} diterbitkan! QR siap ditandatangani.`
    );
    const updatedAsset = assets.find((a) => a.id === assetId);
    if (updatedAsset) {
      setSelectedAsset(updatedAsset);
      setIsQrModalOpen(true);
    }
  };

  const handleCreateRepair = async (values: RepairTicketFormValues) => {
    try {
      const created = await createRepairInDb(values, assets, actorName);
      await loadData();
      showToast(
        `Tiket perbaikan ${created.ticketNumber} (${created.repairCategory}) berhasil disimpan ke database!`
      );
      setActiveTab("repairs");
    } catch (err: any) {
      alert("Gagal membuat tiket perbaikan di database: " + (err?.message || err));
      throw err;
    }
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      category: "",
      status: "",
      condition: "",
      purchaseYear: "",
      priceRange: "",
      location: "",
      pic: "",
    });
    setIsEmptySimulated(false);
  };

  const handleResetData = async () => {
    await loadData();
    showToast("Data inventaris & perbaikan disinkronkan ulang dari Supabase.");
  };

  const canManage = userRole === "head_it" || userRole === "it_support";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60 px-4 py-2.5 rounded-2xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-2xl text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-top duration-200">
          <CheckCircle2 size={16} className="text-emerald-500" />
          {toastMessage}
        </div>
      )}

      {/* Developer & QA SOP State Simulator Bar */}
      <StateSimulatorBar
        userRole={userRole}
        onRoleChange={setUserRole}
        isLoading={isLoading}
        onToggleLoading={() => setIsLoading(!isLoading)}
        isSkeleton={isSkeleton}
        onToggleSkeleton={() => setIsSkeleton(!isSkeleton)}
        isError={isError}
        onToggleError={() => setIsError(!isError)}
        isEmptySimulated={isEmptySimulated}
        onToggleEmpty={() => setIsEmptySimulated(!isEmptySimulated)}
        onResetData={handleResetData}
      />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              Modul Inventaris Perusahaan
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground">
              Total {assets.length} Perangkat
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-2.5">
            <Boxes className="text-primary" size={28} />
            Pengelolaan Asset
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manajemen siklus hidup inventaris IT, riwayat pergerakan (audit trail), dan penandatanganan Berita Acara Serah Terima (BAST) via QR.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-muted-foreground hover:text-foreground transition-colors"
            title="Muat ulang data"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          </button>

          {canManage ? (
            <>
              <button
                onClick={() => {
                  setSelectedAsset(null);
                  setIsRepairModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors"
              >
                <Wrench size={15} />
                Tiket Perbaikan
              </button>
              <button
                onClick={() => {
                  setSelectedAsset(null);
                  setFormMode("create");
                  setIsFormOpen(true);
                }}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:opacity-90 transition-opacity shadow-sm"
              >
                <PlusCircle size={16} />
                Registrasi Aset Baru
              </button>
            </>
          ) : (
            <div
              className="text-xs px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-muted-foreground font-medium"
              title="Akses Registrasi terbatas untuk role Head of IT dan IT Support"
            >
              Akses Read-Only
            </div>
          )}
        </div>
      </div>

      {/* Workspace Tabs: Inventaris vs Tiket & Track Perbaikan */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <button
          onClick={() => setActiveTab("inventory")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "inventory"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
              : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
          }`}
        >
          <Boxes size={15} />
          Inventaris Aset ({assets.length})
        </button>
        <button
          onClick={() => setActiveTab("repairs")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "repairs"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
              : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
          }`}
        >
          <Wrench size={15} />
          Tiket & Track Perbaikan (Hardware / Software)
          {repairMetrics.open + repairMetrics.inProgress > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
              {repairMetrics.open + repairMetrics.inProgress}
            </span>
          )}
        </button>
      </div>

      {/* 4. ERROR STATE DISPLAY */}
      {isError ? (
        <div className="bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/50 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-500 mx-auto flex items-center justify-center">
            <AlertCircle size={28} />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Gagal Memuat Data Inventaris Aset
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
              {errorMessage ||
                "Terjadi gangguan saat mengambil data dari Supabase. Pastikan migrasi SQL aset & perbaikan sudah dijalankan."}
            </p>
          </div>
          <button
            onClick={loadData}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:opacity-90 inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} /> Coba Lagi
          </button>
        </div>
      ) : activeTab === "repairs" ? (
        <AssetRepairTrackerView
          repairs={repairs}
          metrics={repairMetrics}
          userRole={userRole}
          onCreateNew={() => {
            setSelectedAsset(null);
            setIsRepairModalOpen(true);
          }}
          onSelectTicket={(ticket) => {
            setSelectedRepair(ticket);
            setIsRepairDetailOpen(true);
          }}
        />
      ) : (
        <>
          {/* Summary Metric Cards (with Skeleton support) */}
          <AssetMetrics metrics={metrics} isLoading={isSkeleton || isLoading} />

          {/* Multi-Criteria Filters Bar */}
          <AssetFilters
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
            availableLocations={availableLocations}
            availableYears={availableYears}
            totalResults={filteredAssets.length}
          />

          {/* Main Responsive Data Table */}
          <AssetTable
            assets={filteredAssets}
            isLoading={isSkeleton || isLoading}
            userRole={userRole}
            onResetFilters={handleResetFilters}
            onViewDetail={(asset) => {
              setSelectedAsset(asset);
              setIsDetailOpen(true);
            }}
            onEdit={(asset) => {
              setSelectedAsset(asset);
              setFormMode("edit");
              setIsFormOpen(true);
            }}
            onHandover={(asset) => {
              setSelectedAsset(asset);
              setIsHandoverOpen(true);
            }}
            onOpenQrSignature={(asset) => {
              setSelectedAsset(asset);
              setIsQrModalOpen(true);
            }}
            onCreateRepair={(asset) => {
              setSelectedAsset(asset);
              setIsRepairModalOpen(true);
            }}
            onRetire={handleRetireAsset}
          />
        </>
      )}

      {/* Asset Detail Drawer */}
      <AssetDetailDrawer
        asset={selectedAsset}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        userRole={userRole}
        onEdit={() => {
          setIsDetailOpen(false);
          setFormMode("edit");
          setIsFormOpen(true);
        }}
        onHandover={() => {
          setIsDetailOpen(false);
          setIsHandoverOpen(true);
        }}
        onOpenQrSignature={() => {
          setIsDetailOpen(false);
          setIsQrModalOpen(true);
        }}
        onCreateRepair={(asset) => {
          setIsDetailOpen(false);
          setSelectedAsset(asset);
          setIsRepairModalOpen(true);
        }}
      />

      {/* Asset Repair Create Modal */}
      <AssetRepairModal
        isOpen={isRepairModalOpen}
        onClose={() => setIsRepairModalOpen(false)}
        onSubmit={handleCreateRepair}
        assets={assets}
        preselectedAsset={selectedAsset}
        isAdminMode={canManage}
      />

      {/* Asset Repair Track Detail Drawer */}
      <AssetRepairDetailDrawer
        ticket={selectedRepair}
        isOpen={isRepairDetailOpen}
        onClose={() => setIsRepairDetailOpen(false)}
        userRole={userRole}
        actorName={actorName}
        onUpdated={(updated) => {
          setSelectedRepair(updated);
          loadData();
          showToast(
            `Progres perbaikan ${updated.ticketNumber} diperbarui ke "${updated.status}".`
          );
        }}
      />

      {/* Asset Form Modal (Create / Edit) */}
      <AssetFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={formMode === "create" ? handleCreateAsset : handleUpdateAsset}
        initialData={selectedAsset}
        mode={formMode}
      />

      {/* Asset Handover Modal */}
      <AssetHandoverModal
        asset={selectedAsset}
        isOpen={isHandoverOpen}
        onClose={() => setIsHandoverOpen(false)}
        onSubmit={handleHandoverSubmit}
      />

      {/* QR Signature Modal */}
      <AssetQrSignatureModal
        asset={selectedAsset}
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        userRole={userRole}
        onStateChange={loadData}
      />
    </div>
  );
}
