import React from "react";
const logger = console;
import { Text } from "react-native";
import { SettingsRow, SettingsRowProps } from "./SettingsRow";

interface SettingsOptionProps extends SettingsRowProps {
	value?: string;
}

export function SettingsOption({ value, ...props }: SettingsOptionProps) {
	logger.debug(`>>> Entering SettingsOption(value=${value},props=${props})`);
	logger.debug(`<<< Exiting SettingsOption(value=${value},props=${props})`);
	return (
		<SettingsRow
			{...props}
			trailing={
				value ? (
					<Text className="text-ink-dull mr-2">{value}</Text>
				) : undefined
			}
		/>
	);
}
