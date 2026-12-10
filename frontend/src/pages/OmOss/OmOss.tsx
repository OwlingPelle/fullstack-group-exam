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
          A long time ago in a school far, far away in Sweden...
        </p>

        <div className="about__crawl">
          <div className="about__crawl-content">
            <p className="about__episode">
              Skapad av <br /> VICENT - PER - BOSS & LEO
            </p>

            <h2 className="about__crawl-title" id="about-title">
              The Cantina Awakens
            </h2>

            <p>
              In a cold land called Sweden, four unsuspecting students were given the arduous task of completing one final, grueling group project. The students were already weary and worn out from all the hard work and countless error messages. But now, the finish line was in sight.
            </p>
            <p>
              Vincent, Per, Boss, and Leo faced one last challenge: to create a project that would satisfy Jesper — the Emperor of Assignments and the Ruler of the Educational Realm.
            </p>
            <p>
              The emperor – Jesper – is a fair Emperor but very with high expectations, governing all student groups with an iron fist and his signature, recurring refrain:         <br /><br />"It’s not that difficult — really!"
            </p>
            <p>
              Stars Cantina is a place where tired students and teachers can gather to unwind, accompanied by music, good food, and drinks. It is a place where everyone is welcome — provided they pay.
            </p>
            <p>
              This is the tale of how Vincent, Per, Boss, and Leo survived their education and the class of 2025.
            </p>
            <p className="music-credits">
              The music is sourced from luis_humanoide and Pixabay and is used as part of a school project assigned by Folkuniversitetet in Karlstad. Rights to the music belong to their respective copyright holders.
            </p>


            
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
