const logger = console;
import { useState } from "react";

export function usePopover() {
	logger.debug('>>> Entering usePopover()');
	const [open, setOpen] = useState(false);

	logger.debug('<<< Exiting usePopover()');
	return { open, setOpen };
}
