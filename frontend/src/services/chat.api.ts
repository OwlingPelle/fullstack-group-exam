import type { ChatRequestType, ChatResponseType } from "../types/chat.types";

// promise<string>: funktionen är async och lämnar tillbaka en string
// ChatReuestType kollar om de har rätt form
export const askQuestion = async ({ question, history }: ChatRequestType): Promise<string> => {

    const url: string = `${import.meta.env.VITE_API_URL}/chat`;

    // datat skickas till backend: POST
    // "response: Response" betyder att variabeln är av typen Response...
    const response: Response = await fetch(url, {
        method: 'POST',
        //bodyn är JSON
        headers: {
            'Content-Type': 'application/json'
        },
        // gör om objektet till JSON
        body: JSON.stringify({ question, history })
    });

    if (!response.ok)   {
        throw new Error('Answer the droid could not. Try again you must.');
    }

    // gör om svaret från JSON-txet till ett objekt { answer: "..." }
    const data: ChatResponseType = await response.json();

    //returnera texten so m  ska visas i chatten
    return data.answer;
};


