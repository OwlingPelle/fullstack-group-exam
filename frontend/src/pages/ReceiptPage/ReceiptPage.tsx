import { Navigate, useLocation } from "react-router";
import Button from "../../components/button/Button";
import type { OrderLineType } from "../../types/payment.types";
import "./ReceiptPage.css";

export type Receipt = {
    paymentId? : string; // Stripe's id, only known right after paying
    orderId? : string; // only when the order was saved in DynamoDB
    createdAt : string;
    lines : OrderLineType[];
    total : number; // in kronor
    saveFailed : boolean;
};

type PropType = {
    doneLabel : string;
    onDone : () => void;
};

// Stars for the hyperspace jump. The numbers just spread them out evenly.
const stars = Array.from({ length : 70 }, (_, i) => ({
    angle : (i * 137.5) % 360,
    delay : (i % 7) * 0.05,
    distance : 8 + (i % 9) * 3,
}));

const ReceiptPage = ({ doneLabel, onDone } : PropType) => {

    // The receipt is sent along when we navigate here after the payment
    const receipt = useLocation().state as Receipt | null;

    if (!receipt) {
        return <Navigate to="/" replace />;
    }

    const date = new Date(receipt.createdAt).toLocaleString("en-GB", {
        dateStyle : "medium",
        timeStyle : "short",
    });

    return (
        <main className="receipt page-frame">
            {/* Hyperspace jump when the page opens. Only decoration */}
            <div className="receipt__hyperspace" aria-hidden="true">
                {stars.map((star, i) => (
                    <span
                        key={ i }
                        style={{
                            rotate : `${ star.angle }deg`,
                            animationDelay : `${ star.delay }s`,
                            width : `${ star.distance }vmax`,
                        }}
                    />
                ))}
            </div>

            <header className="receipt__header">
                <p className="receipt__eyebrow">Thank you</p>
                <h1 className="receipt__title">Receipt</h1>
            </header>

            {/* Retro stripes, same as on the payment page */}
            <div className="receipt__stripes" aria-hidden="true" />

            <section className="receipt__content">
                {/* The paper slip */}
                <article className="receipt__paper">
                    <h2 className="receipt__shop">★ Stars Cantina ★</h2>
                    <p className="receipt__center">Thank you for your order!</p>

                    <div className="receipt__row receipt__line">
                        <span>{ receipt.orderId ? `Order #${ receipt.orderId.slice(0, 8) }` : "Guest order" }</span>
                        <span>{ date }</span>
                    </div>

                    <ul className="receipt__items receipt__line">
                        {receipt.lines.map((line) => (
                            <li key={ line.id } className="receipt__row">
                                <span>{ line.quantity } × { line.name }</span>
                                <span>{ line.price * line.quantity } kr</span>
                            </li>
                        ))}
                    </ul>

                    <div className="receipt__row receipt__line receipt__total">
                        <span>Total incl. VAT</span>
                        <span>{ receipt.total } kr</span>
                    </div>

                    <p className="receipt__stamp">Paid</p>

                    {receipt.paymentId && (
                        <p className="receipt__center receipt__reference">
                            Stripe: { receipt.paymentId }
                        </p>
                    )}

                    {/* Only decoration */}
                    <div className="receipt__barcode" aria-hidden="true" />
                </article>

                {receipt.saveFailed && (
                    <p className="receipt__error" role="alert">
                        Your payment went through, but the order could not be saved.
                        Please show this receipt to the staff.
                    </p>
                )}
            </section>

            <div className="receipt__bar">
                <Button text={ doneLabel } onClick={ onDone } />
            </div>
        </main>
    );
};

export default ReceiptPage;
