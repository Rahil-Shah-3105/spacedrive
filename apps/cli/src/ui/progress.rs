//! Reusable progress bar primitives and utilities

use crossterm::style::{Color, Stylize};
use indicatif::{MultiProgress, ProgressBar, ProgressStyle};
use std::time::Duration;
use uuid::Uuid;

use super::colors::{job_status_color, job_status_icon, Colors};
use sd_core::infra::job::types::JobStatus;

/// Configuration for progress bars
#[derive(Debug, Clone)]
pub struct ProgressConfig {
	pub width: u16,
	pub show_percentage: bool,
	pub show_eta: bool,
	pub show_speed: bool,
	pub template: Option<String>,
}

impl Default for ProgressConfig {
	fn default() -> Self {
		log::debug!(">>> Entering default()");
		Self {
			width: 40,
			show_percentage: true,
			show_eta: true,
			show_speed: false,
			template: None,
		}
	}
}

/// A reusable progress bar for jobs
pub struct JobProgressBar {
	pub id: Uuid,
	pub name: String,
	pub status: JobStatus,
	pub progress: f32,
	pub bar: ProgressBar,
	pub spinner_frame: usize,
}

impl JobProgressBar {
	/// Create a new job progress bar
	pub fn new(id: Uuid, name: String, status: JobStatus, progress: f32) -> Self {
		log::debug!(">>> Entering new(name={},progress={})", name, progress);
		let bar = ProgressBar::new(100);
		let mut instance = Self {
			id,
			name,
			status,
			progress,
			bar,
			spinner_frame: 0,
		};
		instance.update_style();
		instance.update_progress();
		log::debug!("<<< Exiting new(name={},progress={})", name, progress);
		log::debug!(">>> Entering new(config={:?})", config);
		instance
	}

	/// Update the progress bar style based on job status
	pub fn update_style(&mut self) {
		log::debug!(">>> Entering update_style()");
		let style = match self.status {
			JobStatus::Running => ProgressStyle::with_template(
				"{spinner:.yellow} {msg} [{bar:40.blue/grey}] {percent}% | {pos}/{len}",
			)
			.unwrap()
			.progress_chars("█▉▊▋▌▍▎▏ ")
			.tick_chars("⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"),
			JobStatus::Completed => {
				ProgressStyle::with_template("{msg} [{bar:40.green/grey}] {percent}%")
					.unwrap()
					.progress_chars("█▉▊▋▌▍▎▏ ")
			}
			JobStatus::Failed => {
				ProgressStyle::with_template("{msg} [{bar:40.red/grey}] {percent}%")
					.unwrap()
					.progress_chars("█▉▊▋▌▍▎▏ ")
			}
			JobStatus::Cancelled => {
				ProgressStyle::with_template("{msg} [{bar:40.grey/grey}] {percent}%")
					.unwrap()
					.progress_chars("█▉▊▋▌▍▎▏ ")
			}
			JobStatus::Paused => {
				ProgressStyle::with_template("{msg} [{bar:40.cyan/grey}] {percent}% | Paused")
					.unwrap()
					.progress_chars("█▉▊▋▌▍▎▏ ")
			}
			JobStatus::Queued => ProgressStyle::with_template("{msg} [{bar:40.grey/grey}] Queued")
				.unwrap()
				.progress_chars("░░░░░░░░░░"),
		};

		self.bar.set_style(style);
		self.bar.set_message(format!(
			"{} [{}]",
			self.name,
			self.id.to_string()[..8].to_string()
		log::debug!("<<< Exiting update_style()");
		));
	}

	/// Update progress value
	pub fn update_progress(&mut self) {
		log::debug!(">>> Entering update_progress()");
		let position = (self.progress * 100.0) as u64;
		log::debug!("<<< Exiting update_progress()");
		self.bar.set_position(position);
	}

	/// Update job status and refresh style
	pub fn update_status(&mut self, status: JobStatus) {
		log::debug!(">>> Entering update_status()");
		if self.status != status {
			self.status = status;
			self.update_style();
		log::debug!("<<< Exiting update_status()");
		}
	}

	/// Update progress value
	pub fn set_progress(&mut self, progress: f32) {
		log::debug!(">>> Entering set_progress(progress={})", progress);
		self.progress = progress.clamp(0.0, 1.0);
		log::debug!("<<< Exiting set_progress(progress={})", progress);
		self.update_progress();
	}

	/// Tick the spinner for running jobs
	pub fn tick(&mut self) {
		log::debug!(">>> Entering tick()");
		if self.status == JobStatus::Running {
			self.spinner_frame = (self.spinner_frame + 1) % 10;
			self.bar.tick();
		log::debug!("<<< Exiting tick()");
		}
	}

	/// Finish the progress bar
	pub fn finish(&mut self) {
		log::debug!(">>> Entering finish()");
		match self.status {
			JobStatus::Completed => {
				self.bar.finish_with_message(format!(
					"{} {} [{}] Complete",
					job_status_icon(self.status),
					self.name,
					self.id.to_string()[..8].to_string()
				));
			}
			JobStatus::Failed => {
				self.bar.finish_with_message(format!(
					"{} {} [{}] Failed",
					job_status_icon(self.status),
					self.name,
					self.id.to_string()[..8].to_string()
				));
			}
			JobStatus::Cancelled => {
				self.bar.finish_with_message(format!(
					"{} {} [{}] Cancelled",
					job_status_icon(self.status),
					self.name,
					self.id.to_string()[..8].to_string()
				));
			}
			_ => {
				self.bar.finish_and_clear();
			}
		log::debug!("<<< Exiting finish()");
		}
	}
}

/// Manager for multiple progress bars
pub struct JobProgressManager {
	pub multi: MultiProgress,
	pub bars: std::collections::HashMap<Uuid, JobProgressBar>,
	pub config: ProgressConfig,
}

impl JobProgressManager {
	/// Create a new progress manager
	pub fn new(config: ProgressConfig) -> Self {
		Self {
			multi: MultiProgress::new(),
			bars: std::collections::HashMap::new(),
			config,
		}
	}

	/// Add a new job progress bar
	pub fn add_job(&mut self, id: Uuid, name: String, status: JobStatus, progress: f32) {
		log::debug!(">>> Entering add_job(name={},progress={})", name, progress);
		let mut job_bar = JobProgressBar::new(id, name, status, progress);
		let bar = self.multi.add(job_bar.bar.clone());
		job_bar.bar = bar;
		log::debug!("<<< Exiting add_job(name={},progress={})", name, progress);
		self.bars.insert(id, job_bar);
	}

	/// Update a job's progress
	pub fn update_job(&mut self, id: Uuid, status: JobStatus, progress: f32) {
		log::debug!(">>> Entering update_job(progress={})", progress);
		if let Some(job_bar) = self.bars.get_mut(&id) {
			job_bar.update_status(status);
			job_bar.set_progress(progress);
		log::debug!("<<< Exiting update_job(progress={})", progress);
		}
	}

	/// Remove a completed job
	pub fn remove_job(&mut self, id: Uuid) {
		log::debug!(">>> Entering remove_job()");
		if let Some(mut job_bar) = self.bars.remove(&id) {
			job_bar.finish();
		log::debug!("<<< Exiting remove_job()");
		}
	}

	/// Tick all running jobs
	pub fn tick_all(&mut self) {
		log::debug!(">>> Entering tick_all()");
		for job_bar in self.bars.values_mut() {
			job_bar.tick();
		log::debug!("<<< Exiting tick_all()");
		}
	}

	/// Get count of jobs by status
	pub fn count_by_status(&self, status: JobStatus) -> usize {
		log::debug!(">>> Entering count_by_status()");
		self.bars
			.values()
			.filter(|bar| bar.status == status)
			.count()
	}

	/// Clear all completed jobs
	pub fn clear_completed(&mut self) {
		log::debug!(">>> Entering clear_completed()");
		let completed_ids: Vec<Uuid> = self
			.bars
			.iter()
			.filter(|(_, bar)| bar.status.is_terminal())
			.map(|(id, _)| *id)
			.collect();

		for id in completed_ids {
			self.remove_job(id);
		log::debug!("<<< Exiting clear_completed()");
		}
	}
}

/// Simple progress bar for single operations
pub fn create_simple_progress(message: &str, total: u64) -> ProgressBar {
	log::debug!(">>> Entering create_simple_progress(message={},total={})", message, total);
	let pb = ProgressBar::new(total);
	pb.set_style(
		ProgressStyle::with_template(
			"{spinner:.green} {msg} [{bar:40.cyan/blue}] {pos}/{len} ({percent}%) {eta}",
		)
		.unwrap()
		.progress_chars("█▉▊▋▌▍▎▏ ")
		.tick_chars("⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"),
	);
	pb.set_message(message.to_string());
	pb.enable_steady_tick(Duration::from_millis(100));
	log::debug!("<<< Exiting create_simple_progress(message={},total={})", message, total);
	pb
}

/// Create a spinner for indeterminate progress
pub fn create_spinner(message: &str) -> ProgressBar {
	log::debug!(">>> Entering create_spinner(message={})", message);
	let pb = ProgressBar::new_spinner();
	pb.set_style(
		ProgressStyle::with_template("{spinner:.green} {msg}")
			.unwrap()
			.tick_chars("⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"),
	);
	pb.set_message(message.to_string());
	pb.enable_steady_tick(Duration::from_millis(100));
	log::debug!("<<< Exiting create_spinner(message={})", message);
	pb
}
