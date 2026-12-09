import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { assistantPrompt } from "./prompts.mjs";
import { llm } from "./llm.mjs";


export const chatChain = RunnableSequence.from([
    assistantPrompt, 
    llm,
    new StringOutputParser()
]);