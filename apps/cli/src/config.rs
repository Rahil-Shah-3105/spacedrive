//! CLI-specific configuration management

use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use uuid::Uuid;

/// CLI configuration stored in the data directory
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CliConfig {
	/// Current library ID
	pub current_library_id: Option<Uuid>,
	/// Update configuration
	#[serde(default)]
	pub update: UpdateConfig,
}

/// Update configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateConfig {
	/// GitHub repository for releases (e.g., "spacedriveapp/spacedrive-cli-releases")
	pub repo: String,
	/// Update channel (stable, beta, nightly)
	pub channel: String,
}

impl Default for UpdateConfig {
	fn default() -> Self {
		log::debug!(">>> Entering default()");
		Self {
			// Placeholder - users should set this to their releases repo
			repo: "spacedriveapp/spacedrive-cli-releases".to_string(),
			channel: "stable".to_string(),
		}
	}
}

impl Default for CliConfig {
	fn default() -> Self {
		Self {
			current_library_id: None,
			update: UpdateConfig::default(),
		}
	}
}

impl CliConfig {
	/// Get the CLI config file path
	pub fn config_path(data_dir: &PathBuf) -> PathBuf {
		log::debug!(">>> Entering config_path(data_dir={:?})", data_dir);
		data_dir.join("cli.json")
	}

	/// Load CLI config from the data directory
	pub fn load(data_dir: &PathBuf) -> Result<Self> {
		log::debug!(">>> Entering load(data_dir={:?})", data_dir);
		let config_path = Self::config_path(data_dir);

		let __log_start = std::time::Instant::now();
		log::debug!("load(data_dir={:?}): config_path → {:?}", data_dir, config_path);
		if config_path.exists() {
			let json = std::fs::read_to_string(&config_path)?;
			let config: CliConfig = serde_json::from_str(&json)?;
			Ok(config)
		} else {
			// Create default config if it doesn't exist
			let config = Self::default();
			config.save(data_dir)?;
			log::debug!("<<< Exiting load(data_dir={:?})", data_dir);
			Ok(config)
		}
	log::info!("load(data_dir)={:?}: database query executed in {} ms", data_dir, __log_start.elapsed().as_millis());
	}

	/// Save CLI config to the data directory
	pub fn save(&self, data_dir: &PathBuf) -> Result<()> {
		log::debug!(">>> Entering save(data_dir={:?})", data_dir);
		// Ensure directory exists
		std::fs::create_dir_all(data_dir)?;

		let config_path = Self::config_path(data_dir);
		log::debug!("save(data_dir={:?}): config_path → {:?}", data_dir, config_path);
		let json = serde_json::to_string_pretty(self)?;
		std::fs::write(&config_path, json)?;
		log::debug!("<<< Exiting save(data_dir={:?})", data_dir);
		Ok(())
	}

	/// Set the current library ID and save
	pub fn set_current_library(&mut self, library_id: Uuid, data_dir: &PathBuf) -> Result<()> {
		log::debug!(">>> Entering set_current_library(data_dir={:?})", data_dir);
		self.current_library_id = Some(library_id);
		log::debug!("<<< Exiting set_current_library(data_dir={:?})", data_dir);
		self.save(data_dir)
	}

	/// Clear the current library ID and save
	pub fn clear_current_library(&mut self, data_dir: &PathBuf) -> Result<()> {
		log::debug!(">>> Entering clear_current_library(data_dir={:?})", data_dir);
		self.current_library_id = None;
		log::debug!("<<< Exiting clear_current_library(data_dir={:?})", data_dir);
		self.save(data_dir)
	}

	/// Set update repository and save
	pub fn set_update_repo(&mut self, repo: String, data_dir: &PathBuf) -> Result<()> {
		log::debug!(">>> Entering set_update_repo(repo={},data_dir={:?})", repo, data_dir);
		self.update.repo = repo;
		log::debug!("<<< Exiting set_update_repo(repo={},data_dir={:?})", repo, data_dir);
		self.save(data_dir)
	}

	/// Set update channel and save
	pub fn set_update_channel(&mut self, channel: String, data_dir: &PathBuf) -> Result<()> {
		log::debug!(">>> Entering set_update_channel(channel={},data_dir={:?})", channel, data_dir);
		self.update.channel = channel;
		log::debug!("<<< Exiting set_update_channel(channel={},data_dir={:?})", channel, data_dir);
		self.save(data_dir)
	}
}
