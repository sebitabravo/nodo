// Reseñas solo de compradores verificados: cada una tiene que poder atribuirse a un pedido real.
// La maqueta no tiene pedidos, así que la lista está vacía a propósito.

export interface Review {
  author: string;
  date: string;
  orderId: string | null;
  text: string;
}

export const REVIEWS: readonly Review[] = [];

export function verifiedReviews(reviews: readonly Review[]): Review[] {
  return reviews.filter((review) => typeof review.orderId === "string" && review.orderId.trim() !== "");
}
