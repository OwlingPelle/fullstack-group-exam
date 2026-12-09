import { useState } from "react";
import Icon from "../Icon";
import Chat from "./Chat";
import "./chatbot.css";


const Chatbot = () => {
    // false = chatten är stängd när sidan laddas
    const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

    return (
        <div className="chatbot">
            {/* isChatOpen true? fönstrer visas */}
            {isChatOpen && (
                <section className="chatbot__window" aria-label="Chat with the Stars Cantina assistant">
                    <header className="chatbot__header">
                        <h3 className="chatbot__title">Cantina Assistant</h3>

                        <button
                            type="button"
                            className="chatbot__close"
                            onClick={() => setIsChatOpen(false)}
                            aria-label="Close chat"
                        >
                            <Icon name="close" className="chatbot__close-icon" />
                        </button>
                    </header>

                    <Chat />
                </section>
            )}

            {/* öppnar och stänger*/}
            <button
                type="button"
                className="chatbot__button"
                // prev = föregående värde. !prev vänder på det (öppen <-> stängd)
                onClick={() => setIsChatOpen((prev: boolean) => !prev)}
                aria-label={isChatOpen ? "Close chat" : "Open chat"}
            >
                <Icon name="chat" className="chatbot__icon" />
            </button>
        </div>
    );
};

export default Chatbot;