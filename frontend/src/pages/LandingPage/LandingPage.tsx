import { useRef, useState } from "react";
import "./LandingPage.css";
import BottomNav from "../../components/BottomNav";
import Icon from "../../components/Icon";
import OmOss from "../OmOss/OmOss";

interface LandingPageProps {
  onNavigate: (
    page:
      | "landing"
      | "menu"
      | "cart"
      | "login"
      | "admin"
      | "staff"
      | "customer",
  ) => void;
}

function LandingPage({ onNavigate }: LandingPageProps) {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [audioMessage, setAudioMessage] = useState("");

  const audioRef = useRef<HTMLAudioElement>(null);

  // Start music directly from the visitor's interaction.
  async function playMusic(): Promise<void> {
    const audio = audioRef.current;

    if (!audio) {
      setAudioMessage("The music player could not be found.");
      return;
    }

    try {
      await audio.play();

      setIsMusicPlaying(true);
      setAudioMessage("");
    } catch (error: unknown) {
      console.error("[LandingPage] Music playback failed:", error);

      const errorName =
        error instanceof DOMException ? error.name : "UnknownError";

      if (errorName === "NotAllowedError") {
        setAudioMessage(
          "Your browser blocked automatic playback. Press Play Music to start.",
        );
      } else {
        setAudioMessage(
          "The music could not be started. Please check the music file.",
        );
      }

      setIsMusicPlaying(false);
    }
  }

  // Open the About experience and immediately attempt playback.
  function handleOpenAbout(): void {
    setIsAboutOpen(true);
    void playMusic();
  }

  // Toggle music playback.
  function handleMusicToggle(): void {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    if (audio.paused) {
      void playMusic();
    } else {
      audio.pause();
      setIsMusicPlaying(false);
      setAudioMessage("");
    }
  }

  // Stop music and reset playback when leaving About.
  function handleCloseAbout(): void {
    const audio = audioRef.current;

    if (audio) {
      audio.pause();

      try {
        audio.currentTime = 0;
      } catch (error: unknown) {
        console.error("[LandingPage] Could not reset music:", error);
      }
    }

    setIsMusicPlaying(false);
    setAudioMessage("");
    setIsAboutOpen(false);
  }

  // Handle errors when the MP3 file cannot load.
  function handleAudioError(): void {
    const error = audioRef.current?.error;

    console.error("[LandingPage] Audio loading error:", error);

    setIsMusicPlaying(false);
    setAudioMessage(
      "The music file could not be loaded. Please check the file path.",
    );
  }

  return (
    <div className="page page-frame">
      {/* Persistent audio element */}
      <audio
        ref={audioRef}
        src="/audio/luis_humanoide-the-path-of-the-force-inspired-by-star-wars-405335.mp3"
        loop
        preload="auto"
        hidden
        onError={handleAudioError}
      />

      {/* Header */}
      <header className="header">
        <h1 className="header__title">
          <span className="header__title-line">Welcome to</span>
          <span className="header__title-line">STARS CANTINA</span>
        </h1>
      </header>

      {/* Coloured divider */}
      <div className="color-divider" aria-hidden="true" />

      {/* Hero */}
      <main className="hero">
        <span className="hero__star hero__star--gold" aria-hidden="true" />
        <span className="hero__star hero__star--cream" aria-hidden="true" />

        <div className="hero__content">
          <Icon
            className="hero__planet"
            name="planet"
            role="img"
            aria-label="A planet with yellow, red, and turquoise stripes and a bright ring"
          />

          <div className="hero__wordmark" aria-label="Stars Cantina">
            <span className="hero__title">STARS</span>
            <span className="hero__subtitle">CANTINA</span>
          </div>
        </div>

        <button
          className="hero__story-button"
          type="button"
          onClick={handleOpenAbout}
        >
          OUR STORY
        </button>
      </main>

      <BottomNav currentPage="landing" onNavigate={onNavigate} />

      {/* Fullscreen About overlay */}
      {isAboutOpen && (
        <OmOss
          onClose={handleCloseAbout}
          isMusicPlaying={isMusicPlaying}
          audioMessage={audioMessage}
          onToggleMusic={handleMusicToggle}
        />
      )}
    </div>
  );
}

export default LandingPage;
