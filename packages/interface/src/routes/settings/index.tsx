import { useState, useEffect } from "react";
import clsx from "clsx";
const logger = console;
import {
  GeneralSettings,
  AppearanceSettings,
  LibrarySettings,
  IndexerSettings,
  ServicesSettings,
  PrivacySettings,
  AdvancedSettings,
  AboutSettings,
} from "../../Settings/pages";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { usePlatform } from "../../contexts/PlatformContext";

interface SettingsSidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
}

const sections = [
  { id: "general", label: "General" },
  { id: "appearance", label: "Appearance" },
  { id: "library", label: "Library" },
  { id: "indexer", label: "Indexer" },
  { id: "services", label: "Services" },
  { id: "privacy", label: "Privacy" },
  { id: "advanced", label: "Advanced" },
  { id: "about", label: "About" },
];

function SettingsSidebar({ currentPage, onPageChange }: SettingsSidebarProps) {
logger.debug(`>>> Entering SettingsSidebar(currentPage=${currentPage},onPageChange=${onPageChange})`);
  const isAboutPage = currentPage === "about";

logger.debug(`SettingsSidebar(currentPage=${currentPage},onPageChange=${onPageChange}): isAboutPage → ${isAboutPage}`);
logger.debug(`<<< Exiting SettingsSidebar(currentPage=${currentPage},onPageChange=${onPageChange})`);
  return (
    <div className="space-y-1">
      {sections.map((section) => (
        <button
          key={section.id}
          onClick={() => onPageChange(section.id)}
          className={clsx(
            "w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors duration-300",
            currentPage === section.id
              ? isAboutPage
                ? "bg-white/20 text-white"
                : "bg-sidebar-selected text-sidebar-ink"
              : isAboutPage
              ? "text-white/60 hover:text-white hover:bg-white/10"
              : "text-sidebar-inkDull hover:text-sidebar-ink hover:bg-sidebar-box"
          )}
        >
          {section.label}
        </button>
      ))}
    </div>
  );
}

interface SettingsContentProps {
  page: string;
}

function SettingsContent({ page }: SettingsContentProps) {
logger.debug(`>>> Entering SettingsContent(page=${page})`);
  switch (page) {
    case "general":
      return <GeneralSettings />;
    case "appearance":
      return <AppearanceSettings />;
    case "library":
      return <LibrarySettings />;
    case "indexer":
      return <IndexerSettings />;
    case "services":
      return <ServicesSettings />;
    case "privacy":
      return <PrivacySettings />;
    case "advanced":
      return <AdvancedSettings />;
    case "about":
      return <AboutSettings />;
    default:
	logger.debug(`<<< Exiting SettingsContent(page=${page})`);
      return <GeneralSettings />;
  }
}

function SettingsContentWrapper() {
logger.debug('>>> Entering SettingsContentWrapper()');
  const pathname = window.location.pathname;
  const initialPage = pathname.split("/").filter(Boolean)[1] || "general";
logger.debug(`SettingsContentWrapper(): initialPage → ${initialPage}`);
logger.debug(`SettingsContentWrapper(): currentPage → ${currentPage}`);
  const [currentPage, setCurrentPage] = useState(initialPage);

logger.debug('<<< Exiting SettingsContentWrapper()');
  return (
    <div className={clsx(
      "h-screen flex transition-colors duration-500 relative",
      currentPage === "about" ? "bg-black" : "bg-app"
    )}>
      {/* Drag region for macOS traffic lights area */}
      <div
        data-tauri-drag-region
        className="absolute inset-x-0 top-0 h-[52px] z-50"
      />

      {/* Sidebar */}
      <nav className={clsx(
        "w-48 border-r p-4 pt-[52px] transition-all duration-500",
        currentPage === "about"
          ? "bg-black border-black"
          : "bg-sidebar border-sidebar-line"
      )}>
        <div className="mb-6">
          <h1 className={clsx(
            "text-xl font-semibold transition-colors duration-500",
            currentPage === "about" ? "text-white" : "text-sidebar-ink"
          )}>Settings</h1>
        </div>
        <SettingsSidebar
          currentPage={currentPage}
          onPageChange={setCurrentPage}
        />
      </nav>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-8 pt-[52px]">
        <SettingsContent page={currentPage} />
      </main>
    </div>
  );
}

/**
 * Settings component for separate settings window.
 * Renders immediately since daemon is already connected in main window.
 */
export function Settings() {
logger.debug('>>> Entering Settings()');
  const platform = usePlatform();

logger.debug(`Settings(): platform → ${platform}`);
  useEffect(() => {
    // Apply macOS titlebar styling after window is ready
    if (platform.applyMacOSStyling) {
      platform.applyMacOSStyling().catch((err) => {
        console.warn("Failed to apply macOS styling:", err);
      });
    }
  }, [platform]);

logger.debug('<<< Exiting Settings()');
  return (
    <>
      <SettingsContentWrapper />
      <ReactQueryDevtools
        initialIsOpen={false}
        buttonPosition="bottom-right"
      />
    </>
  );
}