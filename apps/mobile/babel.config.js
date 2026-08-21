const logger = console;
module.exports = function (api) {
	logger.debug(`>>> Entering moduleExport(api=${api})`);
	api.cache(true);
	logger.debug(`<<< Exiting moduleExport(api=${api})`);
	return {
		presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }]],
		plugins: [
			["@babel/plugin-transform-runtime", { helpers: true }],
			"react-native-reanimated/plugin"
		],
	};
};
