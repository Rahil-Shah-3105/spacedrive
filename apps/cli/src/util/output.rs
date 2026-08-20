use serde::Serialize;

pub fn print_json<T: Serialize>(data: &T) {
	log::debug!(">>> Entering print_json()");
	log::debug!("<<< Exiting print_json()");
	println!("{}", serde_json::to_string_pretty(data).unwrap());
}
