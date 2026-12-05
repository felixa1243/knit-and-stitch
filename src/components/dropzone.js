import { knit } from '../knit.js';

// x-data="dropzone": image picker with preview. The <input type="file"> (x-ref="input") stays the source of truth for the form.
knit('dropzone', () => ({
    preview: null, // { url, name } of the chosen image

    pick(file) {
        if (file.type.split('/')[0] !== 'image') return alert('File must be an image'), false;
        if (file.size / (1024 * 1024) > 10) return alert('Please choose an image under 10MB'), false;
        this.clear();
        this.preview = { url: URL.createObjectURL(file), name: file.name };
        return true;
    },
    clear() {
        if (this.preview) URL.revokeObjectURL(this.preview.url);
        this.preview = null;
    },
    change() {
        const file = this.$refs.input.files[0];
        if (file && this.pick(file)) return;
        this.$refs.input.value = '';
        this.clear();
    },
    drop(e) {
        const file = e.dataTransfer.files[0];
        if (!file || !this.pick(file)) return;
        const dt = new DataTransfer(); // first file only, so the submitted form carries it
        dt.items.add(file);
        this.$refs.input.files = dt.files;
    },
    destroy() { this.clear(); },
}));
