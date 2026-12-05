// x-data="posts" + hx-get: htmx makes the request, Alpine holds the state and renders it.
//   Alpine -> htmx: init()/reload()/more() fire the element's hx-trigger; htmx:configRequest adds Alpine state as query params.
//   htmx -> Alpine: request lifecycle events set status/posts/error. hx-swap="none" because the response is JSON, not HTML.
//   -> root: select() puts the post in root.selectedPost and opens the "post" modal.
export default (Alpine) => Alpine.data('posts', () => ({
    status: 'idle', // idle | loading | success | error
    posts: [],
    error: '',
    limit: 5,

    init() {
        this.limit = Number(this.$el.dataset.limit) || this.limit;
        const on = (ev, fn) => this.$el.addEventListener(ev, (e) => e.target === this.$el && fn(e.detail));
        on('htmx:configRequest', (d) => { d.parameters._limit = this.limit; });
        on('htmx:beforeRequest', () => { this.status = 'loading'; this.error = ''; });
        on('htmx:afterRequest', (d) => {
            if (!d.successful) return this.fail(d.xhr?.status ? `Request failed (${d.xhr.status})` : 'Network error');
            try { this.posts = JSON.parse(d.xhr.responseText); this.status = 'success'; }
            catch { this.fail('Unexpected response'); }
        });
        on('htmx:timeout', () => this.fail('Request timed out'));
        htmx.process(this.$el); // htmx may not have seen this element yet
        this.reload();
    },
    destroy() { htmx.trigger(this.$el, 'htmx:abort'); }, // removed mid-request: drop it

    fail(message) { this.status = 'error'; this.error = message; },
    reload() { htmx.trigger(this.$el, 'posts:load'); },
    more() { this.limit += 5; this.reload(); },
    select(post) { this.selectedPost = post; this.openModal('post'); },
}));
