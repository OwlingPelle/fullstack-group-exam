import './chatmessage.css';

type PropType = {
    role: 'user' | 'assistant';
    content: string;
};

const ChatMessage = ({ role, content }: PropType) => {
     // true om kunden skrev meddelandet, false om boten skrev det
    const isOwnMessage: boolean = role === 'user';

    return (
        <article className={
            // ternary gör att kundens bubbla får klassen --user, botens --bot
            `chat-message ${isOwnMessage ? 'chat-message--user' : 'chat-message--bot'}`
        }>
            <section className='chat-message__bubble'>
                <span className='chat-message__sender'>
                    { isOwnMessage ? 'You' : 'Droid of Wisdom' }
                </span>
                <p className='chat-message__text'>{ content }</p>
            </section>
        </article>
    );
};

export default ChatMessage;
