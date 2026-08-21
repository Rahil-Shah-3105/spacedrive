import React, { FC } from "react";
const logger = console;
import { Switch as RNSwitch, SwitchProps, Text, View } from "react-native";

export const Switch: FC<SwitchProps> = (props) => {
	logger.debug(`>>> Entering Switch(props=${props})`);
	return (
		<RNSwitch
			trackColor={{
				false: "hsl(235, 10%, 16%)",
				true: "hsl(208, 100%, 57%)",
			}}
			thumbColor="#fff"
			ios_backgroundColor="hsl(235, 10%, 16%)"
			{...props}
		/>
	);
	logger.debug(`<<< Exiting Switch(props=${props})`);
};

interface SwitchContainerProps extends SwitchProps {
	title: string;
	description?: string;
}

export const SwitchContainer: FC<SwitchContainerProps> = ({
	title,
	description,
	...props
}) => {
	logger.debug(`>>> Entering SwitchContainer(title=${title},description=${description},props=${props})`);
	logger.debug(`<<< Exiting SwitchContainer(title=${title},description=${description},props=${props})`);
	return (
		<View className="flex-row items-center justify-between py-3">
			<View className="flex-1 pr-4">
				<Text className="text-sm font-medium text-ink">{title}</Text>
				{description && (
					<Text className="mt-1 text-sm text-ink-dull">
						{description}
					</Text>
				)}
			</View>
			<Switch {...props} />
		</View>
	);
};
