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
              I ett kallt land som heter Sverige. Fick ett par studenter en
              jobbig uppgift att skapa ett grupp arbete. Ont anat behövde vi
              skapa en sista grupp arbete. Alla eleverna i Karlstad var redan
              trötta och slitna av allt arbete och errors. Men nu är målet nära.{" "}
              <br /> Vincent , per , boss och leo har nu en sista utmaning att
              skapa ett projekt för att få Jesper kjesaren av uppgifter och
              härskare på Karlstad Universitet.
            </p>

            <p>
              Jesper är kjesaren av utbilldingen. Rättvist kjesare med goda
              förväntingar styr Jesper över alla grupper med en hård hanske av
              "Det är inte så svårt"
            </p>

            <p>
              Star Cantin är platsen där trött elever och lärare kan mötas för
              att ta sig en avkoppling, med musik, mat, drycker. En plats där
              alla är välkommna så länge man betalar. Alla musik rättighter går
              till luis_humanoide och pixabay. Och musiken används för skol
              projekt som är tilldelad av Karlstad folkuniversitetet.
            </p>

            <p>
              Dett är sagan om hur Vincent , Per , Boss & Leo överlevde klass
              kullen år 2026.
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
