// Data shapes the example page passes around.

/** One line in the cart thread, lifted up from an <x-item-card>. `id` is the card's sku. */
export interface CartLine {
    id: string;
    name: string;
    price: number;
    qty: number;
}

/** A post from the JSONPlaceholder API, as loaded by <x-posts>. */
export interface Post {
    userId: number;
    id: number;
    title: string;
    body: string;
}
