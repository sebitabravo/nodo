import styles from "./store.module.css";
import type { FaqItem } from "@/lib/content";

export default function Faq({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className={styles.faq}>
      {items.map((item) => (
        <details key={item.q} className={styles.faqItem}>
          <summary className="title-2">{item.q}</summary>
          <p className="body-3">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
