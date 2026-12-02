import { useEffect } from "react";
import "./OmOss.css";

interface OmOssProps {
  onClose: () => void;
  isMusicPlaying: boolean;
  audioMessage: string;
  onToggleMusic: () => void;
}

function OmOss({
  onClose,
  isMusicPlaying,
  audioMessage,
  onToggleMusic,
}: OmOssProps) {
  // Allow the visitor to close the experience with Escape.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <section
      className="about"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
    >
      {/* Close button */}
      <button
        className="about__close"
        type="button"
        onClick={onClose}
        aria-label="Close our story and return to the landing page"
      >
        Back to Cantina
      </button>

      {/* Animation stage */}
      <main className="about__stage">
        <p className="about__intro">
          A long time ago in a galaxy far, far away...
        </p>

        <div className="about__crawl">
          <div className="about__crawl-content">
            <p className="about__episode">Episode I</p>

            <h2 className="about__crawl-title" id="about-title">
              The Cantina Awakens
            </h2>

            <p>
              Across a galaxy filled with distant worlds and unexpected
              encounters, one cantina brings travelers together.
            </p>

            <p>
              From busy spaceports to the quiet edges of the galaxy, guests
              arrive seeking good food, familiar faces, and a place to recharge.
            </p>

            <p>
              Here, every visitor has a seat, every meal is part of the journey,
              and every night brings a new story.
            </p>

            <p>Your adventure starts at Stars Cantina.</p>
          </div>
        </div>
      </main>

      {/* Music controls */}
      <div className="about__audio-controls">
        <button
          className="about__audio-button"
          type="button"
          onClick={onToggleMusic}
          aria-label={
            isMusicPlaying ? "Pause background music" : "Play background music"
          }
          aria-pressed={isMusicPlaying}
        >
          {isMusicPlaying ? "PAUSE MUSIC" : "PLAY MUSIC"}
        </button>

        {audioMessage && (
          <p className="about__audio-status" role="status" aria-live="polite">
            {audioMessage}
          </p>
        )}
      </div>
    </section>
  );
}

export default OmOss;
