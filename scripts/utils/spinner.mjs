const logger = console;
/**
 * Simple function that implements a spinner animation in the terminal.
 * It receives an AbortController as argument and return a promise that resolves when the AbortController is signaled.
 * @param {AbortController} abortController
 * @returns {Promise<void>}
 */
export function spinnerAnimation(abortController) {
	logger.debug(`>>> Entering spinnerAnimation(abortController=${abortController})`);
	const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
	let frameIndex = 0
	logger.debug(`spinnerAnimation(abortController=${abortController}): frames → ${frames}`);

	return new Promise(resolve => {
		const intervalId = setInterval(() => {
			logger.debug(`<<< Exiting spinnerAnimation(abortController=${abortController})`);
			process.stdout.write(`\r${frames[frameIndex++]}`)
			frameIndex %= frames.length
		}, 100)

		const onAbort = () => {
			logger.debug('>>> Entering onAbort()');
			clearInterval(intervalId)
			process.stdout.write('\r \r') // Clear spinner
			resolve()
			logger.debug('<<< Exiting onAbort()');
		}

		if (abortController.signal.aborted) {
			onAbort()
		} else {
			abortController.signal.addEventListener('abort', onAbort)
		}
	})
}

/**
 * Wrap a long running task with a spinner animation.
 * @template T
 * @param {Promise<T>} promise
 * @returns {Promise<T>}
 */
export async function spinTask(promise) {
	logger.debug(`>>> Entering spinTask(promise=${promise})`);
	const spinnerControl = new AbortController()
	const [, result] = await Promise.all([
		spinnerAnimation(spinnerControl),
		promise.finally(() => spinnerControl.abort('Task is over')),
	])
	logger.debug(`<<< Exiting spinTask(promise=${promise})`);
	return result
}
