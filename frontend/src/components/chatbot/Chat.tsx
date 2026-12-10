import { useRef, useEffect } from "react";
import type { SubmitEvent } from "react";
import ChatMessage from "./ChatMessage";
import Loading from "./Loading";
import { useChat } from "../../hooks/useChat";
import "./chat.css";

const Chat = () => {
    //hämtar det som vi behöver från hooken
    const { messages, getAnswer, isLoading, error, clearHistory } = useChat();

    // useRef behöver veta vilket HTML-element. det är null tills React har ritat ut elementet.
    const inputRef = useRef<HTMLInputElement>(null);  // text fältet
    const messagesRef = useRef<HTMLElement>(null);  // lista med meddelanden

    // scrolla längst ner när ett nytt mess kommer
    useEffect(() => {
        if (messagesRef.current) {
            messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    // körs när man trycker enter. FormEvent<HTMLFormElement> = "ett event från ett formulär"
    const handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
        //sxtoppa sidan från att laddas om
        event.preventDefault();

        // TypeScript vet att inputRef.current kan vara null, så vi kollar först
        if (!inputRef.current) return;

        // tar bort mellanslag i början och slutet
        const userInput: string = inputRef.current.value.trim();

        //skicka inget om fältet är tomt
        if (!userInput) return;

        //'töm fältet och skicka frågan till hooken
        inputRef.current.value = "";
        getAnswer(userInput);
    };


    return (
        <section className="chat">
            {/* Meddelandelistan – ref gör att useEffect kan scrolla den */}
            <section className="chat__messages" ref={messagesRef}>
                {/* En ChatMessage per meddelande i listan */}
                {messages.map((message, index) => (
                    <ChatMessage key={index} role={message.role} content={message.content} />
                ))}

                {/* Prickarna visas bara medan vi väntar på svar */}
                {isLoading && <Loading />}

                {/* "" räknas som false, så felet visas bara när det finns ett */}
                {error && <p className="chat__error">{error}</p>}
            </section>

            <form className="chat__form" onSubmit={handleSubmit}>
                <input
                    type="text"
                    className="chat__input"
                    ref={inputRef}
                    placeholder="Ask about our opening hours..."
                    aria-label="Your question"
                    maxLength={200} // samma gräns som i backend (chat.mts)
                />
                {/* type="submit" = skickar formuläret (kör handleSubmit) */}
                <button type="submit" className="chat__button">Send</button>
                {/* type="button" = skickar INTE formuläret, kör bara clearHistory */}
                <button type="button" className="chat__button chat__button--secondary" onClick={clearHistory}>
                    Clear
                </button>
            </form>
        </section>
    );
};

export default Chat;