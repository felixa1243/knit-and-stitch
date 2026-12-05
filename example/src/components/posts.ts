// x-data="posts": state for <x-posts> (markup and attributes: posts.html).
//
// The reference example for loading data with stitch() (knit.ts in the knit-and-stitches library):
//   - ...stitch({ get, params }) adds status, data, error and pull() to this knit.
//   - pull() asks htmx for the URL; htmx's request events set status and fill data with the
//     parsed JSON or error with a readable message. Nothing is swapped into the page:
//     the markup renders data with x-for.
//   - params() is called on every pull(), so changing limit and pulling again loads more.
//   - If the card is removed mid-request, stitch() cancels the request.
import { knit, stitch, tighten } from 'knit-and-stitches';
import type { Post } from '../types.ts';

knit('posts', () => ({
    // Post[] is the JSON this URL returns; { limit: number } is what params() reads from the knit
    ...stitch<Post[], { limit: number }>({
        get: 'https://jsonplaceholder.typicode.com/posts',
        params() { return { _limit: this.limit }; }, // -> ?_limit=5
    }),
    limit: 5,

    // stitch() loads in its own init(); this knit has an init() too (to read data-limit
    // first), which replaces stitch's, so it must call pull() itself.
    init() {
        this.limit = Number(this.$el.dataset.limit) || this.limit; // empty or not a number: keep 5
        this.pull();
    },

    // shortcut: reloads the whole list with a bigger limit instead of fetching page 2; fine for a demo, use _page for long lists
    more() { this.limit += 5; this.pull(); },

    // Share the clicked post, then open the "post" modal, which renders selectedPost.
    // Both are threads, so this card does not need to know where that modal is.
    select(post: Post) {
        tighten('selectedPost', post);
        tighten('modal', 'post');
    },
}));
