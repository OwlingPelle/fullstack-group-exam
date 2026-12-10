import "./loading.css";

const Loading = () => {
    return (
        <div className="loading" aria-label="Typing, the droid is.">
            <span className="loading__dot"></span>
            <span className="loading__dot"></span>
            <span className="loading__dot"></span>
        </div>
    )
}

export default Loading;