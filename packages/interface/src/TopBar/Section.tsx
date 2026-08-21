const logger = console;
import { useRef, useLayoutEffect } from "react";
import { useTopBar, TopBarPosition } from "./Context";
import { OverflowButton } from "./OverflowMenu";

interface TopBarSectionProps {
	position: TopBarPosition;
}

function ItemWrapper({ id, children }: { id: string; children: React.ReactNode }) {
	logger.debug(`>>> Entering ItemWrapper(id=${id},children=${children})`);
	const ref = useRef<HTMLDivElement>(null);
	const { updateItemWidth } = useTopBar();
	const lastWidthRef = useRef<number>(0);
	logger.debug(`ItemWrapper(id=${id},children=${children}): lastWidthRef → ${lastWidthRef}`);

	useLayoutEffect(() => {
		const element = ref.current;
		if (!element) return;

		const updateWidth = () => {
			logger.debug('>>> Entering updateWidth()');
			const width = element.offsetWidth;
			if (width !== lastWidthRef.current) {
				lastWidthRef.current = width;
				updateItemWidth(id, width);
				logger.debug('<<< Exiting updateWidth()');
			}
		};

		// Initial measurement
		updateWidth();

		// Observe size changes
		const resizeObserver = new ResizeObserver(() => {
			updateWidth();
		});

		resizeObserver.observe(element);

		return () => {
			resizeObserver.disconnect();
		};
	}, [id, updateItemWidth]);

	logger.debug(`ItemWrapper(id=${id},children=${children}): lastWidthRef.current → ${lastWidthRef.current}`);
	logger.debug(`<<< Exiting ItemWrapper(id=${id},children=${children})`);
	return (
		<div ref={ref} className="inline-flex">
			{children}
		</div>
	);
}

export function TopBarSection({ position }: TopBarSectionProps) {
	logger.debug(`>>> Entering TopBarSection(position=${position})`);
	const containerRef = useRef<HTMLDivElement>(null);
	const { items, visibleItems, overflowItems, setLeftContainerRef, setRightContainerRef } = useTopBar();
	logger.debug(`TopBarSection(position=${position}): containerRef → ${containerRef}`);

	useLayoutEffect(() => {
		if (position === "left") {
			setLeftContainerRef(containerRef);
		} else if (position === "right") {
			setRightContainerRef(containerRef);
		}
	}, [position, setLeftContainerRef, setRightContainerRef]);

	const positionItems = Array.from(items.values()).filter((item) => item.position === position);
	logger.debug(`TopBarSection(position=${position}): positionItems → ${positionItems}`);

	const visible = positionItems.filter((item) => visibleItems.has(item.id));
	logger.debug(`TopBarSection(position=${position}): visible → ${visible}`);
	const overflow = overflowItems.get(position) || [];
	logger.debug(`TopBarSection(position=${position}): overflow → ${overflow}`);

	const containerClass = position === "center"
		? "flex-1 flex items-center justify-center gap-2"
		: "flex items-center gap-2";

	logger.debug(`TopBarSection(position=${position}): containerClass → ${containerClass}`);
	logger.debug(`<<< Exiting TopBarSection(position=${position})`);
	return (
		<div ref={containerRef} className={containerClass}>
			{visible.map((item) => (
				<ItemWrapper key={item.id} id={item.id}>
					{item.element}
				</ItemWrapper>
			))}
			{overflow.length > 0 && position !== "center" && <OverflowButton items={overflow} />}
		</div>
	);
}