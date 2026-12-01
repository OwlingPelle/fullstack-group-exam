import { useState } from "react";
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

  return (
    <div className="page page-frame">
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

        {/* Open the About experience */}
        <button
          className="hero__story-button"
          type="button"
          onClick={() => setIsAboutOpen(true)}
        >
          OUR STORY
        </button>
      </main>

      <BottomNav currentPage="landing" onNavigate={onNavigate} />

      {/* Fullscreen About overlay */}
      {isAboutOpen && <OmOss onClose={() => setIsAboutOpen(false)} />}
    </div>
  );
}

export default LandingPage;
