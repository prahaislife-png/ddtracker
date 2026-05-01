"use client";

import { useState, useCallback, useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { FilterBar } from "@/components/layout/FilterBar";
import { FileUpload } from "@/components/upload/FileUpload";
import { ActionQueue } from "@/components/views/ActionQueue";
import { WorkloadView } from "@/components/views/WorkloadView";
import { AgingView } from "@/components/views/AgingView";
import { PendingWithView } from "@/components/views/PendingWithView";
import { DraftsView } from "@/components/views/DraftsView";
import { ChangeSummary } from "@/components/views/ChangeSummary";
import { CasePanel } from "@/components/cases/CasePanel";
import { EmailModal } from "@/components/email/EmailModal";
import { AddPartnerModal } from "@/components/partners/AddPartnerModal";
import { parseExcelFile, mergeCases } from "@/lib/parser";
import { storage } from "@/lib/storage";
import type { DDCase, FilterState, SourceRegion, ViewId } from "@/lib/types";

interface LoadedFile {
  region: SourceRegion;
  name: string;
  caseCount: number;
}

export default function Home() {
  const [activeView, setActiveView] = useState<ViewId>("queue");
  const [allCases, setAllCases] = useState<DDCase[]>([]);
  const [loadedFiles, setLoadedFiles] = useState<LoadedFile[]>([]);
  const [capacities, setCapacities] = useState<Record<string, number>>({});
  const [owners, setOwners] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    region: "All",
    owner: "All",
    search: "",
  });
  const [selectedCase, setSelectedCase] = useState<DDCase | null>(null);
  const [emailCase, setEmailCase] = useState<DDCase | null>(null);
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [regionReplace, setRegionReplace] = useState<SourceRegion | null>(null);
  const [loading, setLoading] = useState(false);
  // Track raw parsed cases per region so we can merge on re-upload
  const [regionCases, setRegionCases] = useState<Partial<Record<SourceRegion, DDCase[]>>>({});

  // Load manual partners from storage on mount
  useEffect(() => {
    const manual = storage.getManualPartners();
    if (manual.length > 0) {
      setAllCases((prev) => {
        const merged = mergeCases([...prev.filter((c) => !c.isManuallyAdded), ...manual]);
        return merged;
      });
    }
  }, []);

  // Recompute merged cases whenever regionCases changes
  useEffect(() => {
    const allRegionCases = Object.values(regionCases).flat() as DDCase[];
    const manual = storage.getManualPartners();
    const merged = mergeCases([...allRegionCases, ...manual]);
    const hydrated = storage.hydrateCases(merged);
    setAllCases(hydrated);

    // Update owners
    const ownerSet = new Set<string>();
    const countrySet = new Set<string>();
    hydrated.forEach((c) => {
      if (c.assessmentOwner) ownerSet.add(c.assessmentOwner);
      if (c.country) countrySet.add(c.country);
    });
    setOwners(Array.from(ownerSet).sort());
    setCountries(Array.from(countrySet).sort());
  }, [regionCases]);

  async function handleFile(file: File, region: SourceRegion) {
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseExcelFile(buffer, region, file.name);

      setRegionCases((prev) => ({ ...prev, [region]: result.cases }));
      setCapacities((prev) => ({ ...prev, ...result.capacities }));

      setLoadedFiles((prev) => {
        const filtered = prev.filter((f) => f.region !== region);
        return [...filtered, { region, name: file.name, caseCount: result.rowCount }];
      });

      // Save file metadata to storage
      const current = storage.getLoadedFiles().filter((f) => f.region !== region);
      storage.setLoadedFiles([
        ...current,
        { name: file.name, region, caseCount: result.rowCount, loadedAt: new Date().toISOString() },
      ]);
    } catch (err) {
      console.error("Parse error:", err);
      alert("Failed to parse Excel file. Please check the file format.");
    } finally {
      setLoading(false);
    }
  }

  function handleReloadFile(region: SourceRegion) {
    // Create a hidden file input and click it
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".xlsx";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) handleFile(file, region);
    };
    input.click();
  }

  function handleAddManualPartner(partner: DDCase) {
    setAllCases((prev) => {
      const without = prev.filter((c) => c.assessmentId !== partner.assessmentId);
      return [...without, partner];
    });
  }

  function handleOwnerClick(owner: string) {
    setFilters((f) => ({ ...f, owner }));
    setActiveView("queue");
  }

  function openEmailModal(c: DDCase, _?: React.MouseEvent | string) {
    const cached = storage.getEmailDraft(c.assessmentId);
    setEmailCase(c);
  }

  const hasData = allCases.length > 0;
  const showUpload = !hasData && loadedFiles.length === 0;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar activeView={activeView} onViewChange={setActiveView} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar
          loadedFiles={loadedFiles}
          totalCases={allCases.length}
          onAddPartner={() => setShowAddPartner(true)}
          onReloadFile={handleReloadFile}
        />
        <FilterBar filters={filters} owners={owners} onChange={setFilters} />

        {/* Main content area */}
        <div className="flex flex-1 overflow-hidden">
          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              <p className="text-gray-500">Parsing Excel file...</p>
            </div>
          ) : showUpload ? (
            <FileUpload
              loadedRegions={Object.fromEntries(loadedFiles.map((f) => [f.region, f.caseCount]))}
              onFile={handleFile}
            />
          ) : (
            <div className="flex flex-1 overflow-hidden">
              {/* View content */}
              <div className="flex flex-1 flex-col overflow-hidden">
                {activeView === "queue" && (
                  <ActionQueue
                    cases={allCases}
                    filters={filters}
                    selectedCase={selectedCase}
                    onSelectCase={setSelectedCase}
                    onEmailDraft={(c, e) => openEmailModal(c, e)}
                  />
                )}
                {activeView === "workload" && (
                  <WorkloadView
                    cases={allCases}
                    capacities={capacities}
                    filters={filters}
                    onOwnerClick={handleOwnerClick}
                  />
                )}
                {activeView === "aging" && (
                  <AgingView
                    cases={allCases}
                    filters={filters}
                    onSelectCase={setSelectedCase}
                  />
                )}
                {activeView === "pending" && (
                  <PendingWithView
                    cases={allCases}
                    filters={filters}
                    onSelectCase={setSelectedCase}
                  />
                )}
                {activeView === "drafts" && (
                  <DraftsView
                    cases={allCases}
                    filters={filters}
                    onSelectCase={setSelectedCase}
                    onEmailDraft={(c) => openEmailModal(c)}
                  />
                )}
                {activeView === "summary" && (
                  <ChangeSummary
                    cases={allCases}
                    filters={filters}
                    onSelectCase={setSelectedCase}
                  />
                )}

                {/* Upload more files when data is loaded */}
                {hasData && (
                  <div className="border-t border-gray-200 bg-gray-50 px-4 py-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-500">
                        Total: {allCases.length} cases · {loadedFiles.length} region{loadedFiles.length !== 1 ? "s" : ""} · Last loaded: just now
                      </p>
                      <div className="flex gap-2">
                        {(["APAC", "Americas", "EMEA"] as SourceRegion[]).map((r) => {
                          const loaded = loadedFiles.find((f) => f.region === r);
                          if (loaded) return null;
                          return (
                            <button
                              key={r}
                              onClick={() => {
                                const input = document.createElement("input");
                                input.type = "file";
                                input.accept = ".xlsx";
                                input.onchange = (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (file) handleFile(file, r);
                                };
                                input.click();
                              }}
                              className="text-xs text-blue-600 hover:underline"
                            >
                              + Load {r}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Case detail panel */}
              {selectedCase && (
                <CasePanel
                  ddCase={selectedCase}
                  onClose={() => setSelectedCase(null)}
                  onEmailDraft={openEmailModal}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {emailCase && (
        <EmailModal
          ddCase={emailCase}
          initialDraft={storage.getEmailDraft(emailCase.assessmentId)}
          onClose={() => setEmailCase(null)}
        />
      )}

      {showAddPartner && (
        <AddPartnerModal
          owners={owners}
          countries={countries}
          onClose={() => setShowAddPartner(false)}
          onAdd={handleAddManualPartner}
        />
      )}
    </div>
  );
}
