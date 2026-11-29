"use client";

import { useState } from "react";
import styles from "./product.module.css";
import store from "../store/store.module.css";
import type { GalleryImage } from "@/lib/catalog";

// "El encaje" corre una vez, al montar el marco; cambiar de foto es frecuente y no se anima.
export default function Gallery({ images }: { images: readonly GalleryImage[] }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div>
      <div className={`${styles.galleryMain} ${store.encaje}`}>
        <img
          className={store.photo}
          src={current.src}
          alt={current.alt}
          width={1000}
          height={1000}
          referrerPolicy="no-referrer"
          fetchPriority="high"
        />
      </div>
      <div className={styles.thumbs}>
        {images.map((img, i) => (
          <button
            key={img.src}
            type="button"
            className={styles.thumb}
            aria-label={`Ver ${img.alt}`}
            aria-pressed={i === active}
            onClick={() => setActive(i)}
          >
            <img className={store.photo} src={img.src} alt="" width={160} height={160} referrerPolicy="no-referrer" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
