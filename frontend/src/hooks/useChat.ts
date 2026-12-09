

import { useState, useEffect } from "react";
import { askQuestion } from "../services/chat.api";
import type { ChatMessageType } from "../types/chat.types";

// nyckeln chatten sparas i i localStorage
const STORAGE_KEY: string = "cantina-chat";

// first message i chatten
const welcomeMessage: ChatMessageType = {
    role: 'assistant',
    content: 'Welcome you are. About our opening hours ask me you may.',
};

// allt hooken lämnar tilbaka till komponenten
interface UseChatType {
    messages: ChatMessageType[];
    getAnswer: (question: string) => Promise<void>; 
    isLoading: boolean;
    error: string;
    clearHistory: () => void; 
}

export const useChat = (): UseChatType => {

    // hämtar sparade meddelanden från localStorage när chatten öppnas.
    // funktionen körs bara 1gg nr komponenten startar
    const [messages, setMessages] = useState<ChatMessageType[]>(() => {
        
        const saved: string | null = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            // gör om txt till en lista med meddelanden
            return JSON.parse(saved) as ChatMessageType[];
        }

        // om inget finns sparat börja med välkommen
        return [welcomeMessage];
    });

    // studsande prickar, true medans vi väntar på svar
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const [error, setError] = useState<string>("");
    
    //spara i localstorage:
    // varje gång messages ändras sparas hela chatten som json-text
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }, [messages]);

    // skicka en frgåa:

    const getAnswer = async (question: string): Promise<void> => {
        // users meddelande som ett objekt
        const userMessage: ChatMessageType = { 
            role: 'user', 
            content: question };

        // kundens meddelande visas i chaten direkt
        const updatedMessages: ChatMessageType[] = [...messages, userMessage];
        setMessages(updatedMessages);
        setIsLoading(true);
        setError(""); 

        try {
            const answer: string = await askQuestion({
                question,
                history: messages.slice(1),
            });

            // ai:s svar som ett objekt
            const aiMessage: ChatMessageType = { role: "assistant", content: answer };

            // svaret läggs till efter kundens message
            setMessages([...updatedMessages, aiMessage]);
        } catch {
            // felmeddelande om nåt går fel:
            setError("Answer the assistant could not. Try again you must.");
} finally {
            // finally körs alltid oavsett hur det gårr
            setIsLoading(false);
        }
    };

    // rensa chatten

    // börjar om med välkomstmeddelandet.
    const clearHistory = (): void => {
        setMessages([welcomeMessage]);
    };

    // att det som komponent Chat.tsx får tillgång till:
    return { messages, getAnswer, isLoading, error, clearHistory };
};