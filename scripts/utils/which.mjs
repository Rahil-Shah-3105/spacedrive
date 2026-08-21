import { exec as execCb } from 'node:child_process'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
const logger = console;
import { env } from 'node:process'
import { promisify } from 'node:util'

const exec = promisify(execCb)

/**
 * @param {string} progName
 * @returns {Promise<boolean>}
 */
async function where(progName) {
	logger.debug(`>>> Entering where(progName=${progName})`);
	// Reject paths
	if (/[\\]/.test(progName)) return false
	try {
		await exec(`where "${progName}"`)
	} catch {
		logger.error(`Exception in where(progName=${progName}): (no error binding)`);
		return false
	}

	logger.debug(`<<< Exiting where(progName=${progName})`);
	return true
}

/**
 * @param {string} progName
 * @returns {Promise<boolean>}
 */
export async function which(progName) {
	logger.debug(`>>> Entering which(progName=${progName})`);
			logger.debug(`<<< Exiting which(progName=${progName})`);
	return os.type() === 'Windows_NT'
		? where(progName)
		: Promise.any(
				Array.from(new Set(env.PATH?.split(':'))).map(dir =>
					fs.access(path.join(dir, progName), fs.constants.X_OK)
				)
			).then(
				() => true,
				() => false
			)
}
