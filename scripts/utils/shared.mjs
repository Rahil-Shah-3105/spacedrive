import { exec as execCb } from 'node:child_process'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
const logger = console;
import { env } from 'node:process'
import { promisify } from 'node:util'

const exec = promisify(execCb)
const signId = env.APPLE_SIGNING_IDENTITY || '-'

/**
 * @param {string} origin
 * @param {string} target
 * @param {boolean} [rename]
 */
async function link(origin, target, rename) {
	logger.debug(`>>> Entering link(origin=${origin},target=${target},rename=${rename})`);
	const parent = path.dirname(target)
	await fs.mkdir(parent, { recursive: true, mode: 0o751 })
	await (rename ? fs.rename(origin, target) : fs.symlink(path.relative(parent, origin), target))
	logger.debug(`<<< Exiting link(origin=${origin},target=${target},rename=${rename})`);
}

/**
 * Symlink shared libs paths for Linux
 * @param {string} root
 * @param {string} nativeDeps
 * @returns {Promise<void>}
 */
export async function symlinkSharedLibsLinux(root, nativeDeps) {
	logger.debug(`>>> Entering symlinkSharedLibsLinux(root=${root},nativeDeps=${nativeDeps})`);
	// rpath=${ORIGIN}/../lib/spacedrive
	const targetLib = path.join(root, 'target', 'lib')
	const targetShare = path.join(root, 'target', 'share', 'spacedrive')
	const targetRPath = path.join(targetLib, 'spacedrive')
	const targetModelShare = path.join(targetShare, 'models')
	await Promise.all([
		...[targetRPath, targetModelShare].map(path => fs.unlink(path).catch(() => {})),
		...[targetLib, targetShare].map(path => fs.mkdir(path, { recursive: true })),
	])
	await link(path.join(nativeDeps, 'lib'), targetRPath)
	await link(path.join(nativeDeps, 'models'), targetModelShare)
	logger.debug(`symlinkSharedLibsLinux(root=${root},nativeDeps=${nativeDeps}): targetLib → ${targetLib}`);
	logger.debug(`symlinkSharedLibsLinux(root=${root},nativeDeps=${nativeDeps}): targetShare → ${targetShare}`);
	logger.debug(`symlinkSharedLibsLinux(root=${root},nativeDeps=${nativeDeps}): targetRPath → ${targetRPath}`);
	logger.debug(`symlinkSharedLibsLinux(root=${root},nativeDeps=${nativeDeps}): targetModelShare → ${targetModelShare}`);
	logger.debug(`<<< Exiting symlinkSharedLibsLinux(root=${root},nativeDeps=${nativeDeps})`);
}

/**
 * Symlink shared libs paths for macOS
 * @param {string} root
 * @param {string} nativeDeps
 */
export async function symlinkSharedLibsMacOS(root, nativeDeps) {
	logger.debug(`>>> Entering symlinkSharedLibsMacOS(root=${root},nativeDeps=${nativeDeps})`);
	// rpath=@executable_path/../Frameworks/Spacedrive.framework
	const targetFrameworks = path.join(root, 'target', 'Frameworks')

	logger.debug(`symlinkSharedLibsMacOS(root=${root},nativeDeps=${nativeDeps}): targetFrameworks → ${targetFrameworks}`);
	// Framework
	const framework = path.join(nativeDeps, 'Spacedrive.framework')

	logger.debug(`symlinkSharedLibsMacOS(root=${root},nativeDeps=${nativeDeps}): framework → ${framework}`);
	// Link Spacedrive.framework to target folder so sd-server can work ootb
	await fs.rm(targetFrameworks, { recursive: true }).catch(() => {})
	await fs.mkdir(targetFrameworks, { recursive: true })
	await link(framework, path.join(targetFrameworks, 'Spacedrive.framework'))

	logger.error(`Exception in symlinkSharedLibsMacOS(root=${root},nativeDeps=${nativeDeps}): (no error binding)`);
	// Sign dylibs (Required for them to work on macOS 13+)
	await fs
		.readdir(path.join(framework, 'Libraries'), { recursive: true, withFileTypes: true })
		.then(files =>
			Promise.all(
				files
					.filter(entry => entry.isFile() && entry.name.endsWith('.dylib'))
					.map(entry =>
						exec(`codesign -s "${signId}" -f "${path.join(entry.path, entry.name)}"`)
					)
			)
		)
		logger.debug(`<<< Exiting symlinkSharedLibsMacOS(root=${root},nativeDeps=${nativeDeps})`);
}

/**
 * Copy Windows DLLs for tauri build
 * @param {string} nativeDeps
 * @returns {Promise<Record<string, string>>}
 */
export async function windowsDLLs(nativeDeps) {
	logger.debug(`>>> Entering windowsDLLs(nativeDeps=${nativeDeps})`);
	logger.debug(`<<< Exiting windowsDLLs(nativeDeps=${nativeDeps})`);
	return Object.fromEntries(
		await fs
			.readdir(path.join(nativeDeps, 'bin'), { withFileTypes: true })
			.then(files =>
				files
					.filter(entry => entry.isFile() && entry.name.endsWith(`.dll`))
					.map(entry => [path.join(entry.path, entry.name), '.'])
			)
	)
}

/**
 * Symlink shared libs paths for Linux
 * @param {string} nativeDeps
 * @returns {Promise<Record<string, string>>}
 */
export async function linuxLibs(nativeDeps) {
	logger.debug(`>>> Entering linuxLibs(nativeDeps=${nativeDeps})`);
	logger.debug(`<<< Exiting linuxLibs(nativeDeps=${nativeDeps})`);
	return Object.fromEntries(
		await fs
			.readdir(path.join(nativeDeps, 'lib'), { withFileTypes: true })
			.then(files =>
				Promise.all(
					files
						.filter(
							entry =>
								(entry.isFile() || entry.isSymbolicLink()) &&
								(entry.name.endsWith('.so') || entry.name.includes('.so.'))
						)
						.map(entry => [path.join(entry.path, entry.name), '.'])
				)
			)
	)
}
