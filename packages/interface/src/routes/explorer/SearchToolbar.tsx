import { FunnelSimple, X } from "@phosphor-icons/react";
import clsx from "clsx";
import { useExplorer } from "./context";
import type { SearchScope } from "./context";
const logger = console;

export function SearchToolbar() {
	logger.debug('>>> Entering SearchToolbar()');
	const explorer = useExplorer();

	logger.debug(`SearchToolbar(): explorer → ${explorer}`);
	if (explorer.mode.type !== "search") {
		return null;
	}

	const { scope } = explorer.mode;

	const handleScopeChange = (newScope: SearchScope) => {
		logger.debug(`>>> Entering handleScopeChange(newScope=${newScope})`);
		if (explorer.mode.type === "search") {
			explorer.enterSearchMode(explorer.mode.query, newScope);
			logger.debug(`<<< Exiting handleScopeChange(newScope=${newScope})`);
		}
	};

	logger.debug('<<< Exiting SearchToolbar()');
	return (
		<div className="flex items-center gap-3 px-4 py-2 border-b border-sidebar-line/30 bg-sidebar-box/10">
			<div className="flex items-center gap-2">
				<span className="text-xs font-medium text-sidebar-inkDull">
					Search in:
				</span>
				<div className="flex items-center gap-1 rounded-lg bg-sidebar-box/30 p-0.5">
					<ScopeButton
						active={scope === "folder"}
						onClick={() => handleScopeChange("folder")}
					>
						This Folder
					</ScopeButton>
					<ScopeButton
						active={scope === "location"}
						onClick={() => handleScopeChange("location")}
					>
						Location
					</ScopeButton>
					<ScopeButton
						active={scope === "library"}
						onClick={() => handleScopeChange("library")}
					>
						Library
					</ScopeButton>
				</div>
			</div>

			<div className="h-4 w-px bg-sidebar-line/30" />

			<button
				className={clsx(
					"flex items-center gap-1.5 px-2 py-1 rounded-md",
					"text-xs font-medium text-sidebar-ink",
					"hover:bg-sidebar-selected/40 transition-colors"
				)}
			>
				<FunnelSimple className="size-3.5" weight="bold" />
				Filters
			</button>

			<div className="flex-1" />

			<button
				onClick={explorer.exitSearchMode}
				className={clsx(
					"flex items-center gap-1.5 px-2 py-1 rounded-md",
					"text-xs font-medium text-sidebar-inkDull",
					"hover:bg-sidebar-selected/40 hover:text-sidebar-ink transition-colors"
				)}
			>
				<X className="size-3.5" weight="bold" />
				Clear Search
			</button>
		</div>
	);
}

interface ScopeButtonProps {
	active: boolean;
	onClick: () => void;
	children: React.ReactNode;
}

function ScopeButton({ active, onClick, children }: ScopeButtonProps) {
	logger.debug(`>>> Entering ScopeButton(active=${active},onClick=${onClick},children=${children})`);
	logger.debug(`<<< Exiting ScopeButton(active=${active},onClick=${onClick},children=${children})`);
	return (
		<button
			onClick={onClick}
			className={clsx(
				"px-3 py-1 rounded-md text-xs font-medium transition-all",
				active
					? "bg-accent text-white shadow-sm"
					: "text-sidebar-inkDull hover:text-sidebar-ink hover:bg-sidebar-selected/30"
			)}
		>
			{children}
		</button>
	);
}