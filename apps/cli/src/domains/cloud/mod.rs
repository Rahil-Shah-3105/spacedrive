mod setup;

use anyhow::Result;

use crate::context::Context;
use crate::util::prelude::*;

pub async fn run(ctx: &Context) -> Result<()> {
	log::debug!(">>> Entering run()");
	// Launch interactive setup
	setup::run_interactive(ctx).await?;
	log::debug!("<<< Exiting run()");
	Ok(())
}
