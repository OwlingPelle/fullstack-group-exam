import { ChatBedrockConverse } from '@langchain/aws';

// ai-modellen som chatboten använder sig av (AWS Bedrock).

export const llm : ChatBedrockConverse = new ChatBedrockConverse({ // AWS bedrock. t.v. typen, t.h. värdet.
    model: 'eu.amazon.nova-micro-v1:0', // id på llm:en
    region: 'eu-north-1',
    temperature: 0.2, // lågt tal ger mer förutsägbara svar
    maxTokens: 300, // så långt svaret får bli max
});
