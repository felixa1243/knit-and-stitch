// x-data="modal('<name>')": open while root.activeModal is this name.
export default (Alpine) => Alpine.data('modal', (name) => ({
    name,
    get open() { return this.activeModal === this.name; },
    close() { this.closeModal(); },
}));
