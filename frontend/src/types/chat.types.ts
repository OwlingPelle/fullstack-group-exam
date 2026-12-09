

// Typer för chatbot

// ett meddelande i chatten
export interface ChatMessageType {
    role: 'user' | 'assistant';
    content: string;
}

// skickas till backend
export interface ChatRequestType {
    question: string;
    history: ChatMessageType[];
}

//tillbaka från backend
export interface ChatResponseType {
    answer: string;
}