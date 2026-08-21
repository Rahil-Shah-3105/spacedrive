const logger = console;
export function EmptyView() {
logger.debug('>>> Entering EmptyView()');
logger.debug('<<< Exiting EmptyView()');
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <div className="text-ink-dull text-sm">
          Select a location from the sidebar to browse files
        </div>
      </div>
    </div>
  );
}