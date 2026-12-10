import { useCallback, useEffect, useRef, useState } from "react";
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
  const [isLandingMusicPlaying, setIsLandingMusicPlaying] = useState(false);
  const [isAboutMusicPlaying, setIsAboutMusicPlaying] = useState(false);
  const [aboutAudioMessage, setAboutAudioMessage] = useState("");

  const landingAudioRef = useRef<HTMLAudioElement>(null);
  const aboutAudioRef = useRef<HTMLAudioElement>(null);

  const landingMusicStartedRef = useRef(false);
  const landingMusicStartingRef = useRef(false);
  const landingMusicManuallyPausedRef = useRef(false);

  const playLandingMusic = useCallback(async (force = false): Promise<void> => {
    const audio = landingAudioRef.current;

    if (
      !audio ||
      landingMusicStartedRef.current ||
      landingMusicStartingRef.current ||
      (landingMusicManuallyPausedRef.current && !force)
    ) {
      return;
    }

    landingMusicStartingRef.current = true;

    try {
      await audio.play();

      if (!audio.paused) {
        landingMusicStartedRef.current = true;
        setIsLandingMusicPlaying(true);
      }
    } catch (error: unknown) {
      const errorName =
        error instanceof DOMException ? error.name : "UnknownError";

      if (errorName === "NotAllowedError") {
        console.info(
          "[LandingPage] Waiting for visitor interaction to start music.",
        );
      } else {
        console.error("[LandingPage] Music playback failed:", error);
      }

      setIsLandingMusicPlaying(false);
    } finally {
      landingMusicStartingRef.current = false;
    }
  }, []);

  function pauseLandingMusic(reset = false, manual = false): void {
    const audio = landingAudioRef.current;

    if (!audio) {
      return;
    }

    audio.pause();
    landingMusicStartedRef.current = false;
    setIsLandingMusicPlaying(false);

    if (manual) {
      landingMusicManuallyPausedRef.current = true;
    }

    if (reset) {
      try {
        audio.currentTime = 0;
      } catch (error: unknown) {
        console.error("[LandingPage] Could not reset music:", error);
      }
    }
  }

  function handleLandingMusicToggle(): void {
    if (isLandingMusicPlaying) {
      pauseLandingMusic(false, true);
    } else {
      landingMusicManuallyPausedRef.current = false;
      void playLandingMusic(true);
    }
  }

  async function playAboutMusic(): Promise<void> {
    pauseLandingMusic(true);

    const audio = aboutAudioRef.current;

    if (!audio) {
      setAboutAudioMessage("The About music player could not be found.");
      return;
    }

    try {
      await audio.play();

      setIsAboutMusicPlaying(true);
      setAboutAudioMessage("");
    } catch (error: unknown) {
      console.error("[LandingPage] About music playback failed:", error);

      setIsAboutMusicPlaying(false);
      setAboutAudioMessage(
        "The music could not start. Press Play Music to try again.",
      );
    }
  }

  function pauseAboutMusic(reset = false): void {
    const audio = aboutAudioRef.current;

    if (!audio) {
      return;
    }

    audio.pause();

    if (reset) {
      try {
        audio.currentTime = 0;
      } catch (error: unknown) {
        console.error("[LandingPage] Could not reset About music:", error);
      }
    }

    setIsAboutMusicPlaying(false);
  }

  function handleAboutMusicToggle(): void {
    if (isAboutMusicPlaying) {
      pauseAboutMusic();
    } else {
      void playAboutMusic();
    }
  }

  function handleOpenAbout(): void {
    setIsAboutOpen(true);
    void playAboutMusic();
  }

  function handleCloseAbout(): void {
    pauseAboutMusic(true);
    setAboutAudioMessage("");
    setIsAboutOpen(false);

    void playLandingMusic();
  }

  function handleLandingAudioError(): void {
    console.error(
      "[LandingPage] Landing music file could not be loaded:",
      landingAudioRef.current?.error,
    );

    setIsLandingMusicPlaying(false);
  }

  function handleAboutAudioError(): void {
    console.error(
      "[LandingPage] About music file could not be loaded:",
      aboutAudioRef.current?.error,
    );

    setIsAboutMusicPlaying(false);
    setAboutAudioMessage(
      "The About music file could not be loaded. Check the file path.",
    );
  }

  // Attempt automatic playback when Landing Page opens.
  useEffect(() => {
    void playLandingMusic();

    return () => {
      [landingAudioRef.current, aboutAudioRef.current].forEach((audio) => {
        if (!audio) {
          return;
        }

        audio.pause();

        try {
          audio.currentTime = 0;
        } catch (error: unknown) {
          console.error("[LandingPage] Audio cleanup failed:", error);
        }
      });
    };
  }, [playLandingMusic]);

  // Retry playback after visitor interaction.
  useEffect(() => {
    if (isAboutOpen || landingMusicStartedRef.current) {
      return;
    }

    function handleFirstInteraction(event: Event): void {
      if (
        isAboutOpen ||
        landingMusicStartedRef.current ||
        landingMusicStartingRef.current ||
        landingMusicManuallyPausedRef.current
      ) {
        return;
      }

      const target = event.target;

      if (
        target instanceof Element &&
        target.closest(".hero__story-button, .hero__music-button, .bottom-nav")
      ) {
        return;
      }

      void playLandingMusic();
    }

    window.addEventListener("click", handleFirstInteraction, true);
    window.addEventListener("keydown", handleFirstInteraction, true);

    return () => {
      window.removeEventListener("click", handleFirstInteraction, true);
      window.removeEventListener("keydown", handleFirstInteraction, true);
    };
  }, [isAboutOpen, playLandingMusic]);

  return (
    <div className="page page-frame">
      {/* Landing Page music */}
      <audio
        ref={landingAudioRef}
        src="/audio/luis_humanoide-the-path-of-the-force-inspired-by-star-wars-405335.mp3"
        loop
        preload="auto"
        hidden
        onError={handleLandingAudioError}
      />

      {/* About music */}
      <audio
        ref={aboutAudioRef}
        src="/audio/luis_humanoide-star-wars-style-march-165111.mp3"
        loop
        preload="auto"
        hidden
        onError={handleAboutAudioError}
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

        {/* Buttons stacked below the logo */}
        <button
          className="hero__music-button"
          type="button"
          onClick={handleLandingMusicToggle}
          aria-pressed={isLandingMusicPlaying}
          aria-label={
            isLandingMusicPlaying
              ? "Pause Landing Page music"
              : "Play Landing Page music"
          }
        >
          {isLandingMusicPlaying ? "MUSIC ON" : "MUSIC OFF"}
        </button>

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
          isMusicPlaying={isAboutMusicPlaying}
          audioMessage={aboutAudioMessage}
          onToggleMusic={handleAboutMusicToggle}
        />
      )}
    </div>
  );
}

export default LandingPage;
