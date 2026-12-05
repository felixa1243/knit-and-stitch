// x-data="posts": latest posts from JSONPlaceholder. stitch() does the loading; clicking a post shares it on the threadball.
import { knit, stitch, tighten } from '../knit.js';

knit('posts', () => ({
    ...stitch({
        get: 'https://jsonplaceholder.typicode.com/posts',
        params() { return { _limit: this.limit }; },
    }),
    limit: 5,

    init() {
        this.limit = Number(this.$el.dataset.limit) || this.limit;
        this.pull();
    },
    more() { this.limit += 5; this.pull(); },
    select(post) {
        tighten('selectedPost', post);
        tighten('modal', 'post');
    },
}));
