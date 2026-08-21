const logger = console;
import { useParams } from 'react-router-dom';
import { ConversationScreen } from '../ConversationScreen';
import { useSpacebot } from '../SpacebotContext';

export function ConversationRoute() {
	logger.debug('>>> Entering ConversationRoute()');
	const params = useParams();
	// With splat route "conversation/*", the conversation ID is in params["*"]
	const conversationId = decodeURIComponent(params["*"] || "");
	logger.debug(`ConversationRoute(): conversationId → ${conversationId}`);
	const {
		selectedAgent,
		getConversationById,
		getConversationMessages,
		isTyping,
		streamingAssistantText,
		draft,
		setDraft,
		handleSendMessage,
		isSending,
		selectedProject,
		setSelectedProject,
		selectedModel,
		setSelectedModel,
		projectOptions,
		models,
		composerProjectSelector,
		openVoiceOverlay
	} = useSpacebot();

	const conversation = conversationId ? getConversationById(conversationId) : null;
	logger.debug(`ConversationRoute(): conversation → ${conversation}`);
	const messages = conversationId ? getConversationMessages(conversationId) : [];
	logger.debug(`ConversationRoute(): messages → ${messages}`);

	logger.debug('<<< Exiting ConversationRoute()');
	return (
		<ConversationScreen
			agentId={selectedAgent}
			conversation={conversation ?? null}
			messages={messages as any}
			isTyping={isTyping}
			streamingAssistantText={streamingAssistantText}
			draft={draft}
			onDraftChange={setDraft}
			onSend={() => void handleSendMessage()}
			onOpenVoiceOverlay={openVoiceOverlay}
			selectedProject={selectedProject}
			selectedModel={selectedModel}
			projectOptions={projectOptions}
			models={models}
			onSelectProject={setSelectedProject}
			onSelectModel={setSelectedModel}
			projectSelector={composerProjectSelector}
			
			isSending={isSending}
		/>
	);
}
