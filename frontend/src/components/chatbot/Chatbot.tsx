import { useState } from "react";
import { useLocation } from "react-router";  // läser av vilken sida vi är på
import Icon from "../Icon";
import Chat from "./Chat";
import "./chatbot.css";

// NYTT: sidorna där chatboten ska synas ("/" = startsidan)
const visiblePaths: string[] = ["/", "/menu"];

const Chatbot = () => {
    // false = chatten är stängd när sidan laddas
    const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

    // NYTT: location.pathname = adressen vi är på, t.ex. "/menu" eller "/cart"
    const location = useLocation();

        // NYTT: är vi INTE på en av sidorna i listan? Visa ingenting.
    // (return null = komponenten ritar inte ut något alls)
    if (!visiblePaths.includes(location.pathname)) {
        return null;
    }

    return (
        <div className="chatbot">
            {/* isChatOpen true? fönstrer visas */}
            {isChatOpen && (
                <section className="chatbot__window" aria-label="Chat with the Stars Cantina droid">
                    <header className="chatbot__header">
                        <h3 className="chatbot__title">Cantina Droid of Wisdom</h3>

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
                <Icon name="droid" className="chatbot__icon" />
            </button>
        </div>
    );
};

export default Chatbot;