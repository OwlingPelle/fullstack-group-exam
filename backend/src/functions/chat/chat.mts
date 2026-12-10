import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { chatChain } from "../../ai/chain.mjs";
import { openingHours } from "../../data/openingHours.mjs";
import { sendResponse, type HttpResponse } from "../../responses/index.mjs";

// max antal tecken för fråga. (typ BOTskydd)
const MAX_QUESTION_LENGTH: number = 200;

// meddealnde i chatten
interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

// frontend skickar
interface ChatRequestBody {
    question?: string;
    history?: ChatMessage[];
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<HttpResponse> => {
    try {
        // finns det nån body?
        if (!event.body) {
            return sendResponse(400, { message: 'Missing request body' });
        }

        // gör body-text till objekt
        const body = JSON.parse(event.body) as ChatRequestBody;

        // finns det en fråga?
        if (typeof body.question !== 'string' || body.question.trim() === '') {
            return sendResponse(400, { message: 'Question missing.' });
        }

        // om det finns en fråga, kolla max antal tecken.
        if (body.question.length > MAX_QUESTION_LENGTH) {
            return sendResponse(400, { message: `Question is too long. Must be max ${MAX_QUESTION_LENGTH} characters.` });
        }

        // historik, de 10 senaste meddeleandena, sparar pengar
        const history: ChatMessage[] = Array.isArray(body.history)
            ? body.history
                .filter((message) => typeof message.content === 'string' && message.content.length <= 1000)
                .slice(-10)
            : [];

        // run chain
        const answer: string = await chatChain.invoke({
            openingHours,
            history,
            question: body.question,
        });

        // skicka tillbaka svaret
        return sendResponse(200, { answer });

    } catch (error) {
        console.error('Chat error:', error);
        return sendResponse(500, { message: 'Answer right now the droid could not'})

    }
};