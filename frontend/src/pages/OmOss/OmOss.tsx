import "./OmOss.css";

interface OmOssProps {
  onClose: () => void;
}

function OmOss({ onClose }: OmOssProps) {
  return (
    <section
      className="about"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
    >
      <button
        className="about__close"
        type="button"
        onClick={onClose}
        aria-label="Close our story and return to the landing page"
      >
        Back to Cantina
      </button>

      <div className="about__content">
        <p className="about__eyebrow">STARS CANTINA PRESENTS</p>

        <h2 className="about__title" id="about-title">
          A long time ago in a galaxy far, far away...
        </h2>

        <p className="about__text">Our story begins among the stars.</p>
      </div>
    </section>
  );
}

export default OmOss;
